from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Base declarative class bound strictly to the existing PostgreSQL realestate schema."""

    metadata = MetaData(schema="realestate")
