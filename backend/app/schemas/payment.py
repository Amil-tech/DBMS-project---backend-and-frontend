from datetime import date
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel

from app.schemas.common import ORMBase, PaginatedResponse


PaymentMethodLiteral = Literal["CASH", "CARD", "BANK_TRANSFER"]


class RecordPaymentRequest(BaseModel):
    method: PaymentMethodLiteral
    paid_date: Optional[date] = None


class PaymentOut(ORMBase):
    contract_id: int
    installment_no: int
    due_date: date
    amount: Decimal
    paid_date: Optional[date] = None
    method: Optional[str] = None
    status: str  # PAID | OVERDUE | UPCOMING
    days_overdue: int = 0
    contract_type: Optional[str] = None
    client_id: Optional[int] = None
    client_name: Optional[str] = None
    client_phone: Optional[str] = None
    street_address: Optional[str] = None


class OverduePaymentOut(BaseModel):
    contract_id: int
    installment_no: int
    due_date: date
    amount: Decimal
    days_overdue: int
    contract_type: str
    client_id: int
    client_name: str
    client_phone: str
    street_address: str
    agent_name: str


class OverduePaymentsResponse(PaginatedResponse[OverduePaymentOut]):
    total_overdue_count: int
    total_overdue_amount: Decimal


class TopDebtorOut(BaseModel):
    client_id: int
    client_name: str
    client_phone: str
    overdue_payments: int
    total_overdue: Decimal
    longest_delay_days: int
