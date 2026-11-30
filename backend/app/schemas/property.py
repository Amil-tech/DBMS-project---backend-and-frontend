from datetime import date
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, Field, model_validator

from app.schemas.common import ORMBase
from app.schemas.reference import AmenityOut


PropertyTypeLiteral = Literal["APARTMENT", "HOUSE", "COMMERCIAL"]
CommercialUsageLiteral = Literal["OFFICE", "RETAIL", "WAREHOUSE"]


class ApartmentInput(ORMBase):
    floor_no: int = Field(ge=-2, le=200)
    total_floors: int = Field(ge=1, le=200)
    room_count: int = Field(ge=1, le=100)

    @model_validator(mode="after")
    def validate_floors(self) -> "ApartmentInput":
        if self.floor_no > self.total_floors:
            raise ValueError("floor_no cannot exceed total_floors")
        return self


class HouseInput(ORMBase):
    land_area_sqm: Decimal = Field(gt=Decimal("0"), max_digits=10, decimal_places=2)
    floor_count: int = Field(ge=1, le=50)
    room_count: int = Field(ge=1, le=100)


class CommercialInput(ORMBase):
    usage_type: CommercialUsageLiteral
    parking_spaces: int = Field(default=0, ge=0, le=5000)


class PropertyCreate(BaseModel):
    owner_id: int = Field(gt=0)
    district_id: int = Field(gt=0)
    street_address: str = Field(min_length=1, max_length=150)
    area_sqm: Decimal = Field(gt=Decimal("0"), max_digits=8, decimal_places=2)
    year_built: Optional[int] = Field(default=None, ge=1850, le=2030)
    property_type: PropertyTypeLiteral
    apartment: Optional[ApartmentInput] = None
    house: Optional[HouseInput] = None
    commercial_property: Optional[CommercialInput] = None
    amenity_ids: List[int] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_subtype(self) -> "PropertyCreate":
        provided = {
            "APARTMENT": self.apartment is not None,
            "HOUSE": self.house is not None,
            "COMMERCIAL": self.commercial_property is not None,
        }
        if not provided[self.property_type]:
            raise ValueError(f"Subtype payload for {self.property_type} is required")
        others = [k for k, v in provided.items() if k != self.property_type and v]
        if others:
            raise ValueError(f"Unexpected subtype payload for {others[0]} when property_type is {self.property_type}")
        return self


class PropertyUpdate(BaseModel):
    owner_id: Optional[int] = Field(default=None, gt=0)
    district_id: Optional[int] = Field(default=None, gt=0)
    street_address: Optional[str] = Field(default=None, min_length=1, max_length=150)
    area_sqm: Optional[Decimal] = Field(default=None, gt=Decimal("0"), max_digits=8, decimal_places=2)
    year_built: Optional[int] = Field(default=None, ge=1850, le=2030)
    clear_year_built: bool = False
    property_type: Optional[PropertyTypeLiteral] = None
    apartment: Optional[ApartmentInput] = None
    house: Optional[HouseInput] = None
    commercial_property: Optional[CommercialInput] = None
    amenity_ids: Optional[List[int]] = None


class PropertyAmenitiesPut(BaseModel):
    amenity_ids: List[int]


class PropertyOut(ORMBase):
    property_id: int
    owner_id: int
    owner_name: Optional[str] = None
    owner_fin: Optional[str] = None
    district_id: int
    district_name: Optional[str] = None
    city_id: Optional[int] = None
    city_name: Optional[str] = None
    street_address: str
    area_sqm: Decimal
    year_built: Optional[int] = None
    property_type: str
    apartment: Optional[ApartmentInput] = None
    house: Optional[HouseInput] = None
    commercial_property: Optional[CommercialInput] = None
    amenities: List[AmenityOut] = Field(default_factory=list)
    has_open_listing: bool = False
    open_listing_id: Optional[int] = None


class PropertyListingHistoryItem(BaseModel):
    listing_id: int
    listing_type: str
    asking_price: Decimal
    listed_date: date
    status: str
    closed_date: Optional[date] = None
    agent_id: int
    agent_name: str


class PropertyDetailOut(PropertyOut):
    listings: List[PropertyListingHistoryItem] = Field(default_factory=list)
