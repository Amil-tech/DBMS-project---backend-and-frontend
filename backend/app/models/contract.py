from datetime import date
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import Date, ForeignKey, Identity, Integer, Numeric, SmallInteger, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Contract(Base):
    __tablename__ = "contract"
    __table_args__ = {"schema": "realestate"}

    contract_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    listing_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.listing.listing_id", ondelete="RESTRICT"), nullable=False, unique=True
    )
    client_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.client.client_id", ondelete="RESTRICT"), nullable=False
    )
    contract_type: Mapped[str] = mapped_column(String(5), nullable=False)
    signed_date: Mapped[date] = mapped_column(Date, nullable=False, server_default=text("CURRENT_DATE"))

    listing: Mapped["Listing"] = relationship(back_populates="contract")
    client: Mapped["Client"] = relationship(back_populates="contracts")
    sale_contract: Mapped[Optional["SaleContract"]] = relationship(
        back_populates="contract", uselist=False, cascade="all, delete-orphan"
    )
    lease_contract: Mapped[Optional["LeaseContract"]] = relationship(
        back_populates="contract", uselist=False, cascade="all, delete-orphan"
    )
    payments: Mapped[List["Payment"]] = relationship(
        back_populates="contract", cascade="all, delete-orphan", order_by="Payment.installment_no"
    )


class SaleContract(Base):
    __tablename__ = "sale_contract"
    __table_args__ = {"schema": "realestate"}

    contract_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.contract.contract_id", ondelete="CASCADE"), primary_key=True
    )
    offer_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.offer.offer_id", ondelete="RESTRICT"), nullable=False, unique=True
    )
    commission_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    contract: Mapped["Contract"] = relationship(back_populates="sale_contract")
    offer: Mapped["Offer"] = relationship(back_populates="sale_contract")


class LeaseContract(Base):
    __tablename__ = "lease_contract"
    __table_args__ = {"schema": "realestate"}

    contract_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.contract.contract_id", ondelete="CASCADE"), primary_key=True
    )
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    monthly_rent: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    deposit_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, server_default=text("0")
    )

    contract: Mapped["Contract"] = relationship(back_populates="lease_contract")


class Payment(Base):
    __tablename__ = "payment"
    __table_args__ = {"schema": "realestate"}

    contract_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.contract.contract_id", ondelete="CASCADE"), primary_key=True
    )
    installment_no: Mapped[int] = mapped_column(SmallInteger, primary_key=True)
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    paid_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    method: Mapped[Optional[str]] = mapped_column(String(13), nullable=True)

    contract: Mapped["Contract"] = relationship(back_populates="payments")
