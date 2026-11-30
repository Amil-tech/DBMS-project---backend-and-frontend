from datetime import date
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.repositories.client_repo import client_repo
from app.repositories.contract_repo import contract_repo
from app.schemas.contract import LeaseContractCreate


class ContractService:
    def list_contracts(
        self,
        db: Session,
        contract_type: Optional[str] = None,
        client_id: Optional[int] = None,
        agent_id: Optional[int] = None,
        from_date: Optional[date] = None,
        to_date: Optional[date] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        return contract_repo.list_contracts(
            db,
            contract_type=contract_type,
            client_id=client_id,
            agent_id=agent_id,
            from_date=from_date,
            to_date=to_date,
            page=page,
            page_size=page_size,
        )

    def get_contract_detail(self, db: Session, contract_id: int) -> dict:
        detail = contract_repo.get_contract_detail(db, contract_id)
        if not detail:
            raise AppError(f"Contract {contract_id} not found.", status_code=404, code="NOT_FOUND")
        return detail

    def create_lease(self, db: Session, payload: LeaseContractCreate) -> dict:
        if not client_repo.get_client(db, payload.client_id):
            raise AppError(f"Tenant client {payload.client_id} not found.", status_code=404, code="NOT_FOUND")
        detail = contract_repo.create_lease_atomic(
            db,
            listing_id=payload.listing_id,
            client_id=payload.client_id,
            start_date=payload.start_date,
            duration_months=payload.duration_months,
            monthly_rent=payload.monthly_rent,
            deposit_amount=payload.deposit_amount,
            signed_date=payload.signed_date,
        )
        db.commit()
        return detail


contract_service = ContractService()
