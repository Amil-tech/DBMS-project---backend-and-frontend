import math
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.payment import (
    OverduePaymentsResponse,
    PaymentOut,
    RecordPaymentRequest,
    TopDebtorOut,
)
from app.services.payment_service import payment_service

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.get("", response_model=PaginatedResponse[PaymentOut])
def list_payments(
    contract_id: Optional[int] = None,
    client_id: Optional[int] = None,
    status_filter: Optional[str] = Query(
        default=None, alias="status", pattern="^(PAID|UNPAID|OVERDUE|UPCOMING)$"
    ),
    method: Optional[str] = Query(default=None, pattern="^(CASH|CARD|BANK_TRANSFER)$"),
    due_from: Optional[date] = None,
    due_to: Optional[date] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = payment_service.list_payments(
        db,
        contract_id=contract_id,
        client_id=client_id,
        status=status_filter,
        method=method,
        due_from=due_from,
        due_to=due_to,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.get("/overdue", response_model=OverduePaymentsResponse)
def list_overdue_payments(
    client_id: Optional[int] = None,
    contract_type: Optional[str] = Query(default=None, pattern="^(SALE|LEASE)$"),
    min_days_overdue: Optional[int] = Query(default=None, ge=1),
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total, total_amount = payment_service.list_overdue_payments(
        db,
        client_id=client_id,
        contract_type=contract_type,
        min_days_overdue=min_days_overdue,
        search=search,
        page=page,
        page_size=page_size,
    )
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    return OverduePaymentsResponse(
        items=rows,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        total_overdue_count=total,
        total_overdue_amount=total_amount,
    )


@router.get("/overdue/debtors", response_model=List[TopDebtorOut])
def get_top_debtors(limit: int = Query(20, ge=1, le=100), db: Session = Depends(get_db)):
    return payment_service.get_top_debtors(db, limit=limit)


@router.post("/{contract_id}/{installment_no}/record", response_model=PaymentOut)
def record_payment(
    contract_id: int,
    installment_no: int,
    payload: RecordPaymentRequest,
    db: Session = Depends(get_db),
):
    return payment_service.record_payment(db, contract_id, installment_no, payload)
