from datetime import UTC, datetime
from uuid import UUID, uuid4

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.services.refresh_token_service import (
    rotate_refresh_token,
    store_refresh_token,
)
from app.core.config import get_settings
from app.core.messages import EMAIL_TAKEN, INVALID_CREDENTIALS
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_password,
)
from app.domain.user.entities import User
from app.domain.user.repositories import UserRepository
from app.schemas.user import Token, UserCreate, UserRead


class AuthService:
    def __init__(self, user_repo: UserRepository, db: AsyncSession | None = None) -> None:
        self._user_repo = user_repo
        self._db = db

    async def register(self, data: UserCreate) -> UserRead:
        existing = await self._user_repo.get_by_email(data.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=EMAIL_TAKEN,
            )

        user = User(
            id=uuid4(),
            email=data.email.lower(),
            hashed_password=get_password_hash(data.password),
            full_name=data.full_name,
            is_active=True,
            is_superuser=False,
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
        )
        created = await self._user_repo.create(user)
        return UserRead.model_validate(created)

    async def login(self, email: str, password: str, remember_me: bool = False) -> Token:
        user = await self._user_repo.get_by_email(email)
        if not user or not verify_password(password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=INVALID_CREDENTIALS,
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Inactive user",
            )

        # Update last login
        user.last_login_at = datetime.now(UTC)
        await self._user_repo.update(user)

        settings = get_settings()
        refresh_days = 30 if remember_me else settings.refresh_token_expire_days
        response = Token(
            access_token=create_access_token(subject=str(user.id)),
            refresh_token=create_refresh_token(subject=str(user.id)),
            access_expires_in=settings.access_token_expire_minutes * 60,
            refresh_expires_in=refresh_days * 24 * 3600,
        )
        if self._db is not None:
            await store_refresh_token(self._db, user.id, response.refresh_token, days=refresh_days)
        return response

    # Passwords are hashed with bcrypt via passlib before persistence

    async def refresh(self, refresh_token: str) -> Token:
        payload = decode_token(refresh_token)
        if payload is None or payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token",
                headers={"WWW-Authenticate": "Bearer"},
            )
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token",
            )
        try:
            parsed_user_id = UUID(user_id)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token",
                headers={"WWW-Authenticate": "Bearer"},
            ) from exc
        user = await self._user_repo.get_by_id(parsed_user_id)
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or inactive",
            )
        if self._db is None:
            raise RuntimeError("Refresh-token rotation requires a database session")
        settings = get_settings()
        next_refresh = create_refresh_token(subject=str(user.id))
        rotated_user_id = await rotate_refresh_token(self._db, refresh_token, next_refresh)
        if rotated_user_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token is revoked, expired, or unknown",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return Token(
            access_token=create_access_token(subject=str(user.id)),
            refresh_token=next_refresh,
            access_expires_in=settings.access_token_expire_minutes * 60,
            refresh_expires_in=settings.refresh_token_expire_days * 24 * 3600,
        )

    async def change_password(self, user_id, current_password: str, new_password: str) -> None:
        user = await self._user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        if not verify_password(current_password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect",
            )
        user.hashed_password = get_password_hash(new_password)
        await self._user_repo.update(user)
