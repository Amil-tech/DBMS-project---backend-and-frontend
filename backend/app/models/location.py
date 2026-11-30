from typing import List

from sqlalchemy import ForeignKey, Identity, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class City(Base):
    __tablename__ = "city"
    __table_args__ = {"schema": "realestate"}

    city_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)

    districts: Mapped[List["District"]] = relationship(back_populates="city", passive_deletes="all")


class District(Base):
    __tablename__ = "district"
    __table_args__ = {"schema": "realestate"}

    district_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    city_id: Mapped[int] = mapped_column(ForeignKey("realestate.city.city_id", ondelete="RESTRICT"), nullable=False)
    name: Mapped[str] = mapped_column(String(50), nullable=False)

    city: Mapped["City"] = relationship(back_populates="districts")
    offices: Mapped[List["Office"]] = relationship(back_populates="district", passive_deletes="all")
    properties: Mapped[List["Property"]] = relationship(back_populates="district", passive_deletes="all")


class Office(Base):
    __tablename__ = "office"
    __table_args__ = {"schema": "realestate"}

    office_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    street_address: Mapped[str] = mapped_column(String(150), nullable=False)
    district_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.district.district_id", ondelete="RESTRICT"), nullable=False
    )
    phone: Mapped[str] = mapped_column(String(20), nullable=False)

    district: Mapped["District"] = relationship(back_populates="offices")
    agents: Mapped[List["Agent"]] = relationship(back_populates="office", passive_deletes="all")
