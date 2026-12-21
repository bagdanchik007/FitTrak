"""Weekly training summary."""

from datetime import date, timedelta

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.application.services.summary_service import build_weekly_totals, goal_for_week
from app.core.dependencies import CurrentUserId, DbSession
from app.domain.summary.services import SessionStats, frequency_band
from app.domain.workout.services import calculate_session_volume
from app.infrastructure.database.models.workout import WorkoutModel
from app.schemas.summary import WeeklySummary

router = APIRouter(prefix="/summary", tags=["Summary"])


@router.get("/weekly", response_model=WeeklySummary)
async def weekly_summary(user_id: CurrentUserId, db: DbSession) -> WeeklySummary:
    to_d = date.today()
    from_d = to_d - timedelta(days=6)
    stmt = (
        select(WorkoutModel)
        .options(selectinload(WorkoutModel.sets))
        .where(
            WorkoutModel.user_id == user_id,
            WorkoutModel.deleted_at.is_(None),
            WorkoutModel.performed_at >= from_d,
            WorkoutModel.performed_at <= to_d,
        )
    )
    workouts = (await db.execute(stmt)).scalars().all()
    parts: list[SessionStats] = []
    for w in workouts:
        sets = len(w.sets)
        volume = calculate_session_volume(w.sets)
        parts.append(
            SessionStats(
                sets=sets,
                volume_kg=volume,
                duration_minutes=w.duration_minutes or 0,
            )
        )
    totals = build_weekly_totals(parts, workout_count=len(workouts))
    return WeeklySummary(
        from_date=from_d,
        to_date=to_d,
        workouts=totals["workouts"],
        total_sets=totals["total_sets"],
        total_volume_kg=totals["total_volume_kg"],
        total_duration_minutes=totals["total_duration_minutes"],
    )


@router.get("/weekly-goal")
async def weekly_goal_progress(user_id: CurrentUserId, db: DbSession) -> dict:
    return await goal_for_week(db, user_id)


@router.get("/training-days")
async def training_days(user_id: CurrentUserId, db: DbSession, days: int = 7) -> dict:
    from datetime import date, timedelta

    from sqlalchemy import func

    days = max(1, min(days, 90))
    from_d = date.today() - timedelta(days=days - 1)
    stmt = select(func.count(func.distinct(WorkoutModel.performed_at))).where(
        WorkoutModel.user_id == user_id,
        WorkoutModel.deleted_at.is_(None),
        WorkoutModel.performed_at >= from_d,
        WorkoutModel.performed_at <= date.today(),
    )
    count = int((await db.execute(stmt)).scalar_one())
    return {
        "window_days": days,
        "training_days": count,
        "frequency_band": frequency_band(count, days),
    }


@router.get("/volume-trend")
async def volume_trend(user_id: CurrentUserId, db: DbSession) -> dict:
    """Compare last 7 days volume to the previous 7 days."""
    from datetime import date, timedelta

    from sqlalchemy import select

    from app.application.services.volume_trend_service import trend_direction, volume_trend_pct

    today = date.today()
    cur_from = today - timedelta(days=6)
    prev_from = today - timedelta(days=13)
    prev_to = today - timedelta(days=7)

    async def window_volume(start, end) -> float:
        stmt = (
            select(WorkoutModel)
            .options(selectinload(WorkoutModel.sets))
            .where(
                WorkoutModel.user_id == user_id,
                WorkoutModel.deleted_at.is_(None),
                WorkoutModel.performed_at >= start,
                WorkoutModel.performed_at <= end,
            )
        )
        rows = (await db.execute(stmt)).scalars().all()
        return round(sum(calculate_session_volume(w.sets) for w in rows), 2)

    current = await window_volume(cur_from, today)
    previous = await window_volume(prev_from, prev_to)
    pct = volume_trend_pct(current, previous)
    return {
        "current_7d_volume_kg": current,
        "previous_7d_volume_kg": previous,
        "change_pct": pct,
        "direction": trend_direction(pct),
    }
