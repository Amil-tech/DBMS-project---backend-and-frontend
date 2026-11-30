import calendar
from datetime import date, timedelta
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.database import inspect_db_capabilities
from app.core.exceptions import AppError
from app.models import Contract, LeaseContract, Listing, Payment, Property
from app.repositories import clamp_pagination


def _add_months(source_date: date, months: int) -> date:
    month_idx = source_date.month - 1 + months
    year = source_date.year + month_idx // 12
    month = month_idx % 12 + 1
    day = min(source_date.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)


class ContractRepository:
    def list_contracts(
        self,
        db: Session,
        contract_type: Optional[str] = None,
        client_id: Optional[int] = None,
        agent_id: Optional[int] = None,
        from_date: Optional[date] = None,
        to_date: Optional[date] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        page, page_size, offset = clamp_pagination(page, page_size)
        clauses = ["1=1"]
        params: dict = {"limit": page_size, "offset": offset}

        if contract_type:
            clauses.append("ct.contract_type = :contract_type")
            params["contract_type"] = contract_type
        if client_id is not None:
            clauses.append("ct.client_id = :client_id")
            params["client_id"] = client_id
        if agent_id is not None:
            clauses.append("l.agent_id = :agent_id")
            params["agent_id"] = agent_id
        if from_date is not None:
            clauses.append("ct.signed_date >= :from_date")
            params["from_date"] = from_date
        if to_date is not None:
            clauses.append("ct.signed_date <= :to_date")
            params["to_date"] = to_date

        where_sql = " AND ".join(clauses)
        total = int(
            db.execute(
                text(
                    f"""
                    SELECT COUNT(*)
                    FROM realestate.contract ct
                    JOIN realestate.listing l ON l.listing_id = ct.listing_id
                    WHERE {where_sql};
                    """
                ),
                params,
            ).scalar_one()
        )

        sql = text(
            f"""
            SELECT ct.contract_id,
                   ct.listing_id,
                   ct.client_id,
                   ct.contract_type,
                   ct.signed_date,
                   cl.first_name || ' ' || cl.last_name AS client_name,
                   cl.fin_code AS client_fin,
                   cl.phone AS client_phone,
                   p.property_id,
                   p.street_address,
                   d.name AS district_name,
                   ci.name AS city_name,
                   a.agent_id,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   COALESCE(o.amount, lc.monthly_rent) AS contract_value,
                   sc.commission_amount,
                   lc.start_date,
                   lc.end_date,
                   lc.deposit_amount,
                   COALESCE(ps.total_installments, 0) AS total_installments,
                   COALESCE(ps.paid_installments, 0) AS paid_installments,
                   COALESCE(ps.overdue_installments, 0) AS overdue_installments
            FROM realestate.contract ct
            JOIN realestate.client cl ON cl.client_id = ct.client_id
            JOIN realestate.listing l ON l.listing_id = ct.listing_id
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.city ci ON ci.city_id = d.city_id
            JOIN realestate.agent a ON a.agent_id = l.agent_id
            LEFT JOIN realestate.sale_contract sc ON sc.contract_id = ct.contract_id
            LEFT JOIN realestate.offer o ON o.offer_id = sc.offer_id
            LEFT JOIN realestate.lease_contract lc ON lc.contract_id = ct.contract_id
            LEFT JOIN LATERAL (
                SELECT COUNT(*) AS total_installments,
                       COUNT(*) FILTER (WHERE pay.paid_date IS NOT NULL) AS paid_installments,
                       COUNT(*) FILTER (WHERE pay.paid_date IS NULL AND pay.due_date < CURRENT_DATE) AS overdue_installments
                FROM realestate.payment pay
                WHERE pay.contract_id = ct.contract_id
            ) ps ON true
            WHERE {where_sql}
            ORDER BY ct.signed_date DESC, ct.contract_id DESC
            LIMIT :limit OFFSET :offset;
            """
        )
        rows = [dict(r._mapping) for r in db.execute(sql, params).all()]
        return rows, total

    def get_contract_detail(self, db: Session, contract_id: int) -> Optional[dict]:
        sql = text(
            """
            SELECT ct.contract_id,
                   ct.listing_id,
                   ct.client_id,
                   ct.contract_type,
                   ct.signed_date,
                   cl.first_name || ' ' || cl.last_name AS client_name,
                   cl.fin_code AS client_fin,
                   cl.phone AS client_phone,
                   p.property_id,
                   p.street_address,
                   d.name AS district_name,
                   ci.name AS city_name,
                   a.agent_id,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   COALESCE(o.amount, lc.monthly_rent) AS contract_value,
                   sc.offer_id,
                   o.amount AS offer_amount,
                   sc.commission_amount,
                   lc.start_date,
                   lc.end_date,
                   lc.monthly_rent,
                   lc.deposit_amount
            FROM realestate.contract ct
            JOIN realestate.client cl ON cl.client_id = ct.client_id
            JOIN realestate.listing l ON l.listing_id = ct.listing_id
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.city ci ON ci.city_id = d.city_id
            JOIN realestate.agent a ON a.agent_id = l.agent_id
            LEFT JOIN realestate.sale_contract sc ON sc.contract_id = ct.contract_id
            LEFT JOIN realestate.offer o ON o.offer_id = sc.offer_id
            LEFT JOIN realestate.lease_contract lc ON lc.contract_id = ct.contract_id
            WHERE ct.contract_id = :contract_id;
            """
        )
        row = db.execute(sql, {"contract_id": contract_id}).first()
        if not row:
            return None
        base = dict(row._mapping)

        payments = [
            dict(r._mapping)
            for r in db.execute(
                text(
                    """
                    SELECT pay.contract_id,
                           pay.installment_no,
                           pay.due_date,
                           pay.amount,
                           pay.paid_date,
                           pay.method,
                           CASE
                               WHEN pay.paid_date IS NOT NULL THEN 'PAID'
                               WHEN pay.due_date < CURRENT_DATE THEN 'OVERDUE'
                               ELSE 'UPCOMING'
                           END AS status,
                           CASE
                               WHEN pay.paid_date IS NULL AND pay.due_date < CURRENT_DATE
                               THEN (CURRENT_DATE - pay.due_date)
                               ELSE 0
                           END AS days_overdue
                    FROM realestate.payment pay
                    WHERE pay.contract_id = :contract_id
                    ORDER BY pay.installment_no ASC;
                    """
                ),
                {"contract_id": contract_id},
            ).all()
        ]

        total_inst = len(payments)
        paid_inst = sum(1 for p in payments if p["status"] == "PAID")
        overdue_inst = sum(1 for p in payments if p["status"] == "OVERDUE")

        sale_detail = (
            {
                "contract_id": base["contract_id"],
                "offer_id": base["offer_id"],
                "offer_amount": base["offer_amount"],
                "commission_amount": base["commission_amount"],
            }
            if base["contract_type"] == "SALE" and base["offer_id"] is not None
            else None
        )
        lease_detail = (
            {
                "contract_id": base["contract_id"],
                "start_date": base["start_date"],
                "end_date": base["end_date"],
                "monthly_rent": base["monthly_rent"],
                "deposit_amount": base["deposit_amount"],
            }
            if base["contract_type"] == "LEASE" and base["start_date"] is not None
            else None
        )

        return {
            **base,
            "total_installments": total_inst,
            "paid_installments": paid_inst,
            "overdue_installments": overdue_inst,
            "sale_detail": sale_detail,
            "lease_detail": lease_detail,
            "payments": payments,
        }

    def create_lease_atomic(
        self,
        db: Session,
        listing_id: int,
        client_id: int,
        start_date: date,
        duration_months: int,
        monthly_rent: Decimal,
        deposit_amount: Optional[Decimal] = None,
        signed_date: Optional[date] = None,
    ) -> dict:
        caps = inspect_db_capabilities(db)
        if "sp_create_lease" in caps.procs:
            db.execute(
                text(
                    "CALL realestate.sp_create_lease(:listing_id, :client_id, :start_date, :duration_months, :monthly_rent, :deposit_amount, :signed_date)"
                ),
                {
                    "listing_id": listing_id,
                    "client_id": client_id,
                    "start_date": start_date,
                    "duration_months": duration_months,
                    "monthly_rent": monthly_rent,
                    "deposit_amount": deposit_amount,
                    "signed_date": signed_date,
                },
            )
            db.flush()
            contract_id = db.execute(
                select(Contract.contract_id).where(Contract.listing_id == listing_id)
            ).scalar_one()
        else:
            listing = db.execute(
                select(Listing).where(Listing.listing_id == listing_id).with_for_update()
            ).scalar_one_or_none()
            if not listing:
                raise AppError(f"Listing {listing_id} does not exist.", status_code=404, code="NOT_FOUND")
            if listing.listing_type != "RENT":
                raise AppError(
                    f"Listing {listing_id} is a SALE listing and cannot have a LEASE contract.",
                    status_code=400,
                )
            if listing.status not in ("ACTIVE", "UNDER_OFFER"):
                raise AppError(
                    f"Listing {listing_id} is {listing.status} and cannot be leased.",
                    status_code=409,
                )

            prop = db.get(Property, listing.property_id)
            if prop and prop.owner_id == client_id:
                raise AppError(
                    f"Client {client_id} owns this property and cannot lease their own property.",
                    status_code=400,
                )

            eff_signed = signed_date or date.today()
            if eff_signed < listing.listed_date:
                raise AppError(
                    "Signed/closing date cannot be earlier than the listing's listed date.",
                    status_code=422,
                )
            eff_deposit = deposit_amount if deposit_amount is not None else monthly_rent
            end_date = _add_months(start_date, duration_months) - timedelta(days=1)

            contract = Contract(
                listing_id=listing_id,
                client_id=client_id,
                contract_type="LEASE",
                signed_date=eff_signed,
            )
            db.add(contract)
            db.flush()

            lease = LeaseContract(
                contract_id=contract.contract_id,
                start_date=start_date,
                end_date=end_date,
                monthly_rent=monthly_rent,
                deposit_amount=eff_deposit,
            )
            db.add(lease)

            for idx in range(1, duration_months + 1):
                db.add(
                    Payment(
                        contract_id=contract.contract_id,
                        installment_no=idx,
                        due_date=_add_months(start_date, idx - 1),
                        amount=monthly_rent,
                    )
                )

            listing.status = "CLOSED"
            listing.closed_date = eff_signed
            db.flush()
            contract_id = contract.contract_id

        return self.get_contract_detail(db, contract_id)


contract_repo = ContractRepository()
