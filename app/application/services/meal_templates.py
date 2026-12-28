from fastapi import HTTPException
from sqlalchemy import select

from app.domain.nutrition.daily import nutrients
from app.infrastructure.database.models.daily import MealModel, MealTemplate
from app.schemas.daily import SavedMealTemplate, TemplateMeal


def describe(row):
    items = [TemplateMeal.model_validate(item) for item in row.items]
    return SavedMealTemplate(
        id=row.id, name=row.name, favorite=row.favorite, items=items, totals=nutrients(items)
    )


async def owned(db, user_id, key):
    row = await db.scalar(
        select(MealTemplate).where(MealTemplate.user_id == user_id, MealTemplate.id == key)
    )
    if row is None:
        raise HTTPException(404, "Vorlage nicht gefunden")
    return row


async def snapshot(db, user_id, body):
    rows = await db.scalars(
        select(MealModel).where(
            MealModel.user_id == user_id, MealModel.day == body.day, MealModel.id.in_(body.meal_ids)
        )
    )
    meals = {m.id: m for m in rows}
    if len(meals) != len(body.meal_ids):
        raise HTTPException(422, "Wähle unterschiedliche Einträge desselben Tages.")
    items = [
        TemplateMeal.model_validate(meals[key]).model_dump(mode="json") for key in body.meal_ids
    ]
    row = MealTemplate(user_id=user_id, name=body.name, favorite=body.favorite, items=items)
    db.add(row)
    await db.flush()
    return row
