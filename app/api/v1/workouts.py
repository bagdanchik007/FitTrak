from datetime import UTC, date
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import PlainTextResponse
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.application.services.catalog_service import visible
from app.core.dependencies import CurrentUserId, DbSession
from app.core.limits import MAX_PAGE_SIZE, MAX_SETS_PER_WORKOUT
from app.core.messages import EXERCISE_NOT_FOUND, WORKOUT_NOT_FOUND
from app.domain.workout.services import calculate_session_volume
from app.domain.workout.title import normalize_workout_title
from app.infrastructure.database.models.exercise import ExerciseModel
from app.infrastructure.database.models.workout import WorkoutModel, WorkoutSetModel
from app.schemas.workout import WorkoutCreate, WorkoutRead, WorkoutSetCreate, WorkoutUpdate

router = APIRouter(prefix="/workouts", tags=["Workouts"])


def _with_volume(workout) -> WorkoutRead:
    data = WorkoutRead.model_validate(workout)
    data.total_volume_kg = calculate_session_volume(data.sets)
    return data


@router.post(
    "",
    response_model=WorkoutRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new workout with sets",
)
async def create_workout(
    data: WorkoutCreate,
    user_id: CurrentUserId,
    db: DbSession,
) -> WorkoutRead:
    if len(data.sets) > MAX_SETS_PER_WORKOUT:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"A workout may contain at most {MAX_SETS_PER_WORKOUT} sets",
        )
    exercise_ids = {item.exercise_id for item in data.sets}
    if exercise_ids:
        available = await db.execute(
            select(ExerciseModel.id).where(
                ExerciseModel.id.in_(exercise_ids),
                ExerciseModel.deleted_at.is_(None),
                (ExerciseModel.created_by.is_(None) | (ExerciseModel.created_by == user_id)),
            )
        )
        if set(available.scalars().all()) != exercise_ids:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=EXERCISE_NOT_FOUND)
    workout = WorkoutModel(
        id=uuid4(),
        user_id=user_id,
        title=normalize_workout_title(data.title),
        notes=data.notes,
        performed_at=data.performed_at,
        duration_minutes=data.duration_minutes,
    )
    db.add(workout)
    await db.flush()

    for set_data in data.sets:
        workout_set = WorkoutSetModel(
            id=uuid4(),
            workout_id=workout.id,
            exercise_id=set_data.exercise_id,
            set_number=set_data.set_number,
            reps=set_data.reps,
            weight_kg=set_data.weight_kg,
            assistance_kg=set_data.assistance_kg,
            body_load_kg=set_data.body_load_kg,
            rpe=set_data.rpe,
            notes=set_data.notes,
        )
        db.add(workout_set)

    await db.flush()
    await db.refresh(workout)

    # Reload with sets
    stmt = (
        select(WorkoutModel)
        .options(selectinload(WorkoutModel.sets))
        .where(WorkoutModel.id == workout.id)
    )
    result = await db.execute(stmt)
    workout = result.scalar_one()
    return _with_volume(workout)


@router.get(
    "",
    response_model=list[WorkoutRead],
    summary="List my workouts",
)
async def list_workouts(
    user_id: CurrentUserId,
    db: DbSession,
    skip: int = 0,
    limit: int = 20,
    search: str | None = None,
    from_date: date | None = None,
    to_date: date | None = None,
) -> list[WorkoutRead]:
    stmt = (
        select(WorkoutModel)
        .options(selectinload(WorkoutModel.sets))
        .where(
            WorkoutModel.user_id == user_id,
            WorkoutModel.deleted_at.is_(None),
        )
    )
    if search:
        stmt = stmt.where(WorkoutModel.title.ilike(f"%{search}%"))
    if from_date:
        stmt = stmt.where(WorkoutModel.performed_at >= from_date)
    if to_date:
        stmt = stmt.where(WorkoutModel.performed_at <= to_date)
    stmt = (
        stmt.order_by(
            WorkoutModel.performed_at.desc(), WorkoutModel.created_at.desc(), WorkoutModel.id
        )
        .offset(skip)
        .limit(min(limit, MAX_PAGE_SIZE))
    )
    result = await db.execute(stmt)
    workouts = result.scalars().all()
    return [_with_volume(w) for w in workouts]


@router.get(
    "/{workout_id:uuid}",
    response_model=WorkoutRead,
    summary="Get a single workout",
)
async def get_workout(
    workout_id: UUID,
    user_id: CurrentUserId,
    db: DbSession,
) -> WorkoutRead:
    stmt = (
        select(WorkoutModel)
        .options(selectinload(WorkoutModel.sets))
        .where(
            WorkoutModel.id == workout_id,
            WorkoutModel.user_id == user_id,
            WorkoutModel.deleted_at.is_(None),
        )
    )
    result = await db.execute(stmt)
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=WORKOUT_NOT_FOUND)
    return _with_volume(workout)


@router.delete(
    "/{workout_id:uuid}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Soft-delete a workout",
)
async def delete_workout(
    workout_id: UUID,
    user_id: CurrentUserId,
    db: DbSession,
) -> None:
    from datetime import datetime

    stmt = select(WorkoutModel).where(
        WorkoutModel.id == workout_id,
        WorkoutModel.user_id == user_id,
        WorkoutModel.deleted_at.is_(None),
    )
    result = await db.execute(stmt)
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=WORKOUT_NOT_FOUND)
    workout.deleted_at = datetime.now(UTC)
    await db.flush()


@router.patch(
    "/{workout_id:uuid}",
    response_model=WorkoutRead,
    summary="Update workout metadata",
)
async def update_workout(
    workout_id: UUID,
    data: WorkoutUpdate,
    user_id: CurrentUserId,
    db: DbSession,
) -> WorkoutRead:
    stmt = (
        select(WorkoutModel)
        .options(selectinload(WorkoutModel.sets))
        .where(
            WorkoutModel.id == workout_id,
            WorkoutModel.user_id == user_id,
            WorkoutModel.deleted_at.is_(None),
        )
    )
    result = await db.execute(stmt)
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=WORKOUT_NOT_FOUND)
    if data.title is not None:
        workout.title = data.title
    if data.notes is not None:
        workout.notes = data.notes
    if data.performed_at is not None:
        workout.performed_at = data.performed_at
    if "duration_minutes" in data.model_fields_set:
        workout.duration_minutes = data.duration_minutes
    await db.flush()
    await db.refresh(workout)
    return _with_volume(workout)


# Pagination uses skip/limit; total count can be added similarly to exercises


@router.get(
    "/export/csv",
    summary="Export my workouts as CSV",
    response_class=PlainTextResponse,
)
async def export_workouts_csv(
    user_id: CurrentUserId,
    db: DbSession,
) -> PlainTextResponse:
    stmt = (
        select(WorkoutModel)
        .options(selectinload(WorkoutModel.sets))
        .where(
            WorkoutModel.user_id == user_id,
            WorkoutModel.deleted_at.is_(None),
        )
        .order_by(WorkoutModel.performed_at.desc())
        .limit(500)
    )
    result = await db.execute(stmt)
    workouts = result.scalars().all()
    # summary-level export (one row per workout)
    lines = ["date,title,duration_minutes,sets_count,total_volume_kg"]
    for w in workouts:
        vol = 0.0
        for s in w.sets or []:
            if s.weight_kg is not None and s.reps is not None:
                vol += s.weight_kg * s.reps
        lines.append(
            f"{w.performed_at},{w.title.replace(',', ' ')},{w.duration_minutes or ''},{len(w.sets or [])},{round(vol, 2)}"
        )
    return PlainTextResponse(
        "\n".join(lines),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="workouts.csv"'},
    )


@router.get("/{workout_id}/metrics")
async def workout_metrics(workout_id: UUID, user_id: CurrentUserId, db: DbSession) -> dict:
    from app.application.services.workout_metrics_service import session_metrics

    stmt = (
        select(WorkoutModel)
        .options(selectinload(WorkoutModel.sets))
        .where(
            WorkoutModel.id == workout_id,
            WorkoutModel.user_id == user_id,
            WorkoutModel.deleted_at.is_(None),
        )
    )
    workout = (await db.execute(stmt)).scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=404, detail=WORKOUT_NOT_FOUND)
    return session_metrics(workout.sets or [], workout.duration_minutes)


@router.get("/count")
async def workouts_count(user_id: CurrentUserId, db: DbSession) -> dict[str, int]:

    stmt = (
        select(func.count())
        .select_from(WorkoutModel)
        .where(WorkoutModel.user_id == user_id, WorkoutModel.deleted_at.is_(None))
    )
    total = (await db.execute(stmt)).scalar_one()
    return {"count": int(total)}


@router.get("/rest-suggestion")
async def rest_suggestion_endpoint(
    reps: int | None = None,
    weight_kg: float | None = None,
) -> dict:
    """Heuristic rest guidance; does not persist data."""
    from app.application.services.rest_service import rest_suggestion

    return rest_suggestion(reps, weight_kg)


@router.post("/{workout_id:uuid}/sets", status_code=204)
async def append_set(
    workout_id: UUID, data: WorkoutSetCreate, user_id: CurrentUserId, db: DbSession
) -> None:
    workout = await db.scalar(
        select(WorkoutModel)
        .where(
            WorkoutModel.id == workout_id,
            WorkoutModel.user_id == user_id,
            WorkoutModel.deleted_at.is_(None),
        )
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not workout:
        raise HTTPException(404, WORKOUT_NOT_FOUND)
    if not await db.scalar(
        select(ExerciseModel.id).where(ExerciseModel.id == data.exercise_id, visible(user_id))
    ):
        raise HTTPException(404, EXERCISE_NOT_FOUND)
    if (
        data.set_number != max((s.set_number for s in workout.sets), default=0) + 1
        or len(workout.sets) >= MAX_SETS_PER_WORKOUT
    ):
        raise HTTPException(409, "Training geändert oder voll.")
    db.add(WorkoutSetModel(workout_id=workout_id, **data.model_dump()))
    await db.flush()
