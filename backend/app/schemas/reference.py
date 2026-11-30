from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.common import ORMBase, PhoneDomain


class CityCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)


class CityUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=50)


class CityOut(ORMBase):
    city_id: int
    name: str
    district_count: int = 0


class DistrictCreate(BaseModel):
    city_id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=50)


class DistrictUpdate(BaseModel):
    city_id: Optional[int] = Field(default=None, gt=0)
    name: Optional[str] = Field(default=None, min_length=1, max_length=50)


class DistrictOut(ORMBase):
    district_id: int
    city_id: int
    name: str
    city_name: Optional[str] = None


class AmenityCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)


class AmenityUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=50)


class AmenityOut(ORMBase):
    amenity_id: int
    name: str


class OfficeCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    street_address: str = Field(min_length=1, max_length=150)
    district_id: int = Field(gt=0)
    phone: PhoneDomain


class OfficeUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    street_address: Optional[str] = Field(default=None, min_length=1, max_length=150)
    district_id: Optional[int] = Field(default=None, gt=0)
    phone: Optional[PhoneDomain] = None


class OfficeOut(ORMBase):
    office_id: int
    name: str
    street_address: str
    district_id: int
    phone: str
    district_name: Optional[str] = None
    city_name: Optional[str] = None
    active_agent_count: int = 0
