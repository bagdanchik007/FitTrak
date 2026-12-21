"""Weekly summary application helpers."""

from datetime import date, timedelta

from sqlalchemy import func, select

from app.application.services.weekly_goal_service import weekly_goal_status
from app.infrastructure.database.models.preference import UserPreferenceModel
from app.infrastructure.database.models.workout import WorkoutModel


from app.domain.summary.services import (
    SessionStats,
    average_volume_per_workout,
    merge_session_stats,
)


def build_weekly_totals(parts: list[SessionStats], workout_count: int) -> dict:
    merged = merge_session_stats(parts)
    return {
        "workouts": workout_count,
        "total_sets": merged.sets,
        "total_volume_kg": merged.volume_kg,
        "total_duration_minutes": merged.duration_minutes,
        "avg_volume_per_workout": average_volume_per_workout(merged.volume_kg, workout_count),
    }


async def goal_for_week(db, user_id):
    to_d = date.today()
    from_d = to_d - timedelta(days=6)
    count_stmt = (
        select(func.count())
        .select_from(WorkoutModel)
        .where(
            WorkoutModel.user_id == user_id,
            WorkoutModel.deleted_at.is_(None),
            WorkoutModel.performed_at >= from_d,
            WorkoutModel.performed_at <= to_d,
        )
    )
    done = int((await db.execute(count_stmt)).scalar_one())
    pref_stmt = select(UserPreferenceModel).where(UserPreferenceModel.user_id == user_id)
    pref = (await db.execute(pref_stmt)).scalar_one_or_none()
    goal = pref.weekly_goal_workouts if pref else 3
    return weekly_goal_status(done, goal, from_date=from_d, to_date=to_d)
