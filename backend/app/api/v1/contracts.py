from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.contract import ContractDetailOut, ContractOut, LeaseContractCreate
from app.services.contract_service import contract_service

router = APIRouter(prefix="/contracts", tags=["Contracts"])


@router.get("", response_model=PaginatedResponse[ContractOut])
def list_contracts(
    contract_type: Optional[str] = Query(default=None, pattern="^(SALE|LEASE)$"),
    client_id: Optional[int] = None,
    agent_id: Optional[int] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = contract_service.list_contracts(
        db,
        contract_type=contract_type,
        client_id=client_id,
        agent_id=agent_id,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.get("/{contract_id}", response_model=ContractDetailOut)
def get_contract(contract_id: int, db: Session = Depends(get_db)):
    return contract_service.get_contract_detail(db, contract_id)


@router.post("/leases", response_model=ContractDetailOut, status_code=status.HTTP_201_CREATED)
def create_lease(payload: LeaseContractCreate, db: Session = Depends(get_db)):
    return contract_service.create_lease(db, payload)
