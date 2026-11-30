from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import Date, DateTime, ForeignKey, Identity, Integer, Numeric, SmallInteger, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Listing(Base):
    __tablename__ = "listing"
    __table_args__ = {"schema": "realestate"}

    listing_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    property_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.property.property_id", ondelete="RESTRICT"), nullable=False
    )
    agent_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.agent.agent_id", ondelete="RESTRICT"), nullable=False
    )
    listing_type: Mapped[str] = mapped_column(String(4), nullable=False)
    asking_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    listed_date: Mapped[date] = mapped_column(Date, nullable=False, server_default=text("CURRENT_DATE"))
    status: Mapped[str] = mapped_column(String(11), nullable=False, server_default=text("'ACTIVE'"))
    closed_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    property: Mapped["Property"] = relationship(back_populates="listings")
    agent: Mapped["Agent"] = relationship(back_populates="listings")
    price_history: Mapped[List["ListingPriceHistory"]] = relationship(
        back_populates="listing", cascade="all, delete-orphan", order_by="ListingPriceHistory.changed_at.desc()"
    )
    viewings: Mapped[List["Viewing"]] = relationship(back_populates="listing", passive_deletes=True)
    offers: Mapped[List["Offer"]] = relationship(back_populates="listing", passive_deletes=True)
    contract: Mapped[Optional["Contract"]] = relationship(back_populates="listing", uselist=False)


class ListingPriceHistory(Base):
    __tablename__ = "listing_price_history"
    __table_args__ = {"schema": "realestate"}

    history_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    listing_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.listing.listing_id", ondelete="CASCADE"), nullable=False
    )
    old_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    new_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    changed_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    listing: Mapped["Listing"] = relationship(back_populates="price_history")


class Viewing(Base):
    __tablename__ = "viewing"
    __table_args__ = {"schema": "realestate"}

    viewing_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    listing_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.listing.listing_id", ondelete="RESTRICT"), nullable=False
    )
    client_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.client.client_id", ondelete="RESTRICT"), nullable=False
    )
    agent_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.agent.agent_id", ondelete="RESTRICT"), nullable=False
    )
    scheduled_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    status: Mapped[str] = mapped_column(String(9), nullable=False, server_default=text("'SCHEDULED'"))
    rating: Mapped[Optional[int]] = mapped_column(SmallInteger, nullable=True)

    listing: Mapped["Listing"] = relationship(back_populates="viewings")
    client: Mapped["Client"] = relationship(back_populates="viewings")
    agent: Mapped["Agent"] = relationship(back_populates="viewings")


class Offer(Base):
    __tablename__ = "offer"
    __table_args__ = {"schema": "realestate"}

    offer_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    listing_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.listing.listing_id", ondelete="RESTRICT"), nullable=False
    )
    client_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.client.client_id", ondelete="RESTRICT"), nullable=False
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    offer_date: Mapped[date] = mapped_column(Date, nullable=False, server_default=text("CURRENT_DATE"))
    status: Mapped[str] = mapped_column(String(9), nullable=False, server_default=text("'PENDING'"))

    listing: Mapped["Listing"] = relationship(back_populates="offers")
    client: Mapped["Client"] = relationship(back_populates="offers")
    sale_contract: Mapped[Optional["SaleContract"]] = relationship(back_populates="offer", uselist=False)
