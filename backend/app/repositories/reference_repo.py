from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Agent, Amenity, City, District, Office


class ReferenceRepository:
    def list_cities(self, db: Session) -> List[dict]:
        stmt = (
            select(
                City.city_id,
                City.name,
                func.count(District.district_id).label("district_count"),
            )
            .outerjoin(District, District.city_id == City.city_id)
            .group_by(City.city_id, City.name)
            .order_by(City.city_id)
        )
        return [dict(row._mapping) for row in db.execute(stmt).all()]

    def get_city(self, db: Session, city_id: int) -> Optional[City]:
        return db.get(City, city_id)

    def create_city(self, db: Session, name: str) -> City:
        city = City(name=name.strip())
        db.add(city)
        db.flush()
        db.refresh(city)
        return city

    def delete_city(self, db: Session, city: City) -> None:
        db.delete(city)
        db.flush()

    def list_districts(self, db: Session, city_id: Optional[int] = None) -> List[dict]:
        stmt = (
            select(
                District.district_id,
                District.city_id,
                District.name,
                City.name.label("city_name"),
            )
            .join(City, City.city_id == District.city_id)
            .order_by(City.name, District.name)
        )
        if city_id is not None:
            stmt = stmt.where(District.city_id == city_id)
        return [dict(row._mapping) for row in db.execute(stmt).all()]

    def get_district(self, db: Session, district_id: int) -> Optional[District]:
        return db.get(District, district_id)

    def create_district(self, db: Session, city_id: int, name: str) -> District:
        district = District(city_id=city_id, name=name.strip())
        db.add(district)
        db.flush()
        db.refresh(district)
        return district

    def delete_district(self, db: Session, district: District) -> None:
        db.delete(district)
        db.flush()

    def list_amenities(self, db: Session) -> List[Amenity]:
        return list(db.execute(select(Amenity).order_by(Amenity.amenity_id)).scalars().all())

    def get_amenity(self, db: Session, amenity_id: int) -> Optional[Amenity]:
        return db.get(Amenity, amenity_id)

    def create_amenity(self, db: Session, name: str) -> Amenity:
        amenity = Amenity(name=name.strip())
        db.add(amenity)
        db.flush()
        db.refresh(amenity)
        return amenity

    def delete_amenity(self, db: Session, amenity: Amenity) -> None:
        db.delete(amenity)
        db.flush()

    def list_offices(
        self, db: Session, district_id: Optional[int] = None, city_id: Optional[int] = None
    ) -> List[dict]:
        active_cnt = (
            select(func.count(Agent.agent_id))
            .where(Agent.office_id == Office.office_id, Agent.is_active.is_(True))
            .correlate(Office)
            .scalar_subquery()
        )
        stmt = (
            select(
                Office.office_id,
                Office.name,
                Office.street_address,
                Office.district_id,
                Office.phone,
                District.name.label("district_name"),
                City.name.label("city_name"),
                active_cnt.label("active_agent_count"),
            )
            .join(District, District.district_id == Office.district_id)
            .join(City, City.city_id == District.city_id)
            .order_by(Office.office_id)
        )
        if district_id is not None:
            stmt = stmt.where(Office.district_id == district_id)
        if city_id is not None:
            stmt = stmt.where(District.city_id == city_id)
        return [dict(row._mapping) for row in db.execute(stmt).all()]

    def get_office(self, db: Session, office_id: int) -> Optional[Office]:
        return db.get(Office, office_id)

    def create_office(
        self, db: Session, name: str, street_address: str, district_id: int, phone: str
    ) -> Office:
        office = Office(
            name=name.strip(),
            street_address=street_address.strip(),
            district_id=district_id,
            phone=phone.strip(),
        )
        db.add(office)
        db.flush()
        db.refresh(office)
        return office

    def delete_office(self, db: Session, office: Office) -> None:
        db.delete(office)
        db.flush()


reference_repo = ReferenceRepository()
