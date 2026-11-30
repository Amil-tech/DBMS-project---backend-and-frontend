from datetime import date
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.repositories.analytics_repo import analytics_repo


class AnalyticsService:
    def get_dashboard(self, db: Session, year: Optional[int] = None) -> dict:
        return analytics_repo.get_dashboard_summary(db, year=year)

    def get_sales_summary(
        self,
        db: Session,
        from_date: Optional[date] = None,
        to_date: Optional[date] = None,
        group_by: str = "month",
    ) -> List[dict]:
        return analytics_repo.get_sales_summary(db, from_date=from_date, to_date=to_date, group_by=group_by)

    def get_district_prices(self, db: Session, min_sales: int = 1) -> List[dict]:
        return analytics_repo.get_district_prices(db, min_sales=min_sales)

    def get_office_top_agents(
        self, db: Session, year: Optional[int] = None, top_n: int = 3
    ) -> List[dict]:
        return analytics_repo.get_office_top_agents(db, year=year, top_n=top_n)

    def get_overpriced_listings(
        self, db: Session, threshold_pct: Decimal = Decimal("30"), limit: int = 50
    ) -> List[dict]:
        return analytics_repo.get_overpriced_listings(db, threshold_pct=threshold_pct, limit=limit)

    def get_no_viewing_listings(
        self, db: Session, page: int = 1, page_size: int = 20
    ) -> Tuple[List[dict], int]:
        return analytics_repo.get_no_viewing_listings(db, page=page, page_size=page_size)


analytics_service = AnalyticsService()
