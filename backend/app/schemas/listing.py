from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.common import MoneyAmount, ORMBase
from app.schemas.property import PropertyOut


ListingTypeLiteral = Literal["SALE", "RENT"]
ListingStatusLiteral = Literal["ACTIVE", "UNDER_OFFER", "CLOSED", "WITHDRAWN"]


class ListingCreate(BaseModel):
    property_id: int = Field(gt=0)
    agent_id: int = Field(gt=0)
    listing_type: ListingTypeLiteral
    asking_price: MoneyAmount
    listed_date: Optional[date] = None


class ListingPriceUpdate(BaseModel):
    asking_price: MoneyAmount


class ListingWithdrawRequest(BaseModel):
    closed_date: Optional[date] = None


class ListingAgentUpdate(BaseModel):
    agent_id: int = Field(gt=0)


class PriceHistoryOut(ORMBase):
    history_id: int
    listing_id: int
    old_price: Decimal
    new_price: Decimal
    changed_at: datetime


class ListingOut(ORMBase):
    listing_id: int
    property_id: int
    agent_id: int
    listing_type: str
    asking_price: Decimal
    listed_date: date
    status: str
    closed_date: Optional[date] = None
    street_address: Optional[str] = None
    district_name: Optional[str] = None
    city_name: Optional[str] = None
    property_type: Optional[str] = None
    area_sqm: Optional[Decimal] = None
    agent_name: Optional[str] = None
    office_name: Optional[str] = None
    price_per_sqm: Optional[Decimal] = None
    days_on_market: int = 0


class ActiveListingViewOut(BaseModel):
    listing_id: int
    property_id: int
    listing_type: str
    status: str
    asking_price: Decimal
    listed_date: date
    days_on_market: int
    price_per_sqm: Decimal
    property_type: str
    area_sqm: Decimal
    street_address: str
    district_id: int
    district_name: str
    city_id: int
    city_name: str
    agent_id: int
    agent_name: str
    office_name: str


class ListingPriceUpdateResult(BaseModel):
    listing: ListingOut
    latest_price_change: Optional[PriceHistoryOut] = None


class ListingViewingItem(BaseModel):
    viewing_id: int
    client_id: int
    client_name: str
    client_phone: str
    agent_id: int
    agent_name: str
    scheduled_at: datetime
    status: str
    rating: Optional[int] = None


class ListingOfferItem(BaseModel):
    offer_id: int
    client_id: int
    client_name: str
    client_fin: str
    amount: Decimal
    offer_date: date
    status: str


class ListingContractBrief(BaseModel):
    contract_id: int
    contract_type: str
    signed_date: date
    client_id: int
    client_name: str


class ListingDetailOut(ListingOut):
    property_detail: Optional[PropertyOut] = None
    price_history: List[PriceHistoryOut] = Field(default_factory=list)
    viewings: List[ListingViewingItem] = Field(default_factory=list)
    offers: List[ListingOfferItem] = Field(default_factory=list)
    contract: Optional[ListingContractBrief] = None
