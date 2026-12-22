from fastapi import APIRouter, Body, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm

from app.application.services.auth_service import AuthService
from app.core.dependencies import CurrentUserId, DbSession
from app.core.rate_limit import rate_limit
from app.infrastructure.repositories.user_repository import SQLAlchemyUserRepository
from app.schemas.user import PasswordChange, RefreshTokenRequest, Token, UserCreate, UserRead

router = APIRouter(prefix="/auth", tags=["Authentication"])


def get_auth_service(db: DbSession) -> AuthService:
    return AuthService(user_repo=SQLAlchemyUserRepository(db), db=db)


@router.post(
    "/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
)
async def register(
    data: UserCreate,
    service: AuthService = Depends(get_auth_service),
    _: None = Depends(rate_limit(max_requests=5, window_seconds=60)),
) -> UserRead:
    return await service.register(data)


@router.post(
    "/login",
    response_model=Token,
    summary="Login and receive access + refresh tokens",
)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    service: AuthService = Depends(get_auth_service),
    _: None = Depends(rate_limit(max_requests=20, window_seconds=60)),
) -> Token:
    return await service.login(email=form_data.username, password=form_data.password)


@router.post(
    "/refresh",
    response_model=Token,
    summary="Refresh access token using refresh token",
)
async def refresh_token(
    body: RefreshTokenRequest,
    service: AuthService = Depends(get_auth_service),
    _: None = Depends(rate_limit(max_requests=30, window_seconds=60)),
) -> Token:
    return await service.refresh(body.refresh_token)


@router.post(
    "/change-password",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Change password for current user",
)
async def change_password(
    body: PasswordChange,
    user_id: CurrentUserId,
    service: AuthService = Depends(get_auth_service),
    _: None = Depends(rate_limit(max_requests=10, window_seconds=60)),
) -> None:
    await service.change_password(user_id, body.current_password, body.new_password)


@router.post(
    "/logout", status_code=status.HTTP_204_NO_CONTENT, summary="Revoke the current refresh token"
)
async def logout(db: DbSession, body: RefreshTokenRequest | None = None) -> None:
    if body is not None:
        from app.application.services.refresh_token_service import revoke_refresh_token

        await revoke_refresh_token(db, body.refresh_token)


# change-password is rate-limited to reduce brute-force risk

# logout returns 204; tokens are client-discarded (stateless JWT)


@router.post("/logout-all", status_code=204)
async def logout_all_devices(user_id: CurrentUserId, db: DbSession) -> None:
    from app.application.services.refresh_token_service import revoke_all_for_user

    await revoke_all_for_user(db, user_id)


@router.post("/request-verification")
async def request_email_verification(
    user_id: CurrentUserId,
    db: DbSession,
) -> dict:
    """Issue a verification token (email delivery is application-configured)."""
    from sqlalchemy import select

    from app.application.services.email_verification_service import issue_and_deliver_verification
    from app.infrastructure.database.models.user import UserModel

    user = (await db.execute(select(UserModel).where(UserModel.id == user_id))).scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    result = await issue_and_deliver_verification(db, user_id, user.email)
    await db.commit()
    from app.core.config import get_settings

    settings = get_settings()
    dev_token = result.get("token") if settings.is_development and not settings.smtp_host else None
    return {"status": "issued", "token": dev_token, "delivery": result.get("delivery")}


@router.post("/verify-email")
async def verify_email(
    db: DbSession,
    token: str | None = None,
    code: str | None = Body(default=None, embed=True, max_length=64),
) -> dict:
    from app.application.services.email_verification_service import verify_email_token

    ok = await verify_email_token(db, code or token or "")
    if not ok:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    await db.commit()
    return {"status": "verified"}


@router.get("/verification-status")
async def verification_status(user_id: CurrentUserId, db: DbSession) -> dict[str, bool]:
    from sqlalchemy import select

    from app.infrastructure.database.models.user import UserModel

    verified = await db.scalar(
        select(UserModel.email_verified).where(
            UserModel.id == user_id, UserModel.deleted_at.is_(None)
        )
    )
    if verified is None:
        raise HTTPException(404, "Konto nicht gefunden")
    return {"verified": verified}
