from datetime import date
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Agent
from app.repositories.agent_repo import agent_repo
from app.repositories.reference_repo import reference_repo
from app.schemas.agent import AgentCreate, AgentUpdate


class AgentService:
    def list_agents(
        self,
        db: Session,
        office_id: Optional[int] = None,
        is_active: Optional[bool] = None,
        manager_id: Optional[int] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        return agent_repo.list_agents(
            db,
            office_id=office_id,
            is_active=is_active,
            manager_id=manager_id,
            search=search,
            page=page,
            page_size=page_size,
        )

    def get_hierarchy(self, db: Session, office_id: Optional[int] = None) -> List[dict]:
        return agent_repo.get_hierarchy(db, office_id=office_id)

    def get_performance(
        self,
        db: Session,
        office_id: Optional[int] = None,
        is_active: Optional[bool] = None,
        sort_by: str = "total_sales_volume",
    ) -> List[dict]:
        return agent_repo.get_performance(db, office_id=office_id, is_active=is_active, sort_by=sort_by)

    def get_agent_detail(self, db: Session, agent_id: int) -> dict:
        row = agent_repo.get_agent_row(db, agent_id)
        if not row:
            raise AppError(f"Agent {agent_id} not found.", status_code=404, code="NOT_FOUND")
        subordinates = agent_repo.get_subordinates(db, agent_id)
        recent_listings = agent_repo.get_recent_listings(db, agent_id)
        return {**row, "subordinates": subordinates, "recent_listings": recent_listings}

    def get_commission(
        self, db: Session, agent_id: int, start_date: date, end_date: date
    ) -> dict:
        if not agent_repo.get_agent(db, agent_id):
            raise AppError(f"Agent {agent_id} not found.", status_code=404, code="NOT_FOUND")
        if end_date < start_date:
            raise AppError("end_date cannot be earlier than start_date.", status_code=422)
        total = agent_repo.get_commission(db, agent_id, start_date, end_date)
        return {
            "agent_id": agent_id,
            "start_date": start_date,
            "end_date": end_date,
            "commission_total": total,
        }

    def create_agent(self, db: Session, payload: AgentCreate) -> dict:
        if not reference_repo.get_office(db, payload.office_id):
            raise AppError(f"Office {payload.office_id} not found.", status_code=404, code="NOT_FOUND")
        if payload.manager_id is not None and not agent_repo.get_agent(db, payload.manager_id):
            raise AppError(f"Manager agent {payload.manager_id} not found.", status_code=404, code="NOT_FOUND")

        agent = Agent(
            office_id=payload.office_id,
            manager_id=payload.manager_id,
            first_name=payload.first_name.strip(),
            last_name=payload.last_name.strip(),
            email=payload.email.strip(),
            phone=payload.phone.strip(),
            license_no=payload.license_no.strip(),
            commission_rate=payload.commission_rate,
        )
        if payload.hire_date is not None:
            agent.hire_date = payload.hire_date

        db.add(agent)
        db.flush()
        db.commit()
        return agent_repo.get_agent_row(db, agent.agent_id)

    def update_agent(self, db: Session, agent_id: int, payload: AgentUpdate) -> dict:
        agent = agent_repo.get_agent(db, agent_id)
        if not agent:
            raise AppError(f"Agent {agent_id} not found.", status_code=404, code="NOT_FOUND")

        if payload.office_id is not None:
            if not reference_repo.get_office(db, payload.office_id):
                raise AppError(f"Office {payload.office_id} not found.", status_code=404, code="NOT_FOUND")
            agent.office_id = payload.office_id

        if payload.clear_manager:
            agent.manager_id = None
        elif payload.manager_id is not None:
            if payload.manager_id == agent_id:
                raise AppError(
                    "An agent cannot be assigned as their own manager.",
                    status_code=422,
                    constraint="ck_agent_not_own_mgr",
                )
            if not agent_repo.get_agent(db, payload.manager_id):
                raise AppError(f"Manager agent {payload.manager_id} not found.", status_code=404, code="NOT_FOUND")
            if agent_repo.has_supervision_cycle(db, agent_id, payload.manager_id):
                raise AppError(
                    "Cannot assign manager because it would create a supervision cycle.",
                    status_code=409,
                )
            agent.manager_id = payload.manager_id

        if payload.first_name is not None:
            agent.first_name = payload.first_name.strip()
        if payload.last_name is not None:
            agent.last_name = payload.last_name.strip()
        if payload.email is not None:
            agent.email = payload.email.strip()
        if payload.phone is not None:
            agent.phone = payload.phone.strip()
        if payload.license_no is not None:
            agent.license_no = payload.license_no.strip()
        if payload.hire_date is not None:
            agent.hire_date = payload.hire_date
        if payload.commission_rate is not None:
            agent.commission_rate = payload.commission_rate
        if payload.is_active is not None:
            agent.is_active = payload.is_active

        db.commit()
        return agent_repo.get_agent_row(db, agent_id)

    def set_active(self, db: Session, agent_id: int, is_active: bool) -> dict:
        agent = agent_repo.get_agent(db, agent_id)
        if not agent:
            raise AppError(f"Agent {agent_id} not found.", status_code=404, code="NOT_FOUND")
        agent.is_active = is_active
        db.commit()
        return agent_repo.get_agent_row(db, agent_id)


agent_service = AgentService()
