from datetime import date
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.common import MoneyAmount, ORMBase


class OfferCreate(BaseModel):
    listing_id: int = Field(gt=0)
    client_id: int = Field(gt=0)
    amount: MoneyAmount
    offer_date: Optional[date] = None


class OfferOut(ORMBase):
    offer_id: int
    listing_id: int
    client_id: int
    amount: Decimal
    offer_date: date
    status: str
    street_address: Optional[str] = None
    district_name: Optional[str] = None
    asking_price: Optional[Decimal] = None
    listing_status: Optional[str] = None
    client_name: Optional[str] = None
    client_fin: Optional[str] = None
    agent_id: Optional[int] = None
    agent_name: Optional[str] = None
    agent_commission_rate: Optional[Decimal] = None


class PaymentBriefOut(ORMBase):
    contract_id: int
    installment_no: int
    due_date: date
    amount: Decimal
    paid_date: Optional[date] = None
    method: Optional[str] = None


class AcceptOfferResult(BaseModel):
    offer: OfferOut
    contract_id: int
    signed_date: date
    commission_amount: Decimal
    listing_id: int
    listing_status: str
    property_id: int
    new_owner_id: int
    payments: List[PaymentBriefOut]
