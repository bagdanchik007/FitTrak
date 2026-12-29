from datetime import UTC, date, datetime, timedelta
from uuid import UUID, uuid5

from fastapi import APIRouter, HTTPException
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert

from app.application.services.daily_service import report, save_unique
from app.application.services.food_service import by_id
from app.core.dependencies import CurrentUserId, DbSession
from app.domain.nutrition.foods import portion
from app.infrastructure.database.models.daily import DailyProfile, MealModel, StepLog
from app.schemas.daily import DailyReport, ImportSteps, MealInput, Profile, Steps
from app.schemas.food import Portion

router = APIRouter(prefix="/daily", tags=["Tagesprotokoll"])


@router.get("/{day}")
async def daily(day: date, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    return await report(db, user_id, day)


@router.delete("/sync/steps", status_code=204)
async def remove_imports(user_id: CurrentUserId, db: DbSession):
    await db.execute(delete(StepLog).where(StepLog.user_id == user_id, StepLog.source != "manual"))


@router.post("/sync/steps")
async def import_steps(body: list[ImportSteps], user_id: CurrentUserId, db: DbSession):
    now = datetime.now(UTC)
    if not 1 <= len(body) <= 31 or len({x.day for x in body}) != len(body):
        raise HTTPException(422, "Ungültige Tagesserie")
    updated = 0
    for x in sorted(body, key=lambda v: v.day):
        if x.observed_at > now + timedelta(minutes=5) or x.day > x.observed_at.date() + timedelta(
            days=1
        ):
            raise HTTPException(422, "Ungültiger Messzeitpunkt")
        stmt = insert(StepLog).values(user_id=user_id, **x.model_dump(), synced_at=now)
        values = {
            k: stmt.excluded[k]
            for k in (
                "steps",
                "stride_cm",
                "source",
                "observed_at",
                "synced_at",
                "distance_m",
                "active_kcal",
            )
        }
        result = await db.execute(
            stmt.on_conflict_do_update(
                index_elements=["user_id", "day"],
                set_=values,
                where=(StepLog.source != "manual")
                & (StepLog.observed_at < x.observed_at)
                & ((StepLog.source == "pedometer") | (x.source != "pedometer")),
            )
        )
        updated += result.rowcount
    return {"updated": updated}


@router.get("/{day}/activity")
async def stats(day: date, user_id: CurrentUserId, db: DbSession):
    starts = {
        "day": day,
        "week": day - timedelta(days=day.weekday()),
        "month": day.replace(day=1),
        "year": day.replace(month=1, day=1),
    }
    rows = (
        await db.execute(
            select(StepLog.day, StepLog.steps).where(
                StepLog.user_id == user_id, StepLog.day.between(min(starts.values()), day)
            )
        )
    ).all()
    return {
        period: {
            "steps": sum(n for d, n in rows if d >= start),
            "days": sum(d >= start for d, _ in rows),
        }
        for period, start in starts.items()
    }


@router.put("/{day}/profile")
async def goals(day: date, body: Profile, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    await save_unique(db, DailyProfile, {"user_id": user_id}, {"settings": body.model_dump()})
    return await report(db, user_id, day)


@router.put("/{day}/steps")
async def steps(day: date, body: Steps, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    await save_unique(
        db,
        StepLog,
        {"user_id": user_id, "day": day},
        {
            **body.model_dump(),
            "source": "manual",
            "observed_at": None,
            "synced_at": None,
            "distance_m": None,
            "active_kcal": None,
        },
    )
    return await report(db, user_id, day)


@router.post("/{day}/meals")
async def meal(
    day: date, body: Portion | MealInput, user_id: CurrentUserId, db: DbSession
) -> DailyReport:
    if isinstance(body, Portion):
        food = await by_id(db, body.food_id)
        if food.version != body.version:
            raise HTTPException(409, "Produkt aktualisiert")
        try:
            values = portion(food, body).model_dump()
        except ValueError as exc:
            raise HTTPException(422, "Portion nicht verwendbar") from exc
        values.update(body.model_dump(exclude={"meal_type", "version", "confirmed"}))
    else:
        values = body.model_dump(exclude={"submission_id"})
        if body.submission_id:
            entry_id = uuid5(user_id, f"meal:{day}:{body.submission_id}")
            await db.execute(
                insert(MealModel)
                .values(id=entry_id, user_id=user_id, day=day, **values)
                .on_conflict_do_nothing(index_elements=["id"])
            )
            return await report(db, user_id, day)
    db.add(MealModel(user_id=user_id, day=day, **values))
    await db.flush()
    return await report(db, user_id, day)


@router.delete("/{day}/meals/{meal_id}")
async def remove(day: date, meal_id: UUID, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    result = await db.execute(
        delete(MealModel).where(
            MealModel.id == meal_id, MealModel.user_id == user_id, MealModel.day == day
        )
    )
    if not result.rowcount:
        raise HTTPException(404, "Eintrag nicht gefunden")
    return await report(db, user_id, day)
