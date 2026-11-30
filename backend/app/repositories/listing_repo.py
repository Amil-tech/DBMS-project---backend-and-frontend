from datetime import date
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.database import inspect_db_capabilities
from app.models import Listing, ListingPriceHistory
from app.repositories import clamp_pagination


class ListingRepository:
    def get_listing(self, db: Session, listing_id: int) -> Optional[Listing]:
        return db.get(Listing, listing_id)

    def get_listing_row(self, db: Session, listing_id: int) -> Optional[dict]:
        sql = text(
            """
            SELECT l.listing_id,
                   l.property_id,
                   l.agent_id,
                   l.listing_type,
                   l.asking_price,
                   l.listed_date,
                   l.status,
                   l.closed_date,
                   p.street_address,
                   d.name AS district_name,
                   c.name AS city_name,
                   p.property_type,
                   p.area_sqm,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   o.name AS office_name,
                   ROUND(l.asking_price / p.area_sqm, 2) AS price_per_sqm,
                   (COALESCE(l.closed_date, CURRENT_DATE) - l.listed_date) AS days_on_market
            FROM realestate.listing l
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.city c ON c.city_id = d.city_id
            JOIN realestate.agent a ON a.agent_id = l.agent_id
            JOIN realestate.office o ON o.office_id = a.office_id
            WHERE l.listing_id = :listing_id;
            """
        )
        row = db.execute(sql, {"listing_id": listing_id}).first()
        return dict(row._mapping) if row else None

    def get_price_per_sqm(self, db: Session, listing_id: int) -> Decimal:
        caps = inspect_db_capabilities(db)
        if "fn_price_per_sqm" in caps.procs:
            val = db.execute(
                text("SELECT realestate.fn_price_per_sqm(:listing_id)"),
                {"listing_id": listing_id},
            ).scalar_one()
            return Decimal(val)
        val = db.execute(
            text(
                """
                SELECT ROUND(l.asking_price / p.area_sqm, 2)
                FROM realestate.listing l
                JOIN realestate.property p ON p.property_id = l.property_id
                WHERE l.listing_id = :listing_id;
                """
            ),
            {"listing_id": listing_id},
        ).scalar_one()
        return Decimal(val)

    def list_listings(
        self,
        db: Session,
        listing_type: Optional[str] = None,
        status: Optional[str] = None,
        property_type: Optional[str] = None,
        city_id: Optional[int] = None,
        district_id: Optional[int] = None,
        agent_id: Optional[int] = None,
        property_id: Optional[int] = None,
        min_price: Optional[Decimal] = None,
        max_price: Optional[Decimal] = None,
        min_area: Optional[Decimal] = None,
        max_area: Optional[Decimal] = None,
        search: Optional[str] = None,
        sort_by: str = "listed_date",
        sort_dir: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        page, page_size, offset = clamp_pagination(page, page_size)
        clauses = ["1=1"]
        params: dict = {"limit": page_size, "offset": offset}

        if listing_type:
            clauses.append("l.listing_type = :listing_type")
            params["listing_type"] = listing_type
        if status:
            if status == "OPEN":
                clauses.append("l.status IN ('ACTIVE', 'UNDER_OFFER')")
            else:
                clauses.append("l.status = :status")
                params["status"] = status
        if property_type:
            clauses.append("p.property_type = :property_type")
            params["property_type"] = property_type
        if city_id is not None:
            clauses.append("d.city_id = :city_id")
            params["city_id"] = city_id
        if district_id is not None:
            clauses.append("p.district_id = :district_id")
            params["district_id"] = district_id
        if agent_id is not None:
            clauses.append("l.agent_id = :agent_id")
            params["agent_id"] = agent_id
        if property_id is not None:
            clauses.append("l.property_id = :property_id")
            params["property_id"] = property_id
        if min_price is not None:
            clauses.append("l.asking_price >= :min_price")
            params["min_price"] = min_price
        if max_price is not None:
            clauses.append("l.asking_price <= :max_price")
            params["max_price"] = max_price
        if min_area is not None:
            clauses.append("p.area_sqm >= :min_area")
            params["min_area"] = min_area
        if max_area is not None:
            clauses.append("p.area_sqm <= :max_area")
            params["max_area"] = max_area
        if search:
            clauses.append(
                "(p.street_address ILIKE :like OR d.name ILIKE :like OR c.name ILIKE :like OR (a.first_name || ' ' || a.last_name) ILIKE :like)"
            )
            params["like"] = f"%{search.strip()}%"

        sort_map = {
            "listed_date": "l.listed_date",
            "asking_price": "l.asking_price",
            "area_sqm": "p.area_sqm",
            "price_per_sqm": "(l.asking_price / p.area_sqm)",
            "listing_id": "l.listing_id",
        }
        sort_col = sort_map.get(sort_by, "l.listed_date")
        direction = "ASC" if sort_dir.lower() == "asc" else "DESC"
        where_sql = " AND ".join(clauses)

        total = int(
            db.execute(
                text(
                    f"""
                    SELECT COUNT(*)
                    FROM realestate.listing l
                    JOIN realestate.property p ON p.property_id = l.property_id
                    JOIN realestate.district d ON d.district_id = p.district_id
                    JOIN realestate.city c ON c.city_id = d.city_id
                    JOIN realestate.agent a ON a.agent_id = l.agent_id
                    WHERE {where_sql};
                    """
                ),
                params,
            ).scalar_one()
        )

        sql = text(
            f"""
            SELECT l.listing_id,
                   l.property_id,
                   l.agent_id,
                   l.listing_type,
                   l.asking_price,
                   l.listed_date,
                   l.status,
                   l.closed_date,
                   p.street_address,
                   d.name AS district_name,
                   c.name AS city_name,
                   p.property_type,
                   p.area_sqm,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   o.name AS office_name,
                   ROUND(l.asking_price / p.area_sqm, 2) AS price_per_sqm,
                   (COALESCE(l.closed_date, CURRENT_DATE) - l.listed_date) AS days_on_market
            FROM realestate.listing l
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.city c ON c.city_id = d.city_id
            JOIN realestate.agent a ON a.agent_id = l.agent_id
            JOIN realestate.office o ON o.office_id = a.office_id
            WHERE {where_sql}
            ORDER BY {sort_col} {direction}, l.listing_id DESC
            LIMIT :limit OFFSET :offset;
            """
        )
        rows = [dict(r._mapping) for r in db.execute(sql, params).all()]
        return rows, total

    def list_open_listings(
        self,
        db: Session,
        listing_type: Optional[str] = None,
        property_type: Optional[str] = None,
        city_id: Optional[int] = None,
        city_name: Optional[str] = None,
        district_id: Optional[int] = None,
        agent_id: Optional[int] = None,
        min_price: Optional[Decimal] = None,
        max_price: Optional[Decimal] = None,
        min_area: Optional[Decimal] = None,
        max_area: Optional[Decimal] = None,
        search: Optional[str] = None,
        sort_by: str = "listed_date",
        sort_dir: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        page, page_size, offset = clamp_pagination(page, page_size)
        clauses = ["l.status IN ('ACTIVE', 'UNDER_OFFER')"]
        params: dict = {"limit": page_size, "offset": offset}

        if listing_type:
            clauses.append("l.listing_type = :listing_type")
            params["listing_type"] = listing_type
        if property_type:
            clauses.append("p.property_type = :property_type")
            params["property_type"] = property_type
        if city_id is not None:
            clauses.append("d.city_id = :city_id")
            params["city_id"] = city_id
        if city_name:
            clauses.append("c.name ILIKE :city_name")
            params["city_name"] = city_name.strip()
        if district_id is not None:
            clauses.append("p.district_id = :district_id")
            params["district_id"] = district_id
        if agent_id is not None:
            clauses.append("l.agent_id = :agent_id")
            params["agent_id"] = agent_id
        if min_price is not None:
            clauses.append("l.asking_price >= :min_price")
            params["min_price"] = min_price
        if max_price is not None:
            clauses.append("l.asking_price <= :max_price")
            params["max_price"] = max_price
        if min_area is not None:
            clauses.append("p.area_sqm >= :min_area")
            params["min_area"] = min_area
        if max_area is not None:
            clauses.append("p.area_sqm <= :max_area")
            params["max_area"] = max_area
        if search:
            clauses.append(
                "(p.street_address ILIKE :like OR d.name ILIKE :like OR c.name ILIKE :like OR (a.first_name || ' ' || a.last_name) ILIKE :like)"
            )
            params["like"] = f"%{search.strip()}%"

        sort_map = {
            "listed_date": "l.listed_date",
            "asking_price": "l.asking_price",
            "area_sqm": "p.area_sqm",
            "price_per_sqm": "(l.asking_price / p.area_sqm)",
            "days_on_market": "(CURRENT_DATE - l.listed_date)",
            "listing_id": "l.listing_id",
        }
        sort_col = sort_map.get(sort_by, "l.listed_date")
        direction = "ASC" if sort_dir.lower() == "asc" else "DESC"
        where_sql = " AND ".join(clauses)

        total = int(
            db.execute(
                text(
                    f"""
                    SELECT COUNT(*)
                    FROM realestate.listing l
                    JOIN realestate.property p ON p.property_id = l.property_id
                    JOIN realestate.district d ON d.district_id = p.district_id
                    JOIN realestate.city c ON c.city_id = d.city_id
                    JOIN realestate.agent a ON a.agent_id = l.agent_id
                    WHERE {where_sql};
                    """
                ),
                params,
            ).scalar_one()
        )

        sql = text(
            f"""
            SELECT l.listing_id,
                   l.property_id,
                   l.listing_type,
                   l.status,
                   l.asking_price,
                   l.listed_date,
                   (CURRENT_DATE - l.listed_date) AS days_on_market,
                   ROUND(l.asking_price / p.area_sqm, 2) AS price_per_sqm,
                   p.property_type,
                   p.area_sqm,
                   p.street_address,
                   d.district_id,
                   d.name AS district_name,
                   c.city_id,
                   c.name AS city_name,
                   a.agent_id,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   o.name AS office_name
            FROM realestate.listing l
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.city c ON c.city_id = d.city_id
            JOIN realestate.agent a ON a.agent_id = l.agent_id
            JOIN realestate.office o ON o.office_id = a.office_id
            WHERE {where_sql}
            ORDER BY {sort_col} {direction}, l.listing_id DESC
            LIMIT :limit OFFSET :offset;
            """
        )
        rows = [dict(r._mapping) for r in db.execute(sql, params).all()]
        return rows, total

    def get_price_history(self, db: Session, listing_id: int) -> List[dict]:
        stmt = (
            select(
                ListingPriceHistory.history_id,
                ListingPriceHistory.listing_id,
                ListingPriceHistory.old_price,
                ListingPriceHistory.new_price,
                ListingPriceHistory.changed_at,
            )
            .where(ListingPriceHistory.listing_id == listing_id)
            .order_by(ListingPriceHistory.changed_at.asc(), ListingPriceHistory.history_id.asc())
        )
        return [dict(r._mapping) for r in db.execute(stmt).all()]

    def record_price_change_if_no_trigger(
        self, db: Session, listing_id: int, old_price: Decimal, new_price: Decimal
    ) -> Optional[dict]:
        caps = inspect_db_capabilities(db)
        if "trg_listing_price_history" not in caps.triggers:
            entry = ListingPriceHistory(
                listing_id=listing_id,
                old_price=old_price,
                new_price=new_price,
            )
            db.add(entry)
            db.flush()
            db.refresh(entry)
            return {
                "history_id": entry.history_id,
                "listing_id": entry.listing_id,
                "old_price": entry.old_price,
                "new_price": entry.new_price,
                "changed_at": entry.changed_at,
            }

        db.flush()
        row = db.execute(
            select(
                ListingPriceHistory.history_id,
                ListingPriceHistory.listing_id,
                ListingPriceHistory.old_price,
                ListingPriceHistory.new_price,
                ListingPriceHistory.changed_at,
            )
            .where(ListingPriceHistory.listing_id == listing_id)
            .order_by(ListingPriceHistory.history_id.desc())
            .limit(1)
        ).first()
        return dict(row._mapping) if row else None

    def get_listing_viewings(self, db: Session, listing_id: int) -> List[dict]:
        sql = text(
            """
            SELECT v.viewing_id,
                   v.client_id,
                   c.first_name || ' ' || c.last_name AS client_name,
                   c.phone AS client_phone,
                   v.agent_id,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   v.scheduled_at,
                   v.status,
                   v.rating
            FROM realestate.viewing v
            JOIN realestate.client c ON c.client_id = v.client_id
            JOIN realestate.agent a ON a.agent_id = v.agent_id
            WHERE v.listing_id = :listing_id
            ORDER BY v.scheduled_at DESC;
            """
        )
        return [dict(r._mapping) for r in db.execute(sql, {"listing_id": listing_id}).all()]

    def get_listing_offers(self, db: Session, listing_id: int) -> List[dict]:
        sql = text(
            """
            SELECT o.offer_id,
                   o.client_id,
                   c.first_name || ' ' || c.last_name AS client_name,
                   c.fin_code AS client_fin,
                   o.amount,
                   o.offer_date,
                   o.status
            FROM realestate.offer o
            JOIN realestate.client c ON c.client_id = o.client_id
            WHERE o.listing_id = :listing_id
            ORDER BY o.offer_date DESC, o.offer_id DESC;
            """
        )
        return [dict(r._mapping) for r in db.execute(sql, {"listing_id": listing_id}).all()]

    def get_listing_contract(self, db: Session, listing_id: int) -> Optional[dict]:
        sql = text(
            """
            SELECT ct.contract_id,
                   ct.contract_type,
                   ct.signed_date,
                   ct.client_id,
                   c.first_name || ' ' || c.last_name AS client_name
            FROM realestate.contract ct
            JOIN realestate.client c ON c.client_id = ct.client_id
            WHERE ct.listing_id = :listing_id;
            """
        )
        row = db.execute(sql, {"listing_id": listing_id}).first()
        return dict(row._mapping) if row else None


listing_repo = ListingRepository()
