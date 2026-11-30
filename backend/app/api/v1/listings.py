from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.listing import (
    ActiveListingViewOut,
    ListingAgentUpdate,
    ListingCreate,
    ListingDetailOut,
    ListingOut,
    ListingPriceUpdate,
    ListingPriceUpdateResult,
    ListingWithdrawRequest,
    PriceHistoryOut,
)
from app.services.listing_service import listing_service

router = APIRouter(prefix="/listings", tags=["Listings"])


@router.get("", response_model=PaginatedResponse[ListingOut])
def list_listings(
    listing_type: Optional[str] = Query(default=None, pattern="^(SALE|RENT)$"),
    status_filter: Optional[str] = Query(
        default=None, alias="status", pattern="^(ACTIVE|UNDER_OFFER|CLOSED|WITHDRAWN|OPEN)$"
    ),
    property_type: Optional[str] = Query(default=None, pattern="^(APARTMENT|HOUSE|COMMERCIAL)$"),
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
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = listing_service.list_listings(
        db,
        listing_type=listing_type,
        status=status_filter,
        property_type=property_type,
        city_id=city_id,
        district_id=district_id,
        agent_id=agent_id,
        property_id=property_id,
        min_price=min_price,
        max_price=max_price,
        min_area=min_area,
        max_area=max_area,
        search=search,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.get("/open", response_model=PaginatedResponse[ActiveListingViewOut])
def list_open_listings(
    listing_type: Optional[str] = Query(default=None, pattern="^(SALE|RENT)$"),
    property_type: Optional[str] = Query(default=None, pattern="^(APARTMENT|HOUSE|COMMERCIAL)$"),
    city_id: Optional[int] = None,
    district_id: Optional[int] = None,
    agent_id: Optional[int] = None,
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    min_area: Optional[Decimal] = None,
    max_area: Optional[Decimal] = None,
    search: Optional[str] = None,
    sort_by: str = "listed_date",
    sort_dir: str = "desc",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = listing_service.list_open_listings(
        db,
        listing_type=listing_type,
        property_type=property_type,
        city_id=city_id,
        district_id=district_id,
        agent_id=agent_id,
        min_price=min_price,
        max_price=max_price,
        min_area=min_area,
        max_area=max_area,
        search=search,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.get("/search", response_model=PaginatedResponse[ActiveListingViewOut])
def search_open_properties(
    city: Optional[str] = None,
    listing_type: Optional[str] = Query(default=None, pattern="^(SALE|RENT)$"),
    property_type: Optional[str] = Query(default=None, pattern="^(APARTMENT|HOUSE|COMMERCIAL)$"),
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    min_area: Optional[Decimal] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = listing_service.list_open_listings(
        db,
        city_name=city,
        listing_type=listing_type,
        property_type=property_type,
        min_price=min_price,
        max_price=max_price,
        min_area=min_area,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.get("/{listing_id}", response_model=ListingDetailOut)
def get_listing(listing_id: int, db: Session = Depends(get_db)):
    return listing_service.get_listing_detail(db, listing_id)


@router.post("", response_model=ListingOut, status_code=status.HTTP_201_CREATED)
def create_listing(payload: ListingCreate, db: Session = Depends(get_db)):
    return listing_service.create_listing(db, payload)


@router.patch("/{listing_id}/price", response_model=ListingPriceUpdateResult)
def update_listing_price(
    listing_id: int, payload: ListingPriceUpdate, db: Session = Depends(get_db)
):
    return listing_service.update_price(db, listing_id, payload)


@router.patch("/{listing_id}/withdraw", response_model=ListingOut)
def withdraw_listing(
    listing_id: int,
    payload: Optional[ListingWithdrawRequest] = None,
    db: Session = Depends(get_db),
):
    return listing_service.withdraw_listing(db, listing_id, payload or ListingWithdrawRequest())


@router.patch("/{listing_id}/agent", response_model=ListingOut)
def reassign_listing_agent(
    listing_id: int, payload: ListingAgentUpdate, db: Session = Depends(get_db)
):
    return listing_service.reassign_agent(db, listing_id, payload.agent_id)


@router.get("/{listing_id}/price-history", response_model=List[PriceHistoryOut])
def get_listing_price_history(listing_id: int, db: Session = Depends(get_db)):
    return listing_service.get_price_history(db, listing_id)
