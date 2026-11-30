from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.viewing import ViewingCreate, ViewingOut, ViewingUpdate
from app.services.viewing_service import viewing_service

router = APIRouter(prefix="/viewings", tags=["Viewings"])


@router.get("", response_model=PaginatedResponse[ViewingOut])
def list_viewings(
    listing_id: Optional[int] = None,
    client_id: Optional[int] = None,
    agent_id: Optional[int] = None,
    status_filter: Optional[str] = Query(default=None, alias="status", pattern="^(SCHEDULED|DONE|CANCELLED)$"),
    from_date: Optional[datetime] = None,
    to_date: Optional[datetime] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = viewing_service.list_viewings(
        db,
        listing_id=listing_id,
        client_id=client_id,
        agent_id=agent_id,
        status=status_filter,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.post("", response_model=ViewingOut, status_code=status.HTTP_201_CREATED)
def create_viewing(payload: ViewingCreate, db: Session = Depends(get_db)):
    return viewing_service.create_viewing(db, payload)


@router.patch("/{viewing_id}", response_model=ViewingOut)
def update_viewing(viewing_id: int, payload: ViewingUpdate, db: Session = Depends(get_db)):
    return viewing_service.update_viewing(db, viewing_id, payload)
