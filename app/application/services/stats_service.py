"""Aggregated stats for dashboard-style endpoints."""

from uuid import UUID

from pydantic import BaseModel

from app.domain.progress.repositories import ProgressRepository
from app.domain.workout.repositories import WorkoutRepository


class DashboardStats(BaseModel):
    total_workouts: int
    total_sets: int
    total_volume_kg: float
    workouts_last_7_days: int


class StatsService:
    def __init__(
        self,
        progress_repo: ProgressRepository,
        workout_repo: WorkoutRepository,
    ) -> None:
        self._progress_repo = progress_repo
        self._workout_repo = workout_repo

    async def dashboard(self, user_id: UUID) -> DashboardStats:
        summary = await self._progress_repo.get_summary(user_id)
        from datetime import date, timedelta

        today = date.today()
        last_7 = await self._workout_repo.count_between(user_id, today - timedelta(days=6), today)
        return DashboardStats(
            total_workouts=summary.total_workouts,
            total_sets=summary.total_sets,
            total_volume_kg=summary.total_volume_kg,
            workouts_last_7_days=last_7,
        )


def empty_dashboard() -> dict:
    return {
        "total_workouts": 0,
        "total_volume_kg": 0.0,
        "active_goals": 0,
        "current_streak": 0,
    }
