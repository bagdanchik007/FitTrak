from datetime import date

from sqlalchemy import select

from app.application.services.catalog_service import visible
from app.infrastructure.database.models.exercise import ExerciseModel as Exercise
from app.infrastructure.database.models.workout import (
    WorkoutModel as Workout,
)
from app.infrastructure.database.models.workout import (
    WorkoutSetModel as Set,
)


async def completed_sets(db, user_id, start=None):
    stmt = (
        select(
            Workout.performed_at,
            Workout.id.label("workout_id"),
            Set.exercise_id,
            Set.weight_kg,
            Set.body_load_kg,
            Set.assistance_kg,
            Exercise.target_map,
            Set.reps,
            Set.rpe,
            Exercise.guide_key,
            Exercise.equipment,
            Exercise.name,
            Exercise.muscle_group,
        )
        .select_from(Workout)
        .join(Set, Set.workout_id == Workout.id)
        .join(Exercise, Set.exercise_id == Exercise.id)
        .where(
            Workout.user_id == user_id,
            Workout.deleted_at.is_(None),
            Workout.performed_at <= date.today(),
            Set.reps > 0,
            visible(user_id),
        )
    )
    if start:
        stmt = stmt.where(Workout.performed_at >= start)
    return (await db.execute(stmt.order_by(Workout.performed_at))).all()
