"""AI coaching endpoints (rule-based by default)."""

from datetime import date

from fastapi import APIRouter
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from app.application.services.ai_coach_service import (
    answer_coach,
    build_workout_suggestion,
    personal_insights,
)
from app.core.dependencies import CurrentUserId, DbSession
from app.infrastructure.database.models.workout import WorkoutModel
from app.schemas.coach import CoachAnswer, Insights

router = APIRouter(prefix="/ai", tags=["AI Coach"])


class SuggestBody(BaseModel):
    recent_focuses: list[str] = Field(default_factory=list)
    experience: str = "intermediate"
    focus: str | None = None
    use_history: bool = True


class CoachBody(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    external: bool = False
    message: str = Field(..., min_length=1, max_length=2000)


@router.post("/suggest-workout")
async def suggest_workout(
    body: SuggestBody,
    user_id: CurrentUserId,
    db: DbSession,
) -> dict:
    """Suggest a session; optionally rotate away from recent workout titles."""
    titles: list[str] = []
    if body.use_history:
        stmt = (
            select(WorkoutModel.title)
            .where(
                WorkoutModel.user_id == user_id,
                WorkoutModel.deleted_at.is_(None),
                WorkoutModel.performed_at <= date.today(),
            )
            .order_by(WorkoutModel.performed_at.desc())
            .limit(10)
        )
        rows = (await db.execute(stmt)).scalars().all()
        titles = [str(t) for t in rows if t]
    return build_workout_suggestion(
        recent_focuses=body.recent_focuses,
        recent_titles=titles or None,
        experience=body.experience,
        focus=body.focus,
    )


@router.post("/coach")
async def coach(body: CoachBody, user_id: CurrentUserId, db: DbSession) -> CoachAnswer:
    insights = await personal_insights(db, user_id)
    return CoachAnswer(
        **await run_in_threadpool(answer_coach, body.message, insights, body.external)
    )


@router.get("/insights")
async def insights(user_id: CurrentUserId, db: DbSession) -> Insights:
    return await personal_insights(db, user_id)
