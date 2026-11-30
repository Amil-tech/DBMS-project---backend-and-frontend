from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.offer import AcceptOfferResult, OfferCreate, OfferOut
from app.services.offer_service import offer_service

router = APIRouter(prefix="/offers", tags=["Offers"])


@router.get("", response_model=PaginatedResponse[OfferOut])
def list_offers(
    listing_id: Optional[int] = None,
    client_id: Optional[int] = None,
    status_filter: Optional[str] = Query(
        default=None, alias="status", pattern="^(PENDING|ACCEPTED|REJECTED|WITHDRAWN)$"
    ),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = offer_service.list_offers(
        db,
        listing_id=listing_id,
        client_id=client_id,
        status=status_filter,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.post("", response_model=OfferOut, status_code=status.HTTP_201_CREATED)
def create_offer(payload: OfferCreate, db: Session = Depends(get_db)):
    return offer_service.create_offer(db, payload)


@router.post("/{offer_id}/accept", response_model=AcceptOfferResult)
def accept_offer(offer_id: int, db: Session = Depends(get_db)):
    return offer_service.accept_offer(db, offer_id)


@router.post("/{offer_id}/reject", response_model=OfferOut)
def reject_offer(offer_id: int, db: Session = Depends(get_db)):
    return offer_service.transition_offer(db, offer_id, "REJECTED")


@router.post("/{offer_id}/withdraw", response_model=OfferOut)
def withdraw_offer(offer_id: int, db: Session = Depends(get_db)):
    return offer_service.transition_offer(db, offer_id, "WITHDRAWN")
