from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.common import EmailDomain, FinCode, ORMBase, PhoneDomain


class ClientCreate(BaseModel):
    fin_code: FinCode
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str = Field(min_length=1, max_length=50)
    email: Optional[EmailDomain] = None
    phone: PhoneDomain


class ClientUpdate(BaseModel):
    fin_code: Optional[FinCode] = None
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    email: Optional[EmailDomain] = None
    clear_email: bool = False
    phone: Optional[PhoneDomain] = None


class ClientOut(ORMBase):
    client_id: int
    fin_code: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone: str
    registered_at: datetime
    owned_properties_count: int = 0
    offers_count: int = 0
    contracts_count: int = 0


class ClientPropertyBrief(BaseModel):
    property_id: int
    street_address: str
    district_name: str
    city_name: str
    area_sqm: Decimal
    property_type: str


class ClientViewingBrief(BaseModel):
    viewing_id: int
    listing_id: int
    street_address: str
    agent_name: str
    scheduled_at: datetime
    status: str
    rating: Optional[int] = None


class ClientOfferBrief(BaseModel):
    offer_id: int
    listing_id: int
    street_address: str
    amount: Decimal
    offer_date: date
    status: str


class ClientContractBrief(BaseModel):
    contract_id: int
    listing_id: int
    street_address: str
    contract_type: str
    signed_date: date


class ClientDetailOut(ClientOut):
    owned_properties: List[ClientPropertyBrief] = Field(default_factory=list)
    viewings: List[ClientViewingBrief] = Field(default_factory=list)
    offers: List[ClientOfferBrief] = Field(default_factory=list)
    contracts: List[ClientContractBrief] = Field(default_factory=list)
