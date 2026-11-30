from datetime import date
from decimal import Decimal
from typing import Dict, List, Optional, Tuple

from sqlalchemy import Select, case, func, or_, select, text
from sqlalchemy.orm import Session, aliased

from app.core.database import inspect_db_capabilities
from app.models import Agent, Contract, Listing, Office, Offer, Property, SaleContract, Viewing
from app.repositories import clamp_pagination


class AgentRepository:
    def list_agents(
        self,
        db: Session,
        office_id: Optional[int] = None,
        is_active: Optional[bool] = None,
        manager_id: Optional[int] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        page, page_size, offset = clamp_pagination(page, page_size)
        Mgr = aliased(Agent)

        filters = []
        if office_id is not None:
            filters.append(Agent.office_id == office_id)
        if is_active is not None:
            filters.append(Agent.is_active.is_(is_active))
        if manager_id is not None:
            filters.append(Agent.manager_id == manager_id)
        if search:
            like = f"%{search.strip()}%"
            filters.append(
                or_(
                    Agent.first_name.ilike(like),
                    Agent.last_name.ilike(like),
                    (Agent.first_name + " " + Agent.last_name).ilike(like),
                    Agent.email.ilike(like),
                    Agent.license_no.ilike(like),
                )
            )

        count_stmt = select(func.count(Agent.agent_id)).where(*filters)
        total = int(db.execute(count_stmt).scalar_one())

        stmt = (
            select(
                Agent.agent_id,
                Agent.office_id,
                Agent.manager_id,
                Agent.first_name,
                Agent.last_name,
                Agent.email,
                Agent.phone,
                Agent.license_no,
                Agent.hire_date,
                Agent.commission_rate,
                Agent.is_active,
                Office.name.label("office_name"),
                (Mgr.first_name + " " + Mgr.last_name).label("manager_name"),
            )
            .join(Office, Office.office_id == Agent.office_id)
            .outerjoin(Mgr, Mgr.agent_id == Agent.manager_id)
            .where(*filters)
            .order_by(Agent.agent_id)
            .offset(offset)
            .limit(page_size)
        )
        rows = [dict(r._mapping) for r in db.execute(stmt).all()]
        return rows, total

    def get_agent(self, db: Session, agent_id: int) -> Optional[Agent]:
        return db.get(Agent, agent_id)

    def get_agent_row(self, db: Session, agent_id: int) -> Optional[dict]:
        Mgr = aliased(Agent)
        stmt = (
            select(
                Agent.agent_id,
                Agent.office_id,
                Agent.manager_id,
                Agent.first_name,
                Agent.last_name,
                Agent.email,
                Agent.phone,
                Agent.license_no,
                Agent.hire_date,
                Agent.commission_rate,
                Agent.is_active,
                Office.name.label("office_name"),
                (Mgr.first_name + " " + Mgr.last_name).label("manager_name"),
            )
            .join(Office, Office.office_id == Agent.office_id)
            .outerjoin(Mgr, Mgr.agent_id == Agent.manager_id)
            .where(Agent.agent_id == agent_id)
        )
        row = db.execute(stmt).first()
        return dict(row._mapping) if row else None

    def get_subordinates(self, db: Session, agent_id: int) -> List[dict]:
        rows, _ = self.list_agents(db, manager_id=agent_id, page=1, page_size=100)
        return rows

    def get_recent_listings(self, db: Session, agent_id: int, limit: int = 10) -> List[dict]:
        stmt = (
            select(
                Listing.listing_id,
                Listing.property_id,
                Property.street_address,
                Listing.listing_type,
                Listing.asking_price,
                Listing.status,
                Listing.listed_date,
            )
            .join(Property, Property.property_id == Listing.property_id)
            .where(Listing.agent_id == agent_id)
            .order_by(Listing.listed_date.desc(), Listing.listing_id.desc())
            .limit(limit)
        )
        return [dict(r._mapping) for r in db.execute(stmt).all()]

    def has_supervision_cycle(self, db: Session, agent_id: int, new_manager_id: int) -> bool:
        """Return True if new_manager_id is agent_id or a descendant of agent_id."""
        if new_manager_id == agent_id:
            return True
        sql = text(
            """
            WITH RECURSIVE subordinates AS (
                SELECT agent_id FROM realestate.agent WHERE manager_id = :agent_id
                UNION ALL
                SELECT a.agent_id FROM realestate.agent a
                JOIN subordinates s ON a.manager_id = s.agent_id
            )
            SELECT EXISTS(SELECT 1 FROM subordinates WHERE agent_id = :new_manager_id);
            """
        )
        return bool(db.execute(sql, {"agent_id": agent_id, "new_manager_id": new_manager_id}).scalar_one())

    def get_hierarchy(self, db: Session, office_id: Optional[int] = None) -> List[dict]:
        """Recursive CTE (Report Q10) returning nested manager->subordinate tree."""
        sql = text(
            """
            WITH RECURSIVE hierarchy AS (
                SELECT a.agent_id,
                       a.first_name || ' ' || a.last_name AS full_name,
                       a.office_id,
                       o.name AS office_name,
                       a.is_active,
                       a.commission_rate,
                       a.manager_id,
                       1 AS level,
                       (a.first_name || ' ' || a.last_name)::TEXT AS path
                FROM realestate.agent a
                JOIN realestate.office o ON o.office_id = a.office_id
                WHERE a.manager_id IS NULL
                UNION ALL
                SELECT a.agent_id,
                       a.first_name || ' ' || a.last_name AS full_name,
                       a.office_id,
                       o.name AS office_name,
                       a.is_active,
                       a.commission_rate,
                       a.manager_id,
                       h.level + 1,
                       h.path || ' > ' || a.first_name || ' ' || a.last_name
                FROM realestate.agent a
                JOIN realestate.office o ON o.office_id = a.office_id
                JOIN hierarchy h ON a.manager_id = h.agent_id
            )
            SELECT agent_id, full_name, office_id, office_name, is_active,
                   commission_rate, manager_id, level, path
            FROM hierarchy
            ORDER BY path;
            """
        )
        flat = [dict(r._mapping) for r in db.execute(sql).all()]
        nodes_by_id: Dict[int, dict] = {
            row["agent_id"]: {**row, "children": []} for row in flat
        }
        roots: List[dict] = []
        for row in flat:
            node = nodes_by_id[row["agent_id"]]
            mgr_id = row["manager_id"]
            if mgr_id is not None and mgr_id in nodes_by_id:
                nodes_by_id[mgr_id]["children"].append(node)
            else:
                roots.append(node)

        if office_id is not None:
            def filter_tree(node: dict) -> Optional[dict]:
                filtered_children = [c for c in (filter_tree(ch) for ch in node["children"]) if c is not None]
                if node["office_id"] == office_id or filtered_children:
                    return {**node, "children": filtered_children}
                return None

            roots = [r for r in (filter_tree(root) for root in roots) if r is not None]

        return roots

    def get_performance(
        self,
        db: Session,
        office_id: Optional[int] = None,
        is_active: Optional[bool] = None,
        sort_by: str = "total_sales_volume",
    ) -> List[dict]:
        caps = inspect_db_capabilities(db)
        allowed_sort = {
            "total_sales_volume": "total_sales_volume DESC",
            "total_commission": "total_commission DESC",
            "sales_count": "sales_count DESC",
            "leases_count": "leases_count DESC",
            "avg_viewing_rating": "avg_viewing_rating DESC NULLS LAST",
            "agent_name": "agent_name ASC",
        }
        order_clause = allowed_sort.get(sort_by, "total_sales_volume DESC")

        if "v_agent_performance" in caps.views:
            # Query view if installed, otherwise compute directly below
            clauses = ["1=1"]
            params: dict = {}
            if is_active is not None:
                clauses.append("is_active = :is_active")
                params["is_active"] = is_active
            if office_id is not None:
                clauses.append(
                    "agent_id IN (SELECT agent_id FROM realestate.agent WHERE office_id = :office_id)"
                )
                params["office_id"] = office_id
            sql = text(
                f"SELECT * FROM realestate.v_agent_performance WHERE {' AND '.join(clauses)} ORDER BY {order_clause}"
            )
            return [dict(r._mapping) for r in db.execute(sql, params).all()]

        clauses = ["1=1"]
        params = {}
        if office_id is not None:
            clauses.append("a.office_id = :office_id")
            params["office_id"] = office_id
        if is_active is not None:
            clauses.append("a.is_active = :is_active")
            params["is_active"] = is_active

        sql = text(
            f"""
            WITH listing_stats AS (
                SELECT l.agent_id,
                       COUNT(*) AS total_listings,
                       COUNT(*) FILTER (WHERE l.status IN ('ACTIVE', 'UNDER_OFFER')) AS active_listings,
                       COUNT(c.contract_id) FILTER (WHERE c.contract_type = 'SALE') AS sales_count,
                       COUNT(c.contract_id) FILTER (WHERE c.contract_type = 'LEASE') AS leases_count,
                       COALESCE(SUM(o.amount), 0)::NUMERIC(14,2) AS total_sales_volume,
                       COALESCE(SUM(sc.commission_amount), 0)::NUMERIC(14,2) AS total_commission
                FROM realestate.listing l
                LEFT JOIN realestate.contract c ON c.listing_id = l.listing_id
                LEFT JOIN realestate.sale_contract sc ON sc.contract_id = c.contract_id
                LEFT JOIN realestate.offer o ON o.offer_id = sc.offer_id
                GROUP BY l.agent_id
            ),
            viewing_stats AS (
                SELECT agent_id,
                       ROUND(AVG(rating), 2) AS avg_viewing_rating
                FROM realestate.viewing
                WHERE rating IS NOT NULL
                GROUP BY agent_id
            )
            SELECT a.agent_id,
                   a.first_name || ' ' || a.last_name AS agent_name,
                   ofc.name AS office_name,
                   a.is_active,
                   COALESCE(ls.total_listings, 0) AS total_listings,
                   COALESCE(ls.active_listings, 0) AS active_listings,
                   COALESCE(ls.sales_count, 0) AS sales_count,
                   COALESCE(ls.leases_count, 0) AS leases_count,
                   COALESCE(ls.total_sales_volume, 0)::NUMERIC(14,2) AS total_sales_volume,
                   COALESCE(ls.total_commission, 0)::NUMERIC(14,2) AS total_commission,
                   vs.avg_viewing_rating
            FROM realestate.agent a
            JOIN realestate.office ofc ON ofc.office_id = a.office_id
            LEFT JOIN listing_stats ls ON ls.agent_id = a.agent_id
            LEFT JOIN viewing_stats vs ON vs.agent_id = a.agent_id
            WHERE {' AND '.join(clauses)}
            ORDER BY {order_clause}, a.agent_id ASC;
            """
        )
        return [dict(r._mapping) for r in db.execute(sql, params).all()]

    def get_commission(
        self, db: Session, agent_id: int, start_date: date, end_date: date
    ) -> Decimal:
        caps = inspect_db_capabilities(db)
        if "fn_agent_commission" in caps.procs:
            val = db.execute(
                text("SELECT realestate.fn_agent_commission(:agent_id, :start_date, :end_date)"),
                {"agent_id": agent_id, "start_date": start_date, "end_date": end_date},
            ).scalar_one()
            return Decimal(val or 0)

        stmt = (
            select(func.coalesce(func.sum(SaleContract.commission_amount), 0))
            .join(Contract, Contract.contract_id == SaleContract.contract_id)
            .join(Listing, Listing.listing_id == Contract.listing_id)
            .where(
                Listing.agent_id == agent_id,
                Contract.signed_date.between(start_date, end_date),
            )
        )
        return Decimal(db.execute(stmt).scalar_one())


agent_repo = AgentRepository()
