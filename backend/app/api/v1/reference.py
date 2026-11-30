from typing import List, Optional

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.reference import (
    AmenityCreate,
    AmenityOut,
    AmenityUpdate,
    CityCreate,
    CityOut,
    CityUpdate,
    DistrictCreate,
    DistrictOut,
    DistrictUpdate,
    OfficeCreate,
    OfficeOut,
    OfficeUpdate,
)
from app.services.reference_service import reference_service

router = APIRouter(tags=["Reference Data"])


@router.get("/cities", response_model=List[CityOut])
def list_cities(db: Session = Depends(get_db)):
    return reference_service.list_cities(db)


@router.post("/cities", response_model=CityOut, status_code=status.HTTP_201_CREATED)
def create_city(payload: CityCreate, db: Session = Depends(get_db)):
    return reference_service.create_city(db, payload)


@router.patch("/cities/{city_id}", response_model=CityOut)
def update_city(city_id: int, payload: CityUpdate, db: Session = Depends(get_db)):
    return reference_service.update_city(db, city_id, payload)


@router.delete("/cities/{city_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_city(city_id: int, db: Session = Depends(get_db)):
    reference_service.delete_city(db, city_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/districts", response_model=List[DistrictOut])
def list_districts(city_id: Optional[int] = None, db: Session = Depends(get_db)):
    return reference_service.list_districts(db, city_id=city_id)


@router.post("/districts", response_model=DistrictOut, status_code=status.HTTP_201_CREATED)
def create_district(payload: DistrictCreate, db: Session = Depends(get_db)):
    return reference_service.create_district(db, payload)


@router.patch("/districts/{district_id}", response_model=DistrictOut)
def update_district(district_id: int, payload: DistrictUpdate, db: Session = Depends(get_db)):
    return reference_service.update_district(db, district_id, payload)


@router.delete("/districts/{district_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_district(district_id: int, db: Session = Depends(get_db)):
    reference_service.delete_district(db, district_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/amenities", response_model=List[AmenityOut])
def list_amenities(db: Session = Depends(get_db)):
    return reference_service.list_amenities(db)


@router.post("/amenities", response_model=AmenityOut, status_code=status.HTTP_201_CREATED)
def create_amenity(payload: AmenityCreate, db: Session = Depends(get_db)):
    return reference_service.create_amenity(db, payload)


@router.patch("/amenities/{amenity_id}", response_model=AmenityOut)
def update_amenity(amenity_id: int, payload: AmenityUpdate, db: Session = Depends(get_db)):
    return reference_service.update_amenity(db, amenity_id, payload)


@router.delete("/amenities/{amenity_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_amenity(amenity_id: int, db: Session = Depends(get_db)):
    reference_service.delete_amenity(db, amenity_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/offices", response_model=List[OfficeOut])
def list_offices(
    district_id: Optional[int] = None,
    city_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    return reference_service.list_offices(db, district_id=district_id, city_id=city_id)


@router.post("/offices", response_model=OfficeOut, status_code=status.HTTP_201_CREATED)
def create_office(payload: OfficeCreate, db: Session = Depends(get_db)):
    return reference_service.create_office(db, payload)


@router.patch("/offices/{office_id}", response_model=OfficeOut)
def update_office(office_id: int, payload: OfficeUpdate, db: Session = Depends(get_db)):
    return reference_service.update_office(db, office_id, payload)


@router.delete("/offices/{office_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_office(office_id: int, db: Session = Depends(get_db)):
    reference_service.delete_office(db, office_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
