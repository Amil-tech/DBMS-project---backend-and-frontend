from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP
from typing import List, Optional, Tuple

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.database import inspect_db_capabilities
from app.core.exceptions import AppError
from app.models import Agent, Contract, Listing, Offer, Payment, Property, SaleContract
from app.repositories import clamp_pagination


class OfferRepository:
    def get_offer(self, db: Session, offer_id: int) -> Optional[Offer]:
        return db.get(Offer, offer_id)

    def get_offer_row(self, db: Session, offer_id: int) -> Optional[dict]:
        sql = text(
            """
            SELECT o.offer_id,
                   o.listing_id,
                   o.client_id,
                   o.amount,
                   o.offer_date,
                   o.status,
                   p.street_address,
                   d.name AS district_name,
                   l.asking_price,
                   l.status AS listing_status,
                   cl.first_name || ' ' || cl.last_name AS client_name,
                   cl.fin_code AS client_fin,
                   a.agent_id,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   a.commission_rate AS agent_commission_rate
            FROM realestate.offer o
            JOIN realestate.listing l ON l.listing_id = o.listing_id
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.client cl ON cl.client_id = o.client_id
            JOIN realestate.agent a ON a.agent_id = l.agent_id
            WHERE o.offer_id = :offer_id;
            """
        )
        row = db.execute(sql, {"offer_id": offer_id}).first()
        return dict(row._mapping) if row else None

    def list_offers(
        self,
        db: Session,
        listing_id: Optional[int] = None,
        client_id: Optional[int] = None,
        status: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        page, page_size, offset = clamp_pagination(page, page_size)
        clauses = ["1=1"]
        params: dict = {"limit": page_size, "offset": offset}

        if listing_id is not None:
            clauses.append("o.listing_id = :listing_id")
            params["listing_id"] = listing_id
        if client_id is not None:
            clauses.append("o.client_id = :client_id")
            params["client_id"] = client_id
        if status:
            clauses.append("o.status = :status")
            params["status"] = status

        where_sql = " AND ".join(clauses)
        total = int(
            db.execute(
                text(f"SELECT COUNT(*) FROM realestate.offer o WHERE {where_sql};"),
                params,
            ).scalar_one()
        )

        sql = text(
            f"""
            SELECT o.offer_id,
                   o.listing_id,
                   o.client_id,
                   o.amount,
                   o.offer_date,
                   o.status,
                   p.street_address,
                   d.name AS district_name,
                   l.asking_price,
                   l.status AS listing_status,
                   cl.first_name || ' ' || cl.last_name AS client_name,
                   cl.fin_code AS client_fin,
                   a.agent_id,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   a.commission_rate AS agent_commission_rate
            FROM realestate.offer o
            JOIN realestate.listing l ON l.listing_id = o.listing_id
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.client cl ON cl.client_id = o.client_id
            JOIN realestate.agent a ON a.agent_id = l.agent_id
            WHERE {where_sql}
            ORDER BY o.offer_date DESC, o.offer_id DESC
            LIMIT :limit OFFSET :offset;
            """
        )
        rows = [dict(r._mapping) for r in db.execute(sql, params).all()]
        return rows, total

    def accept_offer_atomic(self, db: Session, offer_id: int) -> dict:
        """Complete a sale atomically via sp_accept_offer if present, or equivalent 7-step transaction."""
        caps = inspect_db_capabilities(db)
        if "sp_accept_offer" in caps.procs:
            db.execute(text("CALL realestate.sp_accept_offer(:offer_id)"), {"offer_id": offer_id})
            db.flush()
        else:
            offer = db.execute(
                select(Offer).where(Offer.offer_id == offer_id).with_for_update()
            ).scalar_one_or_none()
            if not offer:
                raise AppError(f"Offer {offer_id} does not exist.", status_code=404, code="NOT_FOUND")
            if offer.status != "PENDING":
                raise AppError(
                    f"Offer {offer_id} is {offer.status} and cannot be accepted.",
                    status_code=409,
                )

            listing = db.execute(
                select(Listing).where(Listing.listing_id == offer.listing_id).with_for_update()
            ).scalar_one()
            if listing.listing_type != "SALE":
                raise AppError(
                    f"Listing {listing.listing_id} is not a SALE listing.",
                    status_code=400,
                )
            if listing.status not in ("ACTIVE", "UNDER_OFFER"):
                raise AppError(
                    f"Listing {listing.listing_id} is {listing.status} and cannot accept offers.",
                    status_code=409,
                )

            prop = db.execute(
                select(Property).where(Property.property_id == listing.property_id).with_for_update()
            ).scalar_one()
            if offer.client_id == prop.owner_id:
                raise AppError(
                    f"Client {offer.client_id} owns this property and cannot buy their own property.",
                    status_code=400,
                )

            agent = db.get(Agent, listing.agent_id)
            today = date.today()

            # 1. Accept this offer & reject sibling pending offers
            offer.status = "ACCEPTED"
            sibling_offers = (
                db.execute(
                    select(Offer).where(
                        Offer.listing_id == listing.listing_id,
                        Offer.offer_id != offer_id,
                        Offer.status == "PENDING",
                    )
                )
                .scalars()
                .all()
            )
            for sib in sibling_offers:
                sib.status = "REJECTED"

            # 2. Create Contract + SaleContract
            commission_amount = (offer.amount * agent.commission_rate).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )
            contract = Contract(
                listing_id=listing.listing_id,
                client_id=offer.client_id,
                contract_type="SALE",
                signed_date=today,
            )
            db.add(contract)
            db.flush()

            sale_contract = SaleContract(
                contract_id=contract.contract_id,
                offer_id=offer.offer_id,
                commission_amount=commission_amount,
            )
            db.add(sale_contract)

            # 3. Create 30% / 70% payment installments
            first_inst = (offer.amount * Decimal("0.30")).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )
            second_inst = offer.amount - first_inst
            db.add(
                Payment(
                    contract_id=contract.contract_id,
                    installment_no=1,
                    due_date=today,
                    amount=first_inst,
                )
            )
            db.add(
                Payment(
                    contract_id=contract.contract_id,
                    installment_no=2,
                    due_date=today + timedelta(days=30),
                    amount=second_inst,
                )
            )

            # 4. Close listing & transfer property ownership
            listing.status = "CLOSED"
            listing.closed_date = today
            prop.owner_id = offer.client_id
            db.flush()

        # Fetch complete resulting snapshot
        offer_row = self.get_offer_row(db, offer_id)
        sale_row = db.execute(
            text(
                """
                SELECT c.contract_id, c.signed_date, sc.commission_amount,
                       l.listing_id, l.status AS listing_status,
                       p.property_id, p.owner_id AS new_owner_id
                FROM realestate.sale_contract sc
                JOIN realestate.contract c ON c.contract_id = sc.contract_id
                JOIN realestate.listing l ON l.listing_id = c.listing_id
                JOIN realestate.property p ON p.property_id = l.property_id
                WHERE sc.offer_id = :offer_id;
                """
            ),
            {"offer_id": offer_id},
        ).first()
        sale_data = dict(sale_row._mapping)
        payments = [
            dict(r._mapping)
            for r in db.execute(
                text(
                    """
                    SELECT contract_id, installment_no, due_date, amount, paid_date, method
                    FROM realestate.payment
                    WHERE contract_id = :contract_id
                    ORDER BY installment_no;
                    """
                ),
                {"contract_id": sale_data["contract_id"]},
            ).all()
        ]
        return {
            "offer": offer_row,
            **sale_data,
            "payments": payments,
        }


offer_repo = OfferRepository()
