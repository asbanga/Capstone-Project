from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy.engine import Engine
from sqlmodel import Session, create_engine

from app.config import settings


@lru_cache
def get_engine() -> Engine:
    # Created on first use, so the app and tests that don't touch the DB start without one.
    url = settings.database_url.get_secret_value()
    if not url:
        raise RuntimeError("DATABASE_URL is not set. Copy .env.example to .env.")
    return create_engine(url, pool_pre_ping=True)


def get_session() -> Iterator[Session]:
    # FastAPI dependency: `session: Session = Depends(get_session)`
    with Session(get_engine()) as session:
        yield session
