from datetime import timedelta

from sqlalchemy import func, select

from app.infrastructure.database.models.water import WaterEntry, WaterSettings
from app.schemas.water import WaterReport


async def totals(db, user_id, start, end):
    rows = await db.execute(
        select(WaterEntry.day, func.sum(WaterEntry.ml))
        .where(WaterEntry.user_id == user_id, WaterEntry.day.between(start, end))
        .group_by(WaterEntry.day)
    )
    return dict(rows.all())


async def reminder_due(db, user_id, day):
    settings = await db.get(WaterSettings, user_id)
    amount = (await totals(db, user_id, day, day)).get(day, 0)
    if settings and settings.goal_ml:
        return amount < settings.goal_ml
    return amount == 0


async def report(db, user_id, day):
    settings = await db.get(WaterSettings, user_id)
    start = day - timedelta(days=6)
    amounts = await totals(db, user_id, start, day)
    entries = await db.scalars(
        select(WaterEntry)
        .where(WaterEntry.user_id == user_id, WaterEntry.day == day)
        .order_by(WaterEntry.created_at.desc(), WaterEntry.id)
    )
    return WaterReport(
        day=day,
        goal_ml=settings.goal_ml if settings else None,
        reminder_hour=settings.reminder_hour if settings else None,
        total_ml=amounts.get(day, 0),
        week={d: amounts.get(d, 0) for d in (start + timedelta(days=i) for i in range(7))},
        entries=entries.all(),
    )
