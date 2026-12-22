from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from app.domain.nutrition.daily import maintenance, nutrients
from app.domain.steps.estimate import distance_km_from_steps
from app.infrastructure.database.models.daily import DailyProfile, MealModel, StepLog
from app.schemas.daily import DailyReport, Profile, Steps


async def save_unique(db, model, key, values):
    stmt = insert(model).values(**key, **values)
    await db.execute(stmt.on_conflict_do_update(index_elements=list(key), set_=values))
    db.expire_all()


async def report(db, user_id, day):
    profile = await db.get(DailyProfile, user_id)
    p = Profile(**profile.settings) if profile else None
    row = await db.get(StepLog, (user_id, day))
    log = Steps.model_validate(row, from_attributes=True) if row else None
    meals = (
        await db.scalars(
            select(MealModel)
            .where(MealModel.user_id == user_id, MealModel.day == day)
            .order_by(MealModel.id)
        )
    ).all()
    totals = nutrients(meals)
    estimate = maintenance(p.weight, p.height, p.age, p.sex, p.activity) if p else None
    goal = (p.kcal or estimate) if p else None
    return DailyReport(
        profile=p,
        log=log,
        meals=meals,
        totals=totals,
        remaining=goal - totals["kcal"] if goal else None,
        estimate=estimate,
        distance=distance_km_from_steps(**log.model_dump()) if log else None,
    )
