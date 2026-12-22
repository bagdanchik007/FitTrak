from sqlalchemy import select

from app.application.services.catalog_service import seed_catalog, visible
from app.domain.plan.program import schedule
from app.domain.plan.split import next_split_day
from app.infrastructure.database.models.exercise import ExerciseModel
from app.schemas.template import TemplateCreate, TemplateItemCreate


def suggest_next_day(last_focus: str | None = None) -> dict:
    focus = next_split_day(last_focus)
    return {"focus": focus, "label": focus.replace("_", " ").title()}


async def generate(db, user_id, options):
    await seed_catalog(db, user_id)
    exercises = (
        await db.scalars(select(ExerciseModel).where(visible(user_id)).order_by(ExerciseModel.name))
    ).all()
    return [
        TemplateCreate(
            name=f"{options.goal} · Tag {i + 1}/{options.days}",
            description=f"{options.level} · {options.days} Trainingstage pro Woche",
            items=[
                TemplateItemCreate(
                    exercise_id=key, target_sets=sets, target_reps=reps, sort_order=j
                )
                for j, (key, sets, reps) in enumerate(day)
            ],
        )
        for i, day in enumerate(schedule(options, exercises))
    ]
