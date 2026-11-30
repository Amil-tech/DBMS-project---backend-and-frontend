from datetime import datetime
from typing import List, Optional, Tuple

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models import Viewing
from app.repositories import clamp_pagination


class ViewingRepository:
    def get_viewing(self, db: Session, viewing_id: int) -> Optional[Viewing]:
        return db.get(Viewing, viewing_id)

    def get_viewing_row(self, db: Session, viewing_id: int) -> Optional[dict]:
        sql = text(
            """
            SELECT v.viewing_id,
                   v.listing_id,
                   v.client_id,
                   v.agent_id,
                   v.scheduled_at,
                   v.status,
                   v.rating,
                   p.street_address,
                   d.name AS district_name,
                   ci.name AS city_name,
                   l.listing_type,
                   l.asking_price,
                   cl.first_name || ' ' || cl.last_name AS client_name,
                   cl.phone AS client_phone,
                   a.first_name || ' ' || a.last_name AS agent_name
            FROM realestate.viewing v
            JOIN realestate.listing l ON l.listing_id = v.listing_id
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.city ci ON ci.city_id = d.city_id
            JOIN realestate.client cl ON cl.client_id = v.client_id
            JOIN realestate.agent a ON a.agent_id = v.agent_id
            WHERE v.viewing_id = :viewing_id;
            """
        )
        row = db.execute(sql, {"viewing_id": viewing_id}).first()
        return dict(row._mapping) if row else None

    def list_viewings(
        self,
        db: Session,
        listing_id: Optional[int] = None,
        client_id: Optional[int] = None,
        agent_id: Optional[int] = None,
        status: Optional[str] = None,
        from_date: Optional[datetime] = None,
        to_date: Optional[datetime] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        page, page_size, offset = clamp_pagination(page, page_size)
        clauses = ["1=1"]
        params: dict = {"limit": page_size, "offset": offset}

        if listing_id is not None:
            clauses.append("v.listing_id = :listing_id")
            params["listing_id"] = listing_id
        if client_id is not None:
            clauses.append("v.client_id = :client_id")
            params["client_id"] = client_id
        if agent_id is not None:
            clauses.append("v.agent_id = :agent_id")
            params["agent_id"] = agent_id
        if status:
            clauses.append("v.status = :status")
            params["status"] = status
        if from_date is not None:
            clauses.append("v.scheduled_at >= :from_date")
            params["from_date"] = from_date
        if to_date is not None:
            clauses.append("v.scheduled_at <= :to_date")
            params["to_date"] = to_date

        where_sql = " AND ".join(clauses)
        total = int(
            db.execute(
                text(f"SELECT COUNT(*) FROM realestate.viewing v WHERE {where_sql};"),
                params,
            ).scalar_one()
        )

        sql = text(
            f"""
            SELECT v.viewing_id,
                   v.listing_id,
                   v.client_id,
                   v.agent_id,
                   v.scheduled_at,
                   v.status,
                   v.rating,
                   p.street_address,
                   d.name AS district_name,
                   ci.name AS city_name,
                   l.listing_type,
                   l.asking_price,
                   cl.first_name || ' ' || cl.last_name AS client_name,
                   cl.phone AS client_phone,
                   a.first_name || ' ' || a.last_name AS agent_name
            FROM realestate.viewing v
            JOIN realestate.listing l ON l.listing_id = v.listing_id
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.city ci ON ci.city_id = d.city_id
            JOIN realestate.client cl ON cl.client_id = v.client_id
            JOIN realestate.agent a ON a.agent_id = v.agent_id
            WHERE {where_sql}
            ORDER BY v.scheduled_at DESC, v.viewing_id DESC
            LIMIT :limit OFFSET :offset;
            """
        )
        rows = [dict(r._mapping) for r in db.execute(sql, params).all()]
        return rows, total


viewing_repo = ViewingRepository()
