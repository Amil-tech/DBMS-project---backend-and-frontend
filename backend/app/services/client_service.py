from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Client
from app.repositories.client_repo import client_repo
from app.schemas.client import ClientCreate, ClientUpdate


class ClientService:
    def list_clients(
        self,
        db: Session,
        search: Optional[str] = None,
        fin_code: Optional[str] = None,
        role: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        return client_repo.list_clients(
            db, search=search, fin_code=fin_code, role=role, page=page, page_size=page_size
        )

    def get_client_detail(self, db: Session, client_id: int) -> dict:
        summary = client_repo.get_client_summary(db, client_id)
        if not summary:
            raise AppError(f"Client {client_id} not found.", status_code=404, code="NOT_FOUND")
        return {
            **summary,
            "owned_properties": client_repo.get_owned_properties(db, client_id),
            "viewings": client_repo.get_viewings(db, client_id),
            "offers": client_repo.get_offers(db, client_id),
            "contracts": client_repo.get_contracts(db, client_id),
        }

    def create_client(self, db: Session, payload: ClientCreate) -> dict:
        client = Client(
            fin_code=payload.fin_code,
            first_name=payload.first_name.strip(),
            last_name=payload.last_name.strip(),
            email=payload.email.strip() if payload.email else None,
            phone=payload.phone.strip(),
        )
        db.add(client)
        db.flush()
        db.commit()
        return client_repo.get_client_summary(db, client.client_id)

    def update_client(self, db: Session, client_id: int, payload: ClientUpdate) -> dict:
        client = client_repo.get_client(db, client_id)
        if not client:
            raise AppError(f"Client {client_id} not found.", status_code=404, code="NOT_FOUND")

        if payload.fin_code is not None:
            client.fin_code = payload.fin_code
        if payload.first_name is not None:
            client.first_name = payload.first_name.strip()
        if payload.last_name is not None:
            client.last_name = payload.last_name.strip()
        if payload.clear_email:
            client.email = None
        elif payload.email is not None:
            client.email = payload.email.strip()
        if payload.phone is not None:
            client.phone = payload.phone.strip()

        db.commit()
        return client_repo.get_client_summary(db, client_id)

    def delete_client(self, db: Session, client_id: int) -> None:
        client = client_repo.get_client(db, client_id)
        if not client:
            raise AppError(f"Client {client_id} not found.", status_code=404, code="NOT_FOUND")
        db.delete(client)
        db.flush()
        db.commit()


client_service = ClientService()
