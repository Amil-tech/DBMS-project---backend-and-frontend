from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from app.schemas.common import ORMBase


ViewingStatusLiteral = Literal["SCHEDULED", "DONE", "CANCELLED"]


class ViewingCreate(BaseModel):
    listing_id: int = Field(gt=0)
    client_id: int = Field(gt=0)
    agent_id: int = Field(gt=0)
    scheduled_at: datetime


class ViewingUpdate(BaseModel):
    scheduled_at: Optional[datetime] = None
    status: Optional[ViewingStatusLiteral] = None
    rating: Optional[int] = Field(default=None, ge=1, le=5)

    @model_validator(mode="after")
    def validate_rating_rule(self) -> "ViewingUpdate":
        if self.rating is not None and self.status is not None and self.status != "DONE":
            raise ValueError("Rating can only be provided when viewing status is DONE")
        return self


class ViewingOut(ORMBase):
    viewing_id: int
    listing_id: int
    client_id: int
    agent_id: int
    scheduled_at: datetime
    status: str
    rating: Optional[int] = None
    street_address: Optional[str] = None
    district_name: Optional[str] = None
    city_name: Optional[str] = None
    listing_type: Optional[str] = None
    asking_price: Optional[Decimal] = None
    client_name: Optional[str] = None
    client_phone: Optional[str] = None
    agent_name: Optional[str] = None
