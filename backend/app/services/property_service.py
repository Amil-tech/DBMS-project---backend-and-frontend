from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Apartment, CommercialProperty, House, Property, PropertyAmenity
from app.repositories.client_repo import client_repo
from app.repositories.property_repo import property_repo
from app.repositories.reference_repo import reference_repo
from app.schemas.property import PropertyCreate, PropertyUpdate


class PropertyService:
    def list_properties(
        self,
        db: Session,
        city_id: Optional[int] = None,
        district_id: Optional[int] = None,
        property_type: Optional[str] = None,
        owner_id: Optional[int] = None,
        amenity_ids: Optional[List[int]] = None,
        min_area: Optional[Decimal] = None,
        max_area: Optional[Decimal] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        return property_repo.list_properties(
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

    def get_property_detail(self, db: Session, property_id: int) -> dict:
        detail = property_repo.get_property_detail(db, property_id)
        if not detail:
            raise AppError(f"Property {property_id} not found.", status_code=404, code="NOT_FOUND")
        return detail

    def create_property(self, db: Session, payload: PropertyCreate) -> dict:
        if not client_repo.get_client(db, payload.owner_id):
            raise AppError(f"Owner client {payload.owner_id} not found.", status_code=404, code="NOT_FOUND")
        if not reference_repo.get_district(db, payload.district_id):
            raise AppError(f"District {payload.district_id} not found.", status_code=404, code="NOT_FOUND")

        prop = Property(
            owner_id=payload.owner_id,
            district_id=payload.district_id,
            street_address=payload.street_address.strip(),
            area_sqm=payload.area_sqm,
            year_built=payload.year_built,
            property_type=payload.property_type,
        )
        db.add(prop)
        db.flush()

        if payload.property_type == "APARTMENT" and payload.apartment:
            db.add(
                Apartment(
                    property_id=prop.property_id,
                    floor_no=payload.apartment.floor_no,
                    total_floors=payload.apartment.total_floors,
                    room_count=payload.apartment.room_count,
                )
            )
        elif payload.property_type == "HOUSE" and payload.house:
            db.add(
                House(
                    property_id=prop.property_id,
                    land_area_sqm=payload.house.land_area_sqm,
                    floor_count=payload.house.floor_count,
                    room_count=payload.house.room_count,
                )
            )
        elif payload.property_type == "COMMERCIAL" and payload.commercial_property:
            db.add(
                CommercialProperty(
                    property_id=prop.property_id,
                    usage_type=payload.commercial_property.usage_type,
                    parking_spaces=payload.commercial_property.parking_spaces,
                )
            )

        for aid in sorted(set(payload.amenity_ids)):
            db.add(PropertyAmenity(property_id=prop.property_id, amenity_id=aid))

        db.commit()
        return property_repo.get_property_detail(db, prop.property_id)

    def update_property(self, db: Session, property_id: int, payload: PropertyUpdate) -> dict:
        prop = property_repo.get_property(db, property_id)
        if not prop:
            raise AppError(f"Property {property_id} not found.", status_code=404, code="NOT_FOUND")

        if payload.property_type is not None and payload.property_type != prop.property_type:
            raise AppError(
                f"Property type is locked as {prop.property_type} and cannot be changed.",
                status_code=400,
                constraint="trg_property_type_locked",
            )

        if payload.owner_id is not None:
            if not client_repo.get_client(db, payload.owner_id):
                raise AppError(f"Owner client {payload.owner_id} not found.", status_code=404, code="NOT_FOUND")
            prop.owner_id = payload.owner_id
        if payload.district_id is not None:
            if not reference_repo.get_district(db, payload.district_id):
                raise AppError(f"District {payload.district_id} not found.", status_code=404, code="NOT_FOUND")
            prop.district_id = payload.district_id
        if payload.street_address is not None:
            prop.street_address = payload.street_address.strip()
        if payload.area_sqm is not None:
            prop.area_sqm = payload.area_sqm
        if payload.clear_year_built:
            prop.year_built = None
        elif payload.year_built is not None:
            prop.year_built = payload.year_built

        if prop.property_type == "APARTMENT" and payload.apartment is not None and prop.apartment:
            prop.apartment.floor_no = payload.apartment.floor_no
            prop.apartment.total_floors = payload.apartment.total_floors
            prop.apartment.room_count = payload.apartment.room_count
        elif prop.property_type == "HOUSE" and payload.house is not None and prop.house:
            prop.house.land_area_sqm = payload.house.land_area_sqm
            prop.house.floor_count = payload.house.floor_count
            prop.house.room_count = payload.house.room_count
        elif prop.property_type == "COMMERCIAL" and payload.commercial_property is not None and prop.commercial_property:
            prop.commercial_property.usage_type = payload.commercial_property.usage_type
            prop.commercial_property.parking_spaces = payload.commercial_property.parking_spaces

        if payload.amenity_ids is not None:
            property_repo.replace_amenities(db, property_id, payload.amenity_ids)

        db.commit()
        return property_repo.get_property_detail(db, property_id)

    def put_amenities(self, db: Session, property_id: int, amenity_ids: List[int]) -> List[dict]:
        prop = property_repo.get_property(db, property_id)
        if not prop:
            raise AppError(f"Property {property_id} not found.", status_code=404, code="NOT_FOUND")
        property_repo.replace_amenities(db, property_id, amenity_ids)
        db.commit()
        detail = property_repo.get_property_detail(db, property_id)
        return detail["amenities"]

    def delete_property(self, db: Session, property_id: int) -> None:
        prop = property_repo.get_property(db, property_id)
        if not prop:
            raise AppError(f"Property {property_id} not found.", status_code=404, code="NOT_FOUND")
        db.delete(prop)
        db.flush()
        db.commit()


property_service = PropertyService()
