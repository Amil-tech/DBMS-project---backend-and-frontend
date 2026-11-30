from datetime import date
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import Boolean, Date, ForeignKey, Identity, Integer, Numeric, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Agent(Base):
    __tablename__ = "agent"
    __table_args__ = {"schema": "realestate"}

    agent_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    office_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.office.office_id", ondelete="RESTRICT"), nullable=False
    )
    manager_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("realestate.agent.agent_id", ondelete="SET NULL"), nullable=True
    )
    first_name: Mapped[str] = mapped_column(String(50), nullable=False)
    last_name: Mapped[str] = mapped_column(String(50), nullable=False)
    email: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    license_no: Mapped[str] = mapped_column(String(20), nullable=False, unique=True)
    hire_date: Mapped[date] = mapped_column(Date, nullable=False, server_default=text("CURRENT_DATE"))
    commission_rate: Mapped[Decimal] = mapped_column(
        Numeric(4, 3), nullable=False, server_default=text("0.030")
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))

    office: Mapped["Office"] = relationship(back_populates="agents")
    manager: Mapped[Optional["Agent"]] = relationship(
        remote_side=[agent_id], back_populates="subordinates"
    )
    subordinates: Mapped[List["Agent"]] = relationship(back_populates="manager")
    listings: Mapped[List["Listing"]] = relationship(back_populates="agent", passive_deletes=True)
    viewings: Mapped[List["Viewing"]] = relationship(back_populates="agent", passive_deletes=True)
