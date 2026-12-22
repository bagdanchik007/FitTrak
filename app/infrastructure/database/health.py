from sqlalchemy import select

from app.infrastructure.database.models.daily import StepLog


class PlatformHistory:
    """A previous import establishes a source, never a live watch connection."""

    def __init__(self, db, source):
        self.db = db
        self.source = source
        self.name = {"healthkit": "Apple Health", "health_connect": "Health Connect"}[source]

    async def connected(self, user_id):
        return False

    async def measured_steps(self, user_id, day):
        return await self.db.scalar(
            select(StepLog.steps).where(
                StepLog.user_id == user_id, StepLog.day == day, StepLog.source == self.source
            )
        )


async def last_platform(db, user_id):
    source = await db.scalar(
        select(StepLog.source)
        .where(StepLog.user_id == user_id, StepLog.source.in_(["healthkit", "health_connect"]))
        .order_by(StepLog.synced_at.desc(), StepLog.day.desc())
        .limit(1)
    )
    return PlatformHistory(db, source) if source else None
