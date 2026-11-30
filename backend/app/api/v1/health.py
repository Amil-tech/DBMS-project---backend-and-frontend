from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict:
    """Verify PostgreSQL connectivity and realestate schema presence."""
    table_count = db.execute(
        text(
            """
            SELECT COUNT(*)
            FROM information_schema.tables
            WHERE table_schema = 'realestate' AND table_type = 'BASE TABLE';
            """
        )
    ).scalar_one()
    return {
        "status": "ok",
        "database": settings.DB_NAME,
        "schema": "realestate",
        "table_count": int(table_count),
    }
