from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select

from app.application.services.maintenance import cleanup
from app.infrastructure.database.models.chat import Chat
from app.infrastructure.database.models.refresh_token import RefreshTokenModel as Token
from app.infrastructure.database.models.user import UserModel as User


@pytest.mark.asyncio
async def test_cleanup_keeps_accounts_and_valid_tokens(db_session):
    db = db_session
    now = datetime.now(UTC)
    for name, days in [("expired", -1), ("valid", 1)]:
        expiry = now + timedelta(days=days)
        user = User(
            email=f"{name}@example.org",
            hashed_password="unused",
            email_verification_token=name,
            email_verification_token_expires_at=expiry,
        )
        db.add(user)
        await db.flush()
        db.add(
            Chat(
                user_id=user.id,
                title=name,
                version=1,
                messages=[],
                updated_at=expiry - timedelta(days=90),
            )
        )
        db.add(Token(user_id=user.id, token_hash=name, expires_at=expiry))
    await db.flush()
    await cleanup(db, now)
    await cleanup(db, now)
    assert list(await db.scalars(select(Chat.title))) == ["valid"]
    assert list(await db.scalars(select(Token.token_hash))) == ["valid"]
    assert list(await db.scalars(select(User.email_verification_token).order_by(User.email))) == [
        None,
        "valid",
    ]
