from typing import List, Optional

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.repositories.reference_repo import reference_repo
from app.schemas.reference import (
    AmenityCreate,
    AmenityUpdate,
    CityCreate,
    CityUpdate,
    DistrictCreate,
    DistrictUpdate,
    OfficeCreate,
    OfficeUpdate,
)


class ReferenceService:
    # Cities
    def list_cities(self, db: Session) -> List[dict]:
        return reference_repo.list_cities(db)

    def create_city(self, db: Session, payload: CityCreate) -> dict:
        city = reference_repo.create_city(db, payload.name)
        db.commit()
        return {"city_id": city.city_id, "name": city.name, "district_count": 0}

    def update_city(self, db: Session, city_id: int, payload: CityUpdate) -> dict:
        city = reference_repo.get_city(db, city_id)
        if not city:
            raise AppError(f"City {city_id} not found.", status_code=404, code="NOT_FOUND")
        city.name = payload.name.strip()
        db.commit()
        cities = reference_repo.list_cities(db)
        return next(c for c in cities if c["city_id"] == city_id)

    def delete_city(self, db: Session, city_id: int) -> None:
        city = reference_repo.get_city(db, city_id)
        if not city:
            raise AppError(f"City {city_id} not found.", status_code=404, code="NOT_FOUND")
        reference_repo.delete_city(db, city)
        db.commit()

    # Districts
    def list_districts(self, db: Session, city_id: Optional[int] = None) -> List[dict]:
        return reference_repo.list_districts(db, city_id=city_id)

    def create_district(self, db: Session, payload: DistrictCreate) -> dict:
        if not reference_repo.get_city(db, payload.city_id):
            raise AppError(f"City {payload.city_id} not found.", status_code=404, code="NOT_FOUND")
        district = reference_repo.create_district(db, payload.city_id, payload.name)
        db.commit()
        all_d = reference_repo.list_districts(db, city_id=district.city_id)
        return next(d for d in all_d if d["district_id"] == district.district_id)

    def update_district(self, db: Session, district_id: int, payload: DistrictUpdate) -> dict:
        district = reference_repo.get_district(db, district_id)
        if not district:
            raise AppError(f"District {district_id} not found.", status_code=404, code="NOT_FOUND")
        if payload.city_id is not None:
            if not reference_repo.get_city(db, payload.city_id):
                raise AppError(f"City {payload.city_id} not found.", status_code=404, code="NOT_FOUND")
            district.city_id = payload.city_id
        if payload.name is not None:
            district.name = payload.name.strip()
        db.commit()
        all_d = reference_repo.list_districts(db)
        return next(d for d in all_d if d["district_id"] == district_id)

    def delete_district(self, db: Session, district_id: int) -> None:
        district = reference_repo.get_district(db, district_id)
        if not district:
            raise AppError(f"District {district_id} not found.", status_code=404, code="NOT_FOUND")
        reference_repo.delete_district(db, district)
        db.commit()

    # Amenities
    def list_amenities(self, db: Session):
        return reference_repo.list_amenities(db)

    def create_amenity(self, db: Session, payload: AmenityCreate):
        amenity = reference_repo.create_amenity(db, payload.name)
        db.commit()
        return amenity

    def update_amenity(self, db: Session, amenity_id: int, payload: AmenityUpdate):
        amenity = reference_repo.get_amenity(db, amenity_id)
        if not amenity:
            raise AppError(f"Amenity {amenity_id} not found.", status_code=404, code="NOT_FOUND")
        amenity.name = payload.name.strip()
        db.commit()
        db.refresh(amenity)
        return amenity

    def delete_amenity(self, db: Session, amenity_id: int) -> None:
        amenity = reference_repo.get_amenity(db, amenity_id)
        if not amenity:
            raise AppError(f"Amenity {amenity_id} not found.", status_code=404, code="NOT_FOUND")
        reference_repo.delete_amenity(db, amenity)
        db.commit()

    # Offices
    def list_offices(self, db: Session, district_id: Optional[int] = None, city_id: Optional[int] = None) -> List[dict]:
        return reference_repo.list_offices(db, district_id=district_id, city_id=city_id)

    def create_office(self, db: Session, payload: OfficeCreate) -> dict:
        if not reference_repo.get_district(db, payload.district_id):
            raise AppError(f"District {payload.district_id} not found.", status_code=404, code="NOT_FOUND")
        office = reference_repo.create_office(
            db, payload.name, payload.street_address, payload.district_id, payload.phone
        )
        db.commit()
        return next(o for o in reference_repo.list_offices(db) if o["office_id"] == office.office_id)

    def update_office(self, db: Session, office_id: int, payload: OfficeUpdate) -> dict:
        office = reference_repo.get_office(db, office_id)
        if not office:
            raise AppError(f"Office {office_id} not found.", status_code=404, code="NOT_FOUND")
        if payload.district_id is not None:
            if not reference_repo.get_district(db, payload.district_id):
                raise AppError(f"District {payload.district_id} not found.", status_code=404, code="NOT_FOUND")
            office.district_id = payload.district_id
        if payload.name is not None:
            office.name = payload.name.strip()
        if payload.street_address is not None:
            office.street_address = payload.street_address.strip()
        if payload.phone is not None:
            office.phone = payload.phone.strip()
        db.commit()
        return next(o for o in reference_repo.list_offices(db) if o["office_id"] == office_id)

    def delete_office(self, db: Session, office_id: int) -> None:
        office = reference_repo.get_office(db, office_id)
        if not office:
            raise AppError(f"Office {office_id} not found.", status_code=404, code="NOT_FOUND")
        reference_repo.delete_office(db, office)
        db.commit()


reference_service = ReferenceService()
