from datetime import date
from uuid import UUID

from fastapi import APIRouter, HTTPException
from sqlalchemy import delete

from app.application.services.daily_service import report, save_unique
from app.core.dependencies import CurrentUserId, DbSession
from app.infrastructure.database.models.daily import DailyProfile, MealModel, StepLog
from app.schemas.daily import DailyReport, Meal, Profile, Steps

router = APIRouter(prefix="/daily", tags=["Tagesprotokoll"])


@router.get("/{day}")
async def daily(day: date, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    return await report(db, user_id, day)


@router.put("/{day}/profile")
async def goals(day: date, body: Profile, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    await save_unique(db, DailyProfile, dict(user_id=user_id), dict(settings=body.model_dump()))
    return await report(db, user_id, day)


@router.put("/{day}/steps")
async def steps(day: date, body: Steps, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    await save_unique(db, StepLog, dict(user_id=user_id, day=day), body.model_dump())
    return await report(db, user_id, day)


@router.post("/{day}/meals")
async def meal(day: date, body: Meal, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    db.add(MealModel(user_id=user_id, day=day, **body.model_dump()))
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
