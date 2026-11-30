from datetime import date
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.analytics import (
    DashboardSummaryOut,
    DistrictPriceStatsOut,
    NoViewingListingOut,
    OfficeTopAgentOut,
    OverpricedListingOut,
    SalesVolumeOut,
)
from app.schemas.common import PaginatedResponse
from app.services.analytics_service import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics & Reports"])


@router.get("/dashboard", response_model=DashboardSummaryOut)
def get_dashboard(year: Optional[int] = None, db: Session = Depends(get_db)):
    return analytics_service.get_dashboard(db, year=year)


@router.get("/sales-summary", response_model=List[SalesVolumeOut])
def get_sales_summary(
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    group_by: str = Query("month", pattern="^(month|year)$"),
    db: Session = Depends(get_db),
):
    return analytics_service.get_sales_summary(db, from_date=from_date, to_date=to_date, group_by=group_by)


@router.get("/district-prices", response_model=List[DistrictPriceStatsOut])
def get_district_prices(min_sales: int = Query(1, ge=1), db: Session = Depends(get_db)):
    return analytics_service.get_district_prices(db, min_sales=min_sales)


@router.get("/office-top-agents", response_model=List[OfficeTopAgentOut])
def get_office_top_agents(
    year: Optional[int] = None,
    top_n: int = Query(3, ge=1, le=20),
    db: Session = Depends(get_db),
):
    return analytics_service.get_office_top_agents(db, year=year, top_n=top_n)


@router.get("/overpriced-listings", response_model=List[OverpricedListingOut])
def get_overpriced_listings(
    threshold_pct: Decimal = Query(Decimal("30"), ge=Decimal("1"), le=Decimal("500")),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    return analytics_service.get_overpriced_listings(db, threshold_pct=threshold_pct, limit=limit)


@router.get("/no-viewing-listings", response_model=PaginatedResponse[NoViewingListingOut])
def get_no_viewing_listings(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = analytics_service.get_no_viewing_listings(db, page=page, page_size=page_size)
    return PaginatedResponse.create(rows, total, page, page_size)
