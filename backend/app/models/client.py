from datetime import datetime
from typing import List, Optional

from sqlalchemy import CHAR, DateTime, Identity, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Client(Base):
    __tablename__ = "client"
    __table_args__ = {"schema": "realestate"}

    client_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    fin_code: Mapped[str] = mapped_column(CHAR(7), nullable=False, unique=True)
    first_name: Mapped[str] = mapped_column(String(50), nullable=False)
    last_name: Mapped[str] = mapped_column(String(50), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, unique=True)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    registered_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    owned_properties: Mapped[List["Property"]] = relationship(back_populates="owner", passive_deletes="all")
    viewings: Mapped[List["Viewing"]] = relationship(back_populates="client", passive_deletes="all")
    offers: Mapped[List["Offer"]] = relationship(back_populates="client", passive_deletes="all")
    contracts: Mapped[List["Contract"]] = relationship(back_populates="client", passive_deletes="all")
