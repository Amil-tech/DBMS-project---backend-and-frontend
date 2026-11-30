from datetime import date
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.repositories import clamp_pagination


class AnalyticsRepository:
    def get_dashboard_summary(self, db: Session, year: Optional[int] = None) -> dict:
        target_year = year
        if target_year is None:
            latest_year = db.execute(
                text("SELECT EXTRACT(YEAR FROM MAX(signed_date))::INT FROM realestate.contract;")
            ).scalar_one()
            target_year = latest_year or date.today().year

        sql = text(
            """
            SELECT
                (SELECT COUNT(*) FROM realestate.listing
                 WHERE listing_type = 'SALE' AND status IN ('ACTIVE', 'UNDER_OFFER')) AS open_sale_listings,
                (SELECT COUNT(*) FROM realestate.listing
                 WHERE listing_type = 'RENT' AND status IN ('ACTIVE', 'UNDER_OFFER')) AS open_rent_listings,
                (SELECT COUNT(*) FROM realestate.listing
                 WHERE status IN ('ACTIVE', 'UNDER_OFFER')) AS total_open_listings,
                (SELECT COUNT(*) FROM realestate.sale_contract sc
                 JOIN realestate.contract c ON c.contract_id = sc.contract_id
                 WHERE EXTRACT(YEAR FROM c.signed_date) = :target_year) AS sales_count,
                (SELECT COALESCE(SUM(o.amount), 0)::NUMERIC(14,2) FROM realestate.sale_contract sc
                 JOIN realestate.contract c ON c.contract_id = sc.contract_id
                 JOIN realestate.offer o ON o.offer_id = sc.offer_id
                 WHERE EXTRACT(YEAR FROM c.signed_date) = :target_year) AS sales_volume,
                (SELECT COALESCE(SUM(sc.commission_amount), 0)::NUMERIC(14,2) FROM realestate.sale_contract sc
                 JOIN realestate.contract c ON c.contract_id = sc.contract_id
                 WHERE EXTRACT(YEAR FROM c.signed_date) = :target_year) AS sales_commission,
                (SELECT COUNT(*) FROM realestate.lease_contract lc
                 WHERE lc.start_date <= CURRENT_DATE AND lc.end_date >= CURRENT_DATE) AS active_leases_count,
                (SELECT COUNT(*) FROM realestate.payment p
                 WHERE p.paid_date IS NULL AND p.due_date < CURRENT_DATE) AS overdue_payments_count,
                (SELECT COALESCE(SUM(p.amount), 0)::NUMERIC(14,2) FROM realestate.payment p
                 WHERE p.paid_date IS NULL AND p.due_date < CURRENT_DATE) AS overdue_payments_amount,
                (SELECT COUNT(*) FROM realestate.viewing
                 WHERE status = 'SCHEDULED') AS scheduled_viewings_count;
            """
        )
        row = dict(db.execute(sql, {"target_year": target_year}).first()._mapping)
        row["year"] = target_year
        return row

    def get_sales_summary(
        self,
        db: Session,
        from_date: Optional[date] = None,
        to_date: Optional[date] = None,
        group_by: str = "month",
    ) -> List[dict]:
        clauses = ["1=1"]
        params: dict = {}
        if from_date is not None:
            clauses.append("c.signed_date >= :from_date")
            params["from_date"] = from_date
        if to_date is not None:
            clauses.append("c.signed_date <= :to_date")
            params["to_date"] = to_date

        fmt = "YYYY" if group_by == "year" else "YYYY-MM"
        where_sql = " AND ".join(clauses)
        sql = text(
            f"""
            SELECT TO_CHAR(c.signed_date, :fmt) AS period,
                   COUNT(*) AS sales_count,
                   COALESCE(SUM(o.amount), 0)::NUMERIC(14,2) AS total_volume,
                   COALESCE(SUM(sc.commission_amount), 0)::NUMERIC(14,2) AS total_commission
            FROM realestate.sale_contract sc
            JOIN realestate.contract c ON c.contract_id = sc.contract_id
            JOIN realestate.offer o ON o.offer_id = sc.offer_id
            WHERE {where_sql}
            GROUP BY TO_CHAR(c.signed_date, :fmt)
            ORDER BY period ASC;
            """
        )
        params["fmt"] = fmt
        return [dict(r._mapping) for r in db.execute(sql, params).all()]

    def get_district_prices(self, db: Session, min_sales: int = 1) -> List[dict]:
        """Report Q6: Average sold price per m2 by district."""
        sql = text(
            """
            SELECT ci.name AS city_name,
                   d.name AS district_name,
                   COUNT(*) AS sales_count,
                   ROUND(AVG(o.amount / p.area_sqm), 2) AS avg_price_per_sqm
            FROM realestate.sale_contract s
            JOIN realestate.contract c  ON c.contract_id  = s.contract_id
            JOIN realestate.offer o     ON o.offer_id     = s.offer_id
            JOIN realestate.listing l   ON l.listing_id   = c.listing_id
            JOIN realestate.property p  ON p.property_id  = l.property_id
            JOIN realestate.district d  ON d.district_id  = p.district_id
            JOIN realestate.city ci     ON ci.city_id     = d.city_id
            GROUP BY ci.name, d.name
            HAVING COUNT(*) >= :min_sales
            ORDER BY avg_price_per_sqm DESC;
            """
        )
        return [dict(r._mapping) for r in db.execute(sql, {"min_sales": max(1, min_sales)}).all()]

    def get_office_top_agents(
        self, db: Session, year: Optional[int] = None, top_n: int = 3
    ) -> List[dict]:
        """Report Q9: Top N agents per office by sales volume via CTE + RANK()."""
        target_year = year
        if target_year is None:
            latest_year = db.execute(
                text("SELECT EXTRACT(YEAR FROM MAX(signed_date))::INT FROM realestate.contract;")
            ).scalar_one()
            target_year = latest_year or date.today().year

        sql = text(
            """
            WITH agent_sales AS (
                SELECT a.office_id,
                       a.agent_id,
                       a.first_name || ' ' || a.last_name AS agent_name,
                       COUNT(*) AS sales_count,
                       SUM(o.amount)::NUMERIC(14,2) AS sales_volume
                FROM realestate.sale_contract s
                JOIN realestate.contract c ON c.contract_id = s.contract_id
                JOIN realestate.offer o    ON o.offer_id    = s.offer_id
                JOIN realestate.listing l  ON l.listing_id  = c.listing_id
                JOIN realestate.agent a    ON a.agent_id    = l.agent_id
                WHERE EXTRACT(YEAR FROM c.signed_date) = :target_year
                GROUP BY a.office_id, a.agent_id, a.first_name, a.last_name
            ), ranked AS (
                SELECT ofc.office_id,
                       ofc.name AS office_name,
                       s.agent_id,
                       s.agent_name,
                       s.sales_count,
                       s.sales_volume,
                       RANK() OVER (PARTITION BY s.office_id ORDER BY s.sales_volume DESC) AS rank_in_office
                FROM agent_sales s
                JOIN realestate.office ofc ON ofc.office_id = s.office_id
            )
            SELECT office_id, office_name, agent_id, agent_name, sales_count, sales_volume, rank_in_office
            FROM ranked
            WHERE rank_in_office <= :top_n
            ORDER BY office_id ASC, rank_in_office ASC;
            """
        )
        return [
            dict(r._mapping)
            for r in db.execute(
                sql, {"target_year": target_year, "top_n": max(1, min(20, top_n))}
            ).all()
        ]

    def get_overpriced_listings(
        self, db: Session, threshold_pct: Decimal = Decimal("30"), limit: int = 50
    ) -> List[dict]:
        """Report Q8 / Section 14.3: Optimized CTE + JOIN rewrite (never correlated subquery)."""
        multiplier = Decimal("1") + (threshold_pct / Decimal("100"))
        sql = text(
            """
            WITH open_sales AS (
                SELECT l.listing_id,
                       l.property_id,
                       l.asking_price,
                       p.street_address,
                       p.area_sqm,
                       p.district_id,
                       l.asking_price / p.area_sqm AS ppsqm
                FROM realestate.listing l
                JOIN realestate.property p ON p.property_id = l.property_id
                WHERE l.listing_type = 'SALE'
                  AND l.status IN ('ACTIVE', 'UNDER_OFFER')
            ), district_avg AS (
                SELECT district_id, AVG(ppsqm) AS avg_ppsqm
                FROM open_sales
                GROUP BY district_id
            )
            SELECT s.listing_id,
                   s.property_id,
                   s.street_address,
                   d.name AS district_name,
                   ci.name AS city_name,
                   s.area_sqm,
                   s.asking_price,
                   ROUND(s.ppsqm, 2) AS price_per_sqm,
                   ROUND(a.avg_ppsqm, 2) AS district_avg_price_per_sqm,
                   ROUND(((s.ppsqm / a.avg_ppsqm) - 1) * 100, 1) AS premium_pct
            FROM open_sales s
            JOIN district_avg a ON a.district_id = s.district_id
            JOIN realestate.district d ON d.district_id = s.district_id
            JOIN realestate.city ci ON ci.city_id = d.city_id
            WHERE s.ppsqm > :multiplier * a.avg_ppsqm
            ORDER BY price_per_sqm DESC
            LIMIT :limit;
            """
        )
        return [
            dict(r._mapping)
            for r in db.execute(
                sql, {"multiplier": multiplier, "limit": max(1, min(200, limit))}
            ).all()
        ]

    def get_no_viewing_listings(
        self, db: Session, page: int = 1, page_size: int = 20
    ) -> Tuple[List[dict], int]:
        """Report Q4: Active listings that have not had a single viewing yet."""
        page, page_size, offset = clamp_pagination(page, page_size)
        total = int(
            db.execute(
                text(
                    """
                    SELECT COUNT(*)
                    FROM realestate.listing l
                    LEFT JOIN realestate.viewing v ON v.listing_id = l.listing_id
                    WHERE l.status = 'ACTIVE' AND v.viewing_id IS NULL;
                    """
                )
            ).scalar_one()
        )
        sql = text(
            """
            SELECT l.listing_id,
                   l.property_id,
                   l.listing_type,
                   l.asking_price,
                   l.listed_date,
                   (CURRENT_DATE - l.listed_date) AS days_listed,
                   p.street_address,
                   d.name AS district_name,
                   ci.name AS city_name,
                   a.first_name || ' ' || a.last_name AS agent_name
            FROM realestate.listing l
            JOIN realestate.property p ON p.property_id = l.property_id
            JOIN realestate.district d ON d.district_id = p.district_id
            JOIN realestate.city ci ON ci.city_id = d.city_id
            JOIN realestate.agent a ON a.agent_id = l.agent_id
            LEFT JOIN realestate.viewing v ON v.listing_id = l.listing_id
            WHERE l.status = 'ACTIVE'
              AND v.viewing_id IS NULL
            ORDER BY l.listed_date ASC, l.listing_id ASC
            LIMIT :limit OFFSET :offset;
            """
        )
        rows = [
            dict(r._mapping)
            for r in db.execute(sql, {"limit": page_size, "offset": offset}).all()
        ]
        return rows, total


analytics_repo = AnalyticsRepository()
