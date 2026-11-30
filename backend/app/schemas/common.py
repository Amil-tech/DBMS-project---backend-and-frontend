import math
from decimal import Decimal
from typing import Annotated, Generic, List, Optional, TypeVar

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

T = TypeVar("T")


def _normalize_fin(value: str) -> str:
    cleaned = value.strip().upper()
    if len(cleaned) != 7 or not cleaned.isalnum():
        raise ValueError("FIN code must be exactly 7 uppercase alphanumeric characters")
    return cleaned


EmailDomain = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        max_length=100,
        pattern=r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$",
    ),
]

PhoneDomain = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=7,
        max_length=20,
        pattern=r"^\+?[0-9 ()-]{7,19}$",
    ),
]

MoneyAmount = Annotated[
    Decimal,
    Field(gt=Decimal("0"), max_digits=12, decimal_places=2),
]

NonNegativeMoney = Annotated[
    Decimal,
    Field(ge=Decimal("0"), max_digits=12, decimal_places=2),
]

CommissionRate = Annotated[
    Decimal,
    Field(ge=Decimal("0.000"), le=Decimal("0.100"), max_digits=4, decimal_places=3),
]

FinCode = Annotated[str, AfterValidator(_normalize_fin)]


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    page_size: int
    total_pages: int

    @classmethod
    def create(cls, items: List[T], total: int, page: int, page_size: int) -> "PaginatedResponse[T]":
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        return cls(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )


class ErrorDetail(BaseModel):
    code: str
    message: str
    constraint: Optional[str] = None
    details: Optional[object] = None


class ErrorResponse(BaseModel):
    error: ErrorDetail
