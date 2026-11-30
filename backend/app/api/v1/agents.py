from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.agent import (
    AgentCommissionOut,
    AgentCreate,
    AgentDetailOut,
    AgentHierarchyNode,
    AgentOut,
    AgentPerformanceOut,
    AgentUpdate,
)
from app.schemas.common import PaginatedResponse
from app.services.agent_service import agent_service

router = APIRouter(prefix="/agents", tags=["Agents"])


@router.get("", response_model=PaginatedResponse[AgentOut])
def list_agents(
    office_id: Optional[int] = None,
    is_active: Optional[bool] = None,
    manager_id: Optional[int] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows, total = agent_service.list_agents(
        db,
        office_id=office_id,
        is_active=is_active,
        manager_id=manager_id,
        search=search,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse.create(rows, total, page, page_size)


@router.get("/hierarchy", response_model=List[AgentHierarchyNode])
def get_agent_hierarchy(office_id: Optional[int] = None, db: Session = Depends(get_db)):
    return agent_service.get_hierarchy(db, office_id=office_id)


@router.get("/performance", response_model=List[AgentPerformanceOut])
def get_agent_performance(
    office_id: Optional[int] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "total_sales_volume",
    db: Session = Depends(get_db),
):
    return agent_service.get_performance(db, office_id=office_id, is_active=is_active, sort_by=sort_by)


@router.get("/{agent_id}", response_model=AgentDetailOut)
def get_agent(agent_id: int, db: Session = Depends(get_db)):
    return agent_service.get_agent_detail(db, agent_id)


@router.get("/{agent_id}/commission", response_model=AgentCommissionOut)
def get_agent_commission(
    agent_id: int,
    start_date: date,
    end_date: date,
    db: Session = Depends(get_db),
):
    return agent_service.get_commission(db, agent_id, start_date, end_date)


@router.post("", response_model=AgentOut, status_code=status.HTTP_201_CREATED)
def create_agent(payload: AgentCreate, db: Session = Depends(get_db)):
    return agent_service.create_agent(db, payload)


@router.patch("/{agent_id}", response_model=AgentOut)
def update_agent(agent_id: int, payload: AgentUpdate, db: Session = Depends(get_db)):
    return agent_service.update_agent(db, agent_id, payload)


@router.post("/{agent_id}/deactivate", response_model=AgentOut)
def deactivate_agent(agent_id: int, db: Session = Depends(get_db)):
    return agent_service.set_active(db, agent_id, False)


@router.post("/{agent_id}/reactivate", response_model=AgentOut)
def reactivate_agent(agent_id: int, db: Session = Depends(get_db)):
    return agent_service.set_active(db, agent_id, True)
