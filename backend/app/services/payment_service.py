from datetime import date
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.repositories.payment_repo import payment_repo
from app.schemas.payment import RecordPaymentRequest


class PaymentService:
    def list_payments(
        self,
        db: Session,
        contract_id: Optional[int] = None,
        client_id: Optional[int] = None,
        status: Optional[str] = None,
        method: Optional[str] = None,
        due_from: Optional[date] = None,
        due_to: Optional[date] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        return payment_repo.list_payments(
            db,
            contract_id=contract_id,
            client_id=client_id,
            status=status,
            method=method,
            due_from=due_from,
            due_to=due_to,
            page=page,
            page_size=page_size,
        )

    def list_overdue_payments(
        self,
        db: Session,
        client_id: Optional[int] = None,
        contract_type: Optional[str] = None,
        min_days_overdue: Optional[int] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int, Decimal]:
        return payment_repo.list_overdue_payments(
            db,
            client_id=client_id,
            contract_type=contract_type,
            min_days_overdue=min_days_overdue,
            search=search,
            page=page,
            page_size=page_size,
        )

    def get_top_debtors(self, db: Session, limit: int = 20) -> List[dict]:
        return payment_repo.get_top_debtors(db, limit=limit)

    def record_payment(
        self, db: Session, contract_id: int, installment_no: int, payload: RecordPaymentRequest
    ) -> dict:
        row = payment_repo.record_payment_atomic(
            db,
            contract_id=contract_id,
            installment_no=installment_no,
            method=payload.method,
            paid_date=payload.paid_date,
        )
        db.commit()
        return row


payment_service = PaymentService()
