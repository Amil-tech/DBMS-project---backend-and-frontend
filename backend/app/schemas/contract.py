from datetime import date
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.common import MoneyAmount, NonNegativeMoney, ORMBase
from app.schemas.payment import PaymentOut


class LeaseContractCreate(BaseModel):
    listing_id: int = Field(gt=0)
    client_id: int = Field(gt=0)
    start_date: date
    duration_months: int = Field(ge=1, le=60)
    monthly_rent: MoneyAmount
    deposit_amount: Optional[NonNegativeMoney] = None
    signed_date: Optional[date] = None


class SaleContractDetail(ORMBase):
    contract_id: int
    offer_id: int
    offer_amount: Decimal
    commission_amount: Decimal


class LeaseContractDetail(ORMBase):
    contract_id: int
    start_date: date
    end_date: date
    monthly_rent: Decimal
    deposit_amount: Decimal


class ContractOut(ORMBase):
    contract_id: int
    listing_id: int
    client_id: int
    contract_type: str
    signed_date: date
    client_name: Optional[str] = None
    client_fin: Optional[str] = None
    client_phone: Optional[str] = None
    property_id: Optional[int] = None
    street_address: Optional[str] = None
    district_name: Optional[str] = None
    city_name: Optional[str] = None
    agent_id: Optional[int] = None
    agent_name: Optional[str] = None
    contract_value: Optional[Decimal] = None
    commission_amount: Optional[Decimal] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    deposit_amount: Optional[Decimal] = None
    total_installments: int = 0
    paid_installments: int = 0
    overdue_installments: int = 0


class ContractDetailOut(ContractOut):
    sale_detail: Optional[SaleContractDetail] = None
    lease_detail: Optional[LeaseContractDetail] = None
    payments: List[PaymentOut] = Field(default_factory=list)
