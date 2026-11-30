from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session, joinedload

from app.models import (
    Agent,
    Amenity,
    Apartment,
    City,
    Client,
    CommercialProperty,
    District,
    House,
    Listing,
    Property,
    PropertyAmenity,
)
from app.repositories import clamp_pagination


class PropertyRepository:
    def _serialize_property(
        self,
        prop: Property,
        open_listing_id: Optional[int] = None,
    ) -> dict:
        district = prop.district
        city = district.city if district else None
        owner = prop.owner
        return {
            "property_id": prop.property_id,
            "owner_id": prop.owner_id,
            "owner_name": f"{owner.first_name} {owner.last_name}" if owner else None,
            "owner_fin": owner.fin_code if owner else None,
            "district_id": prop.district_id,
            "district_name": district.name if district else None,
            "city_id": city.city_id if city else None,
            "city_name": city.name if city else None,
            "street_address": prop.street_address,
            "area_sqm": prop.area_sqm,
            "year_built": prop.year_built,
            "property_type": prop.property_type,
            "apartment": (
                {
                    "floor_no": prop.apartment.floor_no,
                    "total_floors": prop.apartment.total_floors,
                    "room_count": prop.apartment.room_count,
                }
                if prop.apartment
                else None
            ),
            "house": (
                {
                    "land_area_sqm": prop.house.land_area_sqm,
                    "floor_count": prop.house.floor_count,
                    "room_count": prop.house.room_count,
                }
                if prop.house
                else None
            ),
            "commercial_property": (
                {
                    "usage_type": prop.commercial_property.usage_type,
                    "parking_spaces": prop.commercial_property.parking_spaces,
                }
                if prop.commercial_property
                else None
            ),
            "amenities": [{"amenity_id": a.amenity_id, "name": a.name} for a in sorted(prop.amenities, key=lambda x: x.name)],
            "has_open_listing": open_listing_id is not None,
            "open_listing_id": open_listing_id,
        }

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
        page, page_size, offset = clamp_pagination(page, page_size)

        base = (
            select(Property.property_id)
            .join(District, District.district_id == Property.district_id)
            .join(Client, Client.client_id == Property.owner_id)
        )
        if city_id is not None:
            base = base.where(District.city_id == city_id)
        if district_id is not None:
            base = base.where(Property.district_id == district_id)
        if property_type:
            base = base.where(Property.property_type == property_type)
        if owner_id is not None:
            base = base.where(Property.owner_id == owner_id)
        if min_area is not None:
            base = base.where(Property.area_sqm >= min_area)
        if max_area is not None:
            base = base.where(Property.area_sqm <= max_area)
        if search:
            like = f"%{search.strip()}%"
            base = base.where(
                (Property.street_address.ilike(like))
                | (Client.first_name.ilike(like))
                | (Client.last_name.ilike(like))
                | (Client.fin_code.ilike(like))
            )
        if amenity_ids:
            for aid in amenity_ids:
                subq = select(PropertyAmenity.property_id).where(
                    PropertyAmenity.property_id == Property.property_id,
                    PropertyAmenity.amenity_id == aid,
                )
                base = base.where(subq.exists())

        total = int(db.execute(select(func.count()).select_from(base.subquery())).scalar_one())

        id_stmt = base.order_by(Property.property_id.desc()).offset(offset).limit(page_size)
        prop_ids = list(db.execute(id_stmt).scalars().all())
        if not prop_ids:
            return [], total

        props = (
            db.execute(
                select(Property)
                .options(
                    joinedload(Property.owner),
                    joinedload(Property.district).joinedload(District.city),
                    joinedload(Property.apartment),
                    joinedload(Property.house),
                    joinedload(Property.commercial_property),
                    joinedload(Property.amenities),
                )
                .where(Property.property_id.in_(prop_ids))
            )
            .unique()
            .scalars()
            .all()
        )
        prop_map = {p.property_id: p for p in props}

        open_rows = db.execute(
            select(Listing.property_id, Listing.listing_id).where(
                Listing.property_id.in_(prop_ids),
                Listing.status.in_(["ACTIVE", "UNDER_OFFER"]),
            )
        ).all()
        open_map = {r.property_id: r.listing_id for r in open_rows}

        items = [self._serialize_property(prop_map[pid], open_map.get(pid)) for pid in prop_ids if pid in prop_map]
        return items, total

    def get_property(self, db: Session, property_id: int) -> Optional[Property]:
        return (
            db.execute(
                select(Property)
                .options(
                    joinedload(Property.owner),
                    joinedload(Property.district).joinedload(District.city),
                    joinedload(Property.apartment),
                    joinedload(Property.house),
                    joinedload(Property.commercial_property),
                    joinedload(Property.amenities),
                )
                .where(Property.property_id == property_id)
            )
            .unique()
            .scalar_one_or_none()
        )

    def get_property_detail(self, db: Session, property_id: int) -> Optional[dict]:
        prop = self.get_property(db, property_id)
        if not prop:
            return None

        listings_stmt = (
            select(
                Listing.listing_id,
                Listing.listing_type,
                Listing.asking_price,
                Listing.listed_date,
                Listing.status,
                Listing.closed_date,
                Agent.agent_id,
                (Agent.first_name + " " + Agent.last_name).label("agent_name"),
            )
            .join(Agent, Agent.agent_id == Listing.agent_id)
            .where(Listing.property_id == property_id)
            .order_by(Listing.listed_date.desc(), Listing.listing_id.desc())
        )
        listings = [dict(r._mapping) for r in db.execute(listings_stmt).all()]
        open_listing_id = next(
            (l["listing_id"] for l in listings if l["status"] in ("ACTIVE", "UNDER_OFFER")),
            None,
        )
        data = self._serialize_property(prop, open_listing_id)
        data["listings"] = listings
        return data

    def replace_amenities(self, db: Session, property_id: int, amenity_ids: List[int]) -> None:
        db.execute(delete(PropertyAmenity).where(PropertyAmenity.property_id == property_id))
        unique_ids = sorted(set(amenity_ids))
        for aid in unique_ids:
            db.add(PropertyAmenity(property_id=property_id, amenity_id=aid))
        db.flush()


property_repo = PropertyRepository()
