from datetime import date
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.common import CommissionRate, EmailDomain, ORMBase, PhoneDomain


class AgentCreate(BaseModel):
    office_id: int = Field(gt=0)
    manager_id: Optional[int] = Field(default=None, gt=0)
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str = Field(min_length=1, max_length=50)
    email: EmailDomain
    phone: PhoneDomain
    license_no: str = Field(min_length=1, max_length=20)
    hire_date: Optional[date] = None
    commission_rate: CommissionRate = Decimal("0.030")


class AgentUpdate(BaseModel):
    office_id: Optional[int] = Field(default=None, gt=0)
    manager_id: Optional[int] = Field(default=None, gt=0)
    clear_manager: bool = False
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    email: Optional[EmailDomain] = None
    phone: Optional[PhoneDomain] = None
    license_no: Optional[str] = Field(default=None, min_length=1, max_length=20)
    hire_date: Optional[date] = None
    commission_rate: Optional[CommissionRate] = None
    is_active: Optional[bool] = None


class AgentOut(ORMBase):
    agent_id: int
    office_id: int
    manager_id: Optional[int] = None
    first_name: str
    last_name: str
    email: str
    phone: str
    license_no: str
    hire_date: date
    commission_rate: Decimal
    is_active: bool
    office_name: Optional[str] = None
    manager_name: Optional[str] = None


class AgentListingBrief(BaseModel):
    listing_id: int
    property_id: int
    street_address: str
    listing_type: str
    asking_price: Decimal
    status: str
    listed_date: date


class AgentDetailOut(AgentOut):
    subordinates: List[AgentOut] = Field(default_factory=list)
    recent_listings: List[AgentListingBrief] = Field(default_factory=list)


class AgentHierarchyNode(BaseModel):
    agent_id: int
    full_name: str
    office_id: int
    office_name: str
    is_active: bool
    commission_rate: Decimal
    manager_id: Optional[int] = None
    level: int
    path: str
    children: List["AgentHierarchyNode"] = Field(default_factory=list)


class AgentPerformanceOut(BaseModel):
    agent_id: int
    agent_name: str
    office_name: str
    is_active: bool
    total_listings: int
    active_listings: int
    sales_count: int
    leases_count: int
    total_sales_volume: Decimal
    total_commission: Decimal
    avg_viewing_rating: Optional[Decimal] = None


class AgentCommissionOut(BaseModel):
    agent_id: int
    start_date: date
    end_date: date
    commission_total: Decimal
