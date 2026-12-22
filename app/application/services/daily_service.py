from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from app.domain.nutrition.daily import maintenance, nutrients
from app.domain.steps.estimate import distance_km_from_steps, calories_from_steps
from app.infrastructure.database.models.daily import DailyProfile, MealModel, StepLog
from app.schemas.daily import DailyReport, Profile, Reading


async def save_unique(db, model, key, values):
    stmt = insert(model).values(**key, **values)
    await db.execute(stmt.on_conflict_do_update(index_elements=list(key), set_=values))
    db.expire_all()


async def report(db, user_id, day):
    profile = await db.get(DailyProfile, user_id)
    p = Profile(**profile.settings) if profile else None
    row = await db.get(StepLog, (user_id, day))
    log = Reading.model_validate(row, from_attributes=True) if row else None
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
        activity_kcal=log.active_kcal
        if log and log.active_kcal is not None
        else calories_from_steps(steps=log.steps, weight_kg=p.weight)
        if log and p
        else None,
        distance=(
            log.distance_m / 1000
            if log.distance_m is not None
            else distance_km_from_steps(steps=log.steps, stride_cm=log.stride_cm)
        )
        if log
        else None,
    )
