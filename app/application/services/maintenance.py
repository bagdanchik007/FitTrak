"""Bounded maintenance while the free web service is awake."""

import asyncio
import logging
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select, text, update

from app.infrastructure.database.models.chat import Chat
from app.infrastructure.database.models.refresh_token import RefreshTokenModel as Token
from app.infrastructure.database.models.user import UserModel as User
from app.infrastructure.database.session import AsyncSessionLocal

logger = logging.getLogger(__name__)


async def cleanup(db, now):
    if not await db.scalar(text("SELECT pg_try_advisory_xact_lock(4819021)")):
        return
    inactive = (
        select(Chat.id)
        .where(Chat.updated_at <= now - timedelta(days=90))
        .order_by(Chat.updated_at)
        .limit(500)
        .with_for_update(skip_locked=True)
    )
    await db.execute(
        delete(Chat).where(Chat.id.in_(inactive)).execution_options(synchronize_session=False)
    )
    expired = (
        select(Token.id).where(Token.expires_at <= now).limit(500).with_for_update(skip_locked=True)
    )
    await db.execute(
        delete(Token).where(Token.id.in_(expired)).execution_options(synchronize_session=False)
    )
    stale = (
        select(User.id)
        .where(User.email_verification_token_expires_at <= now)
        .limit(500)
        .with_for_update(skip_locked=True)
    )
    await db.execute(
        update(User)
        .where(User.id.in_(stale))
        .values(
            email_verification_token=None,
            email_verification_token_expires_at=None,
            updated_at=User.updated_at,
        )
        .execution_options(synchronize_session=False)
    )


async def maintenance_loop():
    while True:
        try:
            async with asyncio.timeout(30), AsyncSessionLocal.begin() as db:
                await cleanup(db, datetime.now(UTC))
        except Exception:
            logger.warning("FitTrack maintenance failed, retrying in one hour")
            await asyncio.sleep(3600)
        else:
            await asyncio.sleep(86400)
