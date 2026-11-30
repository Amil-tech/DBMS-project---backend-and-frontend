from decimal import Decimal
from typing import List, Optional

from sqlalchemy import ForeignKey, Identity, Integer, Numeric, SmallInteger, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class PropertyAmenity(Base):
    __tablename__ = "property_amenity"
    __table_args__ = {"schema": "realestate"}

    property_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.property.property_id", ondelete="CASCADE"), primary_key=True
    )
    amenity_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.amenity.amenity_id", ondelete="RESTRICT"), primary_key=True
    )


class Amenity(Base):
    __tablename__ = "amenity"
    __table_args__ = {"schema": "realestate"}

    amenity_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)

    properties: Mapped[List["Property"]] = relationship(
        secondary="realestate.property_amenity",
        back_populates="amenities",
    )


class Property(Base):
    __tablename__ = "property"
    __table_args__ = {"schema": "realestate"}

    property_id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    owner_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.client.client_id", ondelete="RESTRICT"), nullable=False
    )
    district_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.district.district_id", ondelete="RESTRICT"), nullable=False
    )
    street_address: Mapped[str] = mapped_column(String(150), nullable=False)
    area_sqm: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    year_built: Mapped[Optional[int]] = mapped_column(SmallInteger, nullable=True)
    property_type: Mapped[str] = mapped_column(String(10), nullable=False)

    owner: Mapped["Client"] = relationship(back_populates="owned_properties")
    district: Mapped["District"] = relationship(back_populates="properties")
    apartment: Mapped[Optional["Apartment"]] = relationship(
        back_populates="property", uselist=False, cascade="all, delete-orphan"
    )
    house: Mapped[Optional["House"]] = relationship(
        back_populates="property", uselist=False, cascade="all, delete-orphan"
    )
    commercial_property: Mapped[Optional["CommercialProperty"]] = relationship(
        back_populates="property", uselist=False, cascade="all, delete-orphan"
    )
    amenities: Mapped[List["Amenity"]] = relationship(
        secondary="realestate.property_amenity",
        back_populates="properties",
    )
    listings: Mapped[List["Listing"]] = relationship(back_populates="property", passive_deletes="all")


class Apartment(Base):
    __tablename__ = "apartment"
    __table_args__ = {"schema": "realestate"}

    property_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.property.property_id", ondelete="CASCADE"), primary_key=True
    )
    floor_no: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    total_floors: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    room_count: Mapped[int] = mapped_column(SmallInteger, nullable=False)

    property: Mapped["Property"] = relationship(back_populates="apartment")


class House(Base):
    __tablename__ = "house"
    __table_args__ = {"schema": "realestate"}

    property_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.property.property_id", ondelete="CASCADE"), primary_key=True
    )
    land_area_sqm: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    floor_count: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    room_count: Mapped[int] = mapped_column(SmallInteger, nullable=False)

    property: Mapped["Property"] = relationship(back_populates="house")


class CommercialProperty(Base):
    __tablename__ = "commercial_property"
    __table_args__ = {"schema": "realestate"}

    property_id: Mapped[int] = mapped_column(
        ForeignKey("realestate.property.property_id", ondelete="CASCADE"), primary_key=True
    )
    usage_type: Mapped[str] = mapped_column(String(10), nullable=False)
    parking_spaces: Mapped[int] = mapped_column(SmallInteger, nullable=False, server_default=text("0"))

    property: Mapped["Property"] = relationship(back_populates="commercial_property")
