from dataclasses import dataclass, field
from typing import Generator, Set

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings


engine = create_engine(
    settings.database_url,
    connect_args={"options": "-c search_path=realestate,public"},
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
    echo=False,
)

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)


@dataclass
class DBCapabilities:
    """Tracks optional DB views, functions, procedures, and triggers present in realestate schema."""

    views: Set[str] = field(default_factory=set)
    procs: Set[str] = field(default_factory=set)
    triggers: Set[str] = field(default_factory=set)
    inspected: bool = False


_capabilities = DBCapabilities()


def inspect_db_capabilities(db: Session) -> DBCapabilities:
    """Inspect pg_catalog once (read-only) to detect views/functions/procedures/triggers in realestate."""
    if _capabilities.inspected:
        return _capabilities

    view_rows = db.execute(
        text(
            """
            SELECT table_name
            FROM information_schema.views
            WHERE table_schema = 'realestate'
            """
        )
    ).scalars().all()
    proc_rows = db.execute(
        text(
            """
            SELECT p.proname
            FROM pg_proc p
            JOIN pg_namespace n ON n.oid = p.pronamespace
            WHERE n.nspname = 'realestate'
            """
        )
    ).scalars().all()
    trig_rows = db.execute(
        text(
            """
            SELECT trigger_name
            FROM information_schema.triggers
            WHERE trigger_schema = 'realestate'
            """
        )
    ).scalars().all()

    _capabilities.views = set(view_rows)
    _capabilities.procs = set(proc_rows)
    _capabilities.triggers = set(trig_rows)
    _capabilities.inspected = True
    return _capabilities


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a transactional SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
