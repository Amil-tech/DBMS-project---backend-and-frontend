from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.client import ClientCreate, ClientDetailOut, ClientOut, ClientUpdate
from app.schemas.common import PaginatedResponse
from app.services.client_service import client_service

router = APIRouter(prefix="/clients", tags=["Clients"])


@router.get("", response_model=PaginatedResponse[ClientOut])
def list_clients(
    search: Optional[str] = None,
    fin_code: Optional[str] = None,
    role: Optional[str] = Query(default=None, pattern="^(OWNER|BUYER|TENANT|OWNER_AND_TENANT)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = client_service.list_clients(
        db, search=search, fin_code=fin_code, role=role, page=page, page_size=page_size
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.get("/{client_id}", response_model=ClientDetailOut)
def get_client(client_id: int, db: Session = Depends(get_db)):
    return client_service.get_client_detail(db, client_id)


@router.post("", response_model=ClientOut, status_code=status.HTTP_201_CREATED)
def create_client(payload: ClientCreate, db: Session = Depends(get_db)):
    return client_service.create_client(db, payload)


@router.patch("/{client_id}", response_model=ClientOut)
def update_client(client_id: int, payload: ClientUpdate, db: Session = Depends(get_db)):
    return client_service.update_client(db, client_id, payload)


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_client(client_id: int, db: Session = Depends(get_db)):
    client_service.delete_client(db, client_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
