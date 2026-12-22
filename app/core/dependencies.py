"""FastAPI dependencies: DB session, current user, rate limit."""

from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import decode_token
from app.infrastructure.database.models.user import UserModel
from app.infrastructure.database.session import get_db

settings = get_settings()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.api_v1_prefix}/auth/login")


async def get_current_user_id(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> UUID:
    """Extract and validate the current user ID from the JWT access token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = decode_token(token)
    if payload is None:
        raise credentials_exception from None

    if payload.get("type") != "access":
        raise credentials_exception from None

    user_id: str | None = payload.get("sub")
    if user_id is None:
        raise credentials_exception from None

    try:
        uid = UUID(user_id)
    except ValueError:
        raise credentials_exception from None
    if not await db.scalar(
        select(UserModel.id).where(
            UserModel.id == uid, UserModel.is_active, UserModel.deleted_at.is_(None)
        )
    ):
        raise credentials_exception
    return uid


# Type aliases for cleaner dependency injection
CurrentUserId = Annotated[UUID, Depends(get_current_user_id)]
DbSession = Annotated[AsyncSession, Depends(get_db)]

# Prefer using the type aliases CurrentUserId and DbSession in routers
