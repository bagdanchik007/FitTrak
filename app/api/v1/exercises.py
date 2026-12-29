from datetime import UTC
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select

from app.application.services.catalog_service import seed_catalog, visible
from app.core.dependencies import CurrentUserId, DbSession
from app.core.limits import MAX_PAGE_SIZE
from app.core.messages import EXERCISE_NOT_FOUND
from app.domain.exercise.services import normalize_exercise_name
from app.infrastructure.database.models.exercise import ExerciseModel
from app.schemas.common import PaginatedResponse
from app.schemas.exercise import ExerciseCreate, ExerciseRead, ExerciseUpdate

router = APIRouter(prefix="/exercises", tags=["Exercises"])


@router.post(
    "",
    response_model=ExerciseRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new exercise",
)
async def create_exercise(
    data: ExerciseCreate,
    user_id: CurrentUserId,
    db: DbSession,
) -> ExerciseRead:
    exercise = ExerciseModel(
        id=uuid4(),
        name=normalize_exercise_name(data.name),
        description=data.description,
        target_map=data.target_map.model_dump() if data.target_map else None,
        muscle_group=data.muscle_group,
        equipment=data.equipment,
        created_by=user_id,
    )
    db.add(exercise)
    await db.flush()
    await db.refresh(exercise)
    return ExerciseRead.model_validate(exercise)


@router.get(
    "",
    response_model=PaginatedResponse[ExerciseRead],
    summary="List all exercises",
)
async def list_exercises(
    db: DbSession,
    user_id: CurrentUserId,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=MAX_PAGE_SIZE),
    muscle_group: str | None = None,
    search: str | None = None,
    equipment: str | None = None,
    sort_by: str = "name",
    order: str = "asc",
) -> PaginatedResponse[ExerciseRead]:
    filters = [visible(user_id)]
    if search:
        filters.append(ExerciseModel.name.icontains(search.strip(), autoescape=True))
    for column, value in (
        (ExerciseModel.muscle_group, muscle_group),
        (ExerciseModel.equipment, equipment),
    ):
        if value:
            filters.append(func.lower(column) == value.strip().lower())
    stmt = (
        select(ExerciseModel)
        .where(*filters)
        .offset(skip)
        .limit(min(limit, MAX_PAGE_SIZE))
        .order_by(
            (ExerciseModel.created_at.desc() if order == "desc" else ExerciseModel.created_at.asc())
            if sort_by == "created_at"
            else (ExerciseModel.name.desc() if order == "desc" else ExerciseModel.name.asc()),
            ExerciseModel.id,
        )
    )
    result = await db.execute(stmt)
    total_result = await db.execute(select(func.count()).select_from(ExerciseModel).where(*filters))
    total = total_result.scalar() or 0
    exercises = result.scalars().all()
    items = [ExerciseRead.model_validate(e) for e in exercises]
    return PaginatedResponse(items=items, total=total, skip=skip, limit=limit)


@router.get(
    "/{exercise_id:uuid}",
    response_model=ExerciseRead,
    summary="Get a single exercise",
)
async def get_exercise(
    user_id: CurrentUserId,
    exercise_id: UUID,
    db: DbSession,
) -> ExerciseRead:
    stmt = select(ExerciseModel).where(
        ExerciseModel.id == exercise_id,
        visible(user_id),
    )
    result = await db.execute(stmt)
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=EXERCISE_NOT_FOUND)
    return ExerciseRead.model_validate(exercise)


@router.delete(
    "/{exercise_id:uuid}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Soft-delete an exercise",
)
async def delete_exercise(
    exercise_id: UUID,
    user_id: CurrentUserId,
    db: DbSession,
) -> None:
    from datetime import datetime

    from app.infrastructure.database.models.workout import WorkoutSetModel

    stmt = select(ExerciseModel).where(
        ExerciseModel.id == exercise_id,
        ExerciseModel.deleted_at.is_(None),
        ExerciseModel.created_by == user_id,
    )
    result = await db.execute(stmt)
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=EXERCISE_NOT_FOUND)
    if exercise.created_by is not None and exercise.created_by != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    used = await db.execute(
        select(func.count())
        .select_from(WorkoutSetModel)
        .where(WorkoutSetModel.exercise_id == exercise_id)
    )
    from sqlalchemy import delete

    from app.infrastructure.database.models.favorite import ExerciseFavoriteModel
    from app.infrastructure.database.models.template import (
        WorkoutTemplateItemModel,
        WorkoutTemplateModel,
    )

    planned = await db.scalar(
        select(WorkoutTemplateItemModel.id)
        .join(WorkoutTemplateModel)
        .where(
            WorkoutTemplateItemModel.exercise_id == exercise_id,
            WorkoutTemplateModel.deleted_at.is_(None),
        )
    )
    if planned or (used.scalar() or 0) > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Exercise is referenced in workout sets and cannot be deleted",
        )
    await db.execute(
        delete(ExerciseFavoriteModel).where(
            ExerciseFavoriteModel.user_id == user_id,
            ExerciseFavoriteModel.exercise_id == exercise_id,
        )
    )
    exercise.deleted_at = datetime.now(UTC)
    await db.flush()


@router.patch(
    "/{exercise_id:uuid}",
    response_model=ExerciseRead,
    summary="Update an exercise",
)
async def update_exercise(
    exercise_id: UUID,
    data: ExerciseUpdate,
    user_id: CurrentUserId,
    db: DbSession,
) -> ExerciseRead:
    stmt = select(ExerciseModel).where(
        ExerciseModel.id == exercise_id,
        ExerciseModel.deleted_at.is_(None),
        ExerciseModel.created_by == user_id,
    )
    result = await db.execute(stmt)
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=EXERCISE_NOT_FOUND)
    if any(
        getattr(data, k) is not None and getattr(data, k) != getattr(exercise, k)
        for k in ("name", "equipment", "muscle_group")
    ):
        exercise.guide_key = None
    if "target_map" in data.model_fields_set:
        exercise.target_map = data.target_map.model_dump() if data.target_map else None
        if data.target_map:
            exercise.guide_key = None
    if data.name is not None:
        exercise.name = data.name
    if data.description is not None:
        exercise.description = data.description
    if data.muscle_group is not None:
        exercise.muscle_group = data.muscle_group
    if data.equipment is not None:
        exercise.equipment = data.equipment
    await db.flush()
    await db.refresh(exercise)
    return ExerciseRead.model_validate(exercise)


@router.post(
    "/seed-defaults",
    response_model=list[ExerciseRead],
    status_code=status.HTTP_201_CREATED,
    summary="Seed default system exercises for current user",
)
async def seed_defaults(
    user_id: CurrentUserId,
    db: DbSession,
) -> list[ExerciseRead]:
    return [ExerciseRead.model_validate(e) for e in await seed_catalog(db, user_id)]


@router.get("/search")
async def search_exercises(
    user_id: CurrentUserId, db: DbSession, q: str = "", limit: int = Query(20, ge=1, le=50)
) -> list[ExerciseRead]:
    return (await list_exercises(db, user_id, skip=0, limit=limit, search=q)).items
