from typing import List, Optional, Tuple

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import inspect_db_capabilities
from app.core.exceptions import AppError
from app.models import Offer
from app.repositories.client_repo import client_repo
from app.repositories.listing_repo import listing_repo
from app.repositories.offer_repo import offer_repo
from app.repositories.property_repo import property_repo
from app.schemas.offer import OfferCreate


class OfferService:
    def list_offers(
        self,
        db: Session,
        listing_id: Optional[int] = None,
        client_id: Optional[int] = None,
        status: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        return offer_repo.list_offers(
            db, listing_id=listing_id, client_id=client_id, status=status, page=page, page_size=page_size
        )

    def create_offer(self, db: Session, payload: OfferCreate) -> dict:
        listing = listing_repo.get_listing(db, payload.listing_id)
        if not listing:
            raise AppError(f"Listing {payload.listing_id} not found.", status_code=404, code="NOT_FOUND")
        if listing.listing_type != "SALE":
            raise AppError(
                f"Listing {listing.listing_id} is for rent: offers can only be made on sale listings.",
                status_code=400,
            )
        if listing.status not in ("ACTIVE", "UNDER_OFFER"):
            raise AppError(
                f"Listing {listing.listing_id} is {listing.status} and cannot receive offers.",
                status_code=409,
            )
        if not client_repo.get_client(db, payload.client_id):
            raise AppError(f"Client {payload.client_id} not found.", status_code=404, code="NOT_FOUND")

        prop = property_repo.get_property(db, listing.property_id)
        if prop and prop.owner_id == payload.client_id:
            raise AppError(
                f"Client {payload.client_id} owns this property and cannot make an offer on it.",
                status_code=400,
            )

        offer = Offer(
            listing_id=payload.listing_id,
            client_id=payload.client_id,
            amount=payload.amount,
        )
        if payload.offer_date is not None:
            offer.offer_date = payload.offer_date

        db.add(offer)
        caps = inspect_db_capabilities(db)
        if "trg_offer_check" not in caps.triggers and listing.status == "ACTIVE":
            listing.status = "UNDER_OFFER"

        db.flush()
        db.commit()
        return offer_repo.get_offer_row(db, offer.offer_id)

    def accept_offer(self, db: Session, offer_id: int) -> dict:
        result = offer_repo.accept_offer_atomic(db, offer_id)
        db.commit()
        return result

    def transition_offer(self, db: Session, offer_id: int, target_status: str) -> dict:
        offer = offer_repo.get_offer(db, offer_id)
        if not offer:
            raise AppError(f"Offer {offer_id} not found.", status_code=404, code="NOT_FOUND")
        if offer.status != "PENDING":
            raise AppError(
                f"Only PENDING offers can be marked {target_status} (current status: {offer.status}).",
                status_code=409,
            )

        offer.status = target_status
        db.flush()

        listing = listing_repo.get_listing(db, offer.listing_id)
        if listing and listing.status == "UNDER_OFFER":
            remaining_pending = db.execute(
                select(Offer.offer_id).where(
                    Offer.listing_id == listing.listing_id,
                    Offer.status == "PENDING",
                )
            ).first()
            if not remaining_pending:
                listing.status = "ACTIVE"

        db.commit()
        return offer_repo.get_offer_row(db, offer_id)


offer_service = OfferService()
