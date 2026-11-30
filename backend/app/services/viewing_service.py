from datetime import datetime
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Viewing
from app.repositories.agent_repo import agent_repo
from app.repositories.client_repo import client_repo
from app.repositories.listing_repo import listing_repo
from app.repositories.property_repo import property_repo
from app.repositories.viewing_repo import viewing_repo
from app.schemas.viewing import ViewingCreate, ViewingUpdate


class ViewingService:
    def list_viewings(
        self,
        db: Session,
        listing_id: Optional[int] = None,
        client_id: Optional[int] = None,
        agent_id: Optional[int] = None,
        status: Optional[str] = None,
        from_date: Optional[datetime] = None,
        to_date: Optional[datetime] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        return viewing_repo.list_viewings(
            db,
            listing_id=listing_id,
            client_id=client_id,
            agent_id=agent_id,
            status=status,
            from_date=from_date,
            to_date=to_date,
            page=page,
            page_size=page_size,
        )

    def create_viewing(self, db: Session, payload: ViewingCreate) -> dict:
        listing = listing_repo.get_listing(db, payload.listing_id)
        if not listing:
            raise AppError(f"Listing {payload.listing_id} not found.", status_code=404, code="NOT_FOUND")
        if listing.status not in ("ACTIVE", "UNDER_OFFER"):
            raise AppError(
                f"Listing {listing.listing_id} is {listing.status} and cannot be viewed.",
                status_code=400,
            )
        client = client_repo.get_client(db, payload.client_id)
        if not client:
            raise AppError(f"Client {payload.client_id} not found.", status_code=404, code="NOT_FOUND")

        prop = property_repo.get_property(db, listing.property_id)
        if prop and prop.owner_id == payload.client_id:
            raise AppError(
                f"Client {payload.client_id} owns this property and cannot schedule a viewing for it.",
                status_code=400,
            )

        agent = agent_repo.get_agent(db, payload.agent_id)
        if not agent:
            raise AppError(f"Agent {payload.agent_id} not found.", status_code=404, code="NOT_FOUND")
        if not agent.is_active:
            raise AppError(f"Agent {payload.agent_id} no longer works at the agency.", status_code=400)

        viewing = Viewing(
            listing_id=payload.listing_id,
            client_id=payload.client_id,
            agent_id=payload.agent_id,
            scheduled_at=payload.scheduled_at,
        )
        db.add(viewing)
        db.flush()
        db.commit()
        return viewing_repo.get_viewing_row(db, viewing.viewing_id)

    def update_viewing(self, db: Session, viewing_id: int, payload: ViewingUpdate) -> dict:
        viewing = viewing_repo.get_viewing(db, viewing_id)
        if not viewing:
            raise AppError(f"Viewing {viewing_id} not found.", status_code=404, code="NOT_FOUND")

        if payload.scheduled_at is not None:
            viewing.scheduled_at = payload.scheduled_at
        if payload.status is not None:
            viewing.status = payload.status
            if payload.status != "DONE" and payload.rating is None:
                viewing.rating = None
        if payload.rating is not None:
            if viewing.status != "DONE":
                raise AppError(
                    "Rating can only be given after the viewing is DONE.",
                    status_code=422,
                    constraint="ck_viewing_rated_when_done",
                )
            viewing.rating = payload.rating

        db.commit()
        return viewing_repo.get_viewing_row(db, viewing_id)


viewing_service = ViewingService()
