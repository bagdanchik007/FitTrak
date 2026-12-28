from datetime import date
from uuid import UUID

from fastapi import APIRouter
from sqlalchemy import select

from app.application.services.daily_service import report
from app.application.services.meal_templates import describe, owned, snapshot
from app.core.dependencies import CurrentUserId, DbSession
from app.infrastructure.database.models.daily import MealModel, MealTemplate
from app.schemas.daily import DailyReport, FavoriteChange, SavedMealTemplate, TemplateInput

router = APIRouter(prefix="/meal-templates", tags=["Mahlzeitenvorlagen"])


@router.get("")
async def templates(user_id: CurrentUserId, db: DbSession) -> list[SavedMealTemplate]:
    rows = await db.scalars(
        select(MealTemplate)
        .where(MealTemplate.user_id == user_id)
        .order_by(MealTemplate.favorite.desc(), MealTemplate.created_at.desc())
    )
    return [describe(row) for row in rows]


@router.post("", status_code=201)
async def create(body: TemplateInput, user_id: CurrentUserId, db: DbSession) -> SavedMealTemplate:
    result = describe(await snapshot(db, user_id, body))
    await db.commit()
    return result


@router.patch("/{key}", status_code=204)
async def favorite(key: UUID, body: FavoriteChange, user_id: CurrentUserId, db: DbSession):
    row = await owned(db, user_id, key)
    row.favorite = body.favorite
    await db.commit()


@router.delete("/{key}", status_code=204)
async def remove(key: UUID, user_id: CurrentUserId, db: DbSession):
    await db.delete(await owned(db, user_id, key))
    await db.commit()


@router.post("/{key}/apply/{day}", status_code=201)
async def apply(key: UUID, day: date, user_id: CurrentUserId, db: DbSession) -> DailyReport:
    template = describe(await owned(db, user_id, key))
    db.add_all(
        [MealModel(user_id=user_id, day=day, **item.model_dump()) for item in template.items]
    )
    await db.flush()
    result = await report(db, user_id, day)
    await db.commit()
    return result
