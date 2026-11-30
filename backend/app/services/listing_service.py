from datetime import date
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Listing
from app.repositories.agent_repo import agent_repo
from app.repositories.listing_repo import listing_repo
from app.repositories.property_repo import property_repo
from app.schemas.listing import ListingCreate, ListingPriceUpdate, ListingWithdrawRequest


class ListingService:
    def list_listings(self, db: Session, **kwargs) -> Tuple[List[dict], int]:
        return listing_repo.list_listings(db, **kwargs)

    def list_open_listings(self, db: Session, **kwargs) -> Tuple[List[dict], int]:
        return listing_repo.list_open_listings(db, **kwargs)

    def get_listing_detail(self, db: Session, listing_id: int) -> dict:
        row = listing_repo.get_listing_row(db, listing_id)
        if not row:
            raise AppError(f"Listing {listing_id} not found.", status_code=404, code="NOT_FOUND")
        row["price_per_sqm"] = listing_repo.get_price_per_sqm(db, listing_id)
        row["property_detail"] = property_repo.get_property_detail(db, row["property_id"])
        row["price_history"] = listing_repo.get_price_history(db, listing_id)
        row["viewings"] = listing_repo.get_listing_viewings(db, listing_id)
        row["offers"] = listing_repo.get_listing_offers(db, listing_id)
        row["contract"] = listing_repo.get_listing_contract(db, listing_id)
        return row

    def create_listing(self, db: Session, payload: ListingCreate) -> dict:
        prop = property_repo.get_property(db, payload.property_id)
        if not prop:
            raise AppError(f"Property {payload.property_id} not found.", status_code=404, code="NOT_FOUND")
        agent = agent_repo.get_agent(db, payload.agent_id)
        if not agent:
            raise AppError(f"Agent {payload.agent_id} not found.", status_code=404, code="NOT_FOUND")
        if not agent.is_active:
            raise AppError(f"Agent {payload.agent_id} is inactive and cannot handle new listings.", status_code=400)

        listing = Listing(
            property_id=payload.property_id,
            agent_id=payload.agent_id,
            listing_type=payload.listing_type,
            asking_price=payload.asking_price,
        )
        if payload.listed_date is not None:
            listing.listed_date = payload.listed_date

        db.add(listing)
        db.flush()
        db.commit()
        return listing_repo.get_listing_row(db, listing.listing_id)

    def update_price(self, db: Session, listing_id: int, payload: ListingPriceUpdate) -> dict:
        listing = listing_repo.get_listing(db, listing_id)
        if not listing:
            raise AppError(f"Listing {listing_id} not found.", status_code=404, code="NOT_FOUND")
        if listing.status not in ("ACTIVE", "UNDER_OFFER"):
            raise AppError(
                f"Cannot change price of a {listing.status} listing.",
                status_code=409,
            )
        old_price = Decimal(listing.asking_price)
        new_price = Decimal(payload.asking_price)
        if old_price == new_price:
            raise AppError("New asking price must differ from the current asking price.", status_code=422)

        listing.asking_price = new_price
        latest_change = listing_repo.record_price_change_if_no_trigger(
            db, listing_id=listing_id, old_price=old_price, new_price=new_price
        )
        db.commit()
        return {
            "listing": listing_repo.get_listing_row(db, listing_id),
            "latest_price_change": latest_change,
        }

    def withdraw_listing(self, db: Session, listing_id: int, payload: ListingWithdrawRequest) -> dict:
        listing = listing_repo.get_listing(db, listing_id)
        if not listing:
            raise AppError(f"Listing {listing_id} not found.", status_code=404, code="NOT_FOUND")
        if listing.status not in ("ACTIVE", "UNDER_OFFER"):
            raise AppError(
                f"Listing {listing_id} is already {listing.status}.",
                status_code=409,
            )
        eff_closed = payload.closed_date or date.today()
        if eff_closed < listing.listed_date:
            raise AppError("Closing date cannot be earlier than the listed date.", status_code=422)

        listing.status = "WITHDRAWN"
        listing.closed_date = eff_closed
        db.commit()
        return listing_repo.get_listing_row(db, listing_id)

    def reassign_agent(self, db: Session, listing_id: int, agent_id: int) -> dict:
        listing = listing_repo.get_listing(db, listing_id)
        if not listing:
            raise AppError(f"Listing {listing_id} not found.", status_code=404, code="NOT_FOUND")
        agent = agent_repo.get_agent(db, agent_id)
        if not agent:
            raise AppError(f"Agent {agent_id} not found.", status_code=404, code="NOT_FOUND")
        if not agent.is_active:
            raise AppError(f"Agent {agent_id} is inactive.", status_code=400)
        listing.agent_id = agent_id
        db.commit()
        return listing_repo.get_listing_row(db, listing_id)

    def get_price_history(self, db: Session, listing_id: int) -> List[dict]:
        if not listing_repo.get_listing(db, listing_id):
            raise AppError(f"Listing {listing_id} not found.", status_code=404, code="NOT_FOUND")
        return listing_repo.get_price_history(db, listing_id)


listing_service = ListingService()
