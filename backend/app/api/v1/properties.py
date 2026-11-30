from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.property import (
    PropertyAmenitiesPut,
    PropertyCreate,
    PropertyDetailOut,
    PropertyOut,
    PropertyUpdate,
)
from app.schemas.reference import AmenityOut
from app.services.property_service import property_service

router = APIRouter(prefix="/properties", tags=["Properties"])


@router.get("", response_model=PaginatedResponse[PropertyOut])
def list_properties(
    city_id: Optional[int] = None,
    district_id: Optional[int] = None,
    property_type: Optional[str] = Query(default=None, pattern="^(APARTMENT|HOUSE|COMMERCIAL)$"),
    owner_id: Optional[int] = None,
    amenity_ids: Optional[List[int]] = Query(default=None),
    min_area: Optional[Decimal] = None,
    max_area: Optional[Decimal] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = property_service.list_properties(
        db,
        city_id=city_id,
        district_id=district_id,
        property_type=property_type,
        owner_id=owner_id,
        amenity_ids=amenity_ids,
        min_area=min_area,
        max_area=max_area,
        search=search,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.get("/{property_id}", response_model=PropertyDetailOut)
def get_property(property_id: int, db: Session = Depends(get_db)):
    return property_service.get_property_detail(db, property_id)


@router.post("", response_model=PropertyDetailOut, status_code=status.HTTP_201_CREATED)
def create_property(payload: PropertyCreate, db: Session = Depends(get_db)):
    return property_service.create_property(db, payload)


@router.patch("/{property_id}", response_model=PropertyDetailOut)
def update_property(property_id: int, payload: PropertyUpdate, db: Session = Depends(get_db)):
    return property_service.update_property(db, property_id, payload)


@router.put("/{property_id}/amenities", response_model=List[AmenityOut])
def put_property_amenities(
    property_id: int, payload: PropertyAmenitiesPut, db: Session = Depends(get_db)
):
    return property_service.put_amenities(db, property_id, payload.amenity_ids)


@router.delete("/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_property(property_id: int, db: Session = Depends(get_db)):
    property_service.delete_property(db, property_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
