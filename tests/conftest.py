"""Shared pytest fixtures for unit and integration tests."""

from collections.abc import AsyncGenerator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.engine import make_url

from app.core.config import get_settings
from app.infrastructure.database.base import Base
from app.infrastructure.database.session import get_db
from app.main import app
from app.core.rate_limit import _hits, _lock

settings = get_settings()

# Prefer explicit test DB; fall back to swapping path segment if present
_raw_url = settings.database_url
_parsed_url = make_url(_raw_url)
TEST_DATABASE_URL = (
    _raw_url
    if _parsed_url.database == "fittrack_test"
    else _parsed_url.set(database="fittrack_test").render_as_string(hide_password=False)
)


@pytest.fixture(autouse=True)
def reset_rate_limits() -> None:
    with _lock:
        _hits.clear()


@pytest_asyncio.fixture
async def engine():
    """Function-scoped engine so pytest-asyncio loop scopes stay consistent."""
    eng = create_async_engine(TEST_DATABASE_URL, echo=False)
    async with eng.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield eng
    async with eng.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await eng.dispose()


@pytest_asyncio.fixture
async def db_session(engine) -> AsyncGenerator[AsyncSession, None]:
    session_factory = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    async with session_factory() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as ac:
            yield ac
    finally:
        app.dependency_overrides.clear()
