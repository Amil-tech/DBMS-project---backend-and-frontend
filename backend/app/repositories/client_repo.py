from typing import List, Optional, Tuple

from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import Session

from app.models import Agent, City, Client, Contract, District, Listing, Offer, Property, Viewing
from app.repositories import clamp_pagination


class ClientRepository:
    def list_clients(
        self,
        db: Session,
        search: Optional[str] = None,
        fin_code: Optional[str] = None,
        role: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        page, page_size, offset = clamp_pagination(page, page_size)

        clauses = ["1=1"]
        params: dict = {"limit": page_size, "offset": offset}

        if fin_code:
            clauses.append("c.fin_code = :fin_code")
            params["fin_code"] = fin_code.strip().upper()

        if search:
            term = search.strip()
            params["like"] = f"%{term}%"
            params["email_like"] = f"%{term.lower()}%"
            clauses.append(
                """(
                    c.fin_code ILIKE :like
                    OR c.first_name ILIKE :like
                    OR c.last_name ILIKE :like
                    OR (c.first_name || ' ' || c.last_name) ILIKE :like
                    OR lower(c.email) LIKE :email_like
                    OR c.phone ILIKE :like
                )"""
            )

        if role == "OWNER":
            clauses.append("c.client_id IN (SELECT owner_id FROM realestate.property)")
        elif role == "BUYER":
            clauses.append(
                "c.client_id IN (SELECT client_id FROM realestate.contract WHERE contract_type = 'SALE')"
            )
        elif role == "TENANT":
            clauses.append(
                "c.client_id IN (SELECT client_id FROM realestate.contract WHERE contract_type = 'LEASE')"
            )
        elif role == "OWNER_AND_TENANT":
            clauses.append(
                """(
                    c.client_id IN (SELECT owner_id FROM realestate.property)
                    AND c.client_id IN (SELECT client_id FROM realestate.contract WHERE contract_type = 'LEASE')
                )"""
            )

        where_sql = " AND ".join(clauses)
        total = int(
            db.execute(
                text(f"SELECT COUNT(*) FROM realestate.client c WHERE {where_sql}"),
                params,
            ).scalar_one()
        )

        sql = text(
            f"""
            SELECT c.client_id,
                   c.fin_code,
                   c.first_name,
                   c.last_name,
                   c.email,
                   c.phone,
                   c.registered_at,
                   (SELECT COUNT(*) FROM realestate.property p WHERE p.owner_id = c.client_id) AS owned_properties_count,
                   (SELECT COUNT(*) FROM realestate.offer o WHERE o.client_id = c.client_id) AS offers_count,
                   (SELECT COUNT(*) FROM realestate.contract ct WHERE ct.client_id = c.client_id) AS contracts_count
            FROM realestate.client c
            WHERE {where_sql}
            ORDER BY c.client_id DESC
            LIMIT :limit OFFSET :offset;
            """
        )
        rows = [dict(r._mapping) for r in db.execute(sql, params).all()]
        return rows, total

    def get_client(self, db: Session, client_id: int) -> Optional[Client]:
        return db.get(Client, client_id)

    def get_client_summary(self, db: Session, client_id: int) -> Optional[dict]:
        sql = text(
            """
            SELECT c.client_id,
                   c.fin_code,
                   c.first_name,
                   c.last_name,
                   c.email,
                   c.phone,
                   c.registered_at,
                   (SELECT COUNT(*) FROM realestate.property p WHERE p.owner_id = c.client_id) AS owned_properties_count,
                   (SELECT COUNT(*) FROM realestate.offer o WHERE o.client_id = c.client_id) AS offers_count,
                   (SELECT COUNT(*) FROM realestate.contract ct WHERE ct.client_id = c.client_id) AS contracts_count
            FROM realestate.client c
            WHERE c.client_id = :client_id;
            """
        )
        row = db.execute(sql, {"client_id": client_id}).first()
        return dict(row._mapping) if row else None

    def get_owned_properties(self, db: Session, client_id: int) -> List[dict]:
        stmt = (
            select(
                Property.property_id,
                Property.street_address,
                District.name.label("district_name"),
                City.name.label("city_name"),
                Property.area_sqm,
                Property.property_type,
            )
            .join(District, District.district_id == Property.district_id)
            .join(City, City.city_id == District.city_id)
            .where(Property.owner_id == client_id)
            .order_by(Property.property_id.desc())
        )
        return [dict(r._mapping) for r in db.execute(stmt).all()]

    def get_viewings(self, db: Session, client_id: int) -> List[dict]:
        stmt = (
            select(
                Viewing.viewing_id,
                Viewing.listing_id,
                Property.street_address,
                (Agent.first_name + " " + Agent.last_name).label("agent_name"),
                Viewing.scheduled_at,
                Viewing.status,
                Viewing.rating,
            )
            .join(Listing, Listing.listing_id == Viewing.listing_id)
            .join(Property, Property.property_id == Listing.property_id)
            .join(Agent, Agent.agent_id == Viewing.agent_id)
            .where(Viewing.client_id == client_id)
            .order_by(Viewing.scheduled_at.desc())
        )
        return [dict(r._mapping) for r in db.execute(stmt).all()]

    def get_offers(self, db: Session, client_id: int) -> List[dict]:
        stmt = (
            select(
                Offer.offer_id,
                Offer.listing_id,
                Property.street_address,
                Offer.amount,
                Offer.offer_date,
                Offer.status,
            )
            .join(Listing, Listing.listing_id == Offer.listing_id)
            .join(Property, Property.property_id == Listing.property_id)
            .where(Offer.client_id == client_id)
            .order_by(Offer.offer_date.desc(), Offer.offer_id.desc())
        )
        return [dict(r._mapping) for r in db.execute(stmt).all()]

    def get_contracts(self, db: Session, client_id: int) -> List[dict]:
        stmt = (
            select(
                Contract.contract_id,
                Contract.listing_id,
                Property.street_address,
                Contract.contract_type,
                Contract.signed_date,
            )
            .join(Listing, Listing.listing_id == Contract.listing_id)
            .join(Property, Property.property_id == Listing.property_id)
            .where(Contract.client_id == client_id)
            .order_by(Contract.signed_date.desc(), Contract.contract_id.desc())
        )
        return [dict(r._mapping) for r in db.execute(stmt).all()]


client_repo = ClientRepository()
