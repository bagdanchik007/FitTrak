from datetime import UTC
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.application.services.catalog_service import visible
from app.application.services.plan_service import generate
from app.application.services.training_history import completed_sets
from app.core.dependencies import CurrentUserId, DbSession
from app.core.messages import TEMPLATE_NOT_FOUND
from app.domain.plan.program import progression
from app.infrastructure.database.models.exercise import ExerciseModel
from app.infrastructure.database.models.template import (
    WorkoutTemplateItemModel,
    WorkoutTemplateModel,
)
from app.schemas.template import PlanRequest, TemplateCreate, TemplateItemCreate, TemplateRead

router = APIRouter(prefix="/templates", tags=["Templates"])


@router.post("", response_model=TemplateRead, status_code=status.HTTP_201_CREATED)
async def create_template(
    data: TemplateCreate, user_id: CurrentUserId, db: DbSession
) -> TemplateRead:
    ids = {item.exercise_id for item in data.items}
    if (
        ids
        and set(
            await db.scalars(
                select(ExerciseModel.id).where(visible(user_id), ExerciseModel.id.in_(ids))
            )
        )
        != ids
    ):
        raise HTTPException(404, "Übung nicht gefunden")
    tmpl = WorkoutTemplateModel(
        id=uuid4(), user_id=user_id, name=data.name, description=data.description
    )
    db.add(tmpl)
    await db.flush()
    for item in data.items:
        db.add(
            WorkoutTemplateItemModel(
                id=uuid4(),
                template_id=tmpl.id,
                exercise_id=item.exercise_id,
                target_sets=item.target_sets,
                target_reps=item.target_reps,
                sort_order=item.sort_order,
            )
        )
    await db.flush()
    stmt = (
        select(WorkoutTemplateModel)
        .options(selectinload(WorkoutTemplateModel.items))
        .where(WorkoutTemplateModel.id == tmpl.id)
    )
    tmpl = (await db.execute(stmt)).scalar_one()
    return TemplateRead.model_validate(tmpl)


@router.get("", response_model=list[TemplateRead])
async def list_templates(user_id: CurrentUserId, db: DbSession) -> list[TemplateRead]:
    stmt = (
        select(WorkoutTemplateModel)
        .options(selectinload(WorkoutTemplateModel.items))
        .where(
            WorkoutTemplateModel.user_id == user_id,
            WorkoutTemplateModel.deleted_at.is_(None),
        )
        .order_by(WorkoutTemplateModel.name)
    )
    result = await db.execute(stmt)
    return [TemplateRead.model_validate(t) for t in result.scalars().all()]


@router.get("/{template_id:uuid}", response_model=TemplateRead)
async def get_template(template_id: UUID, user_id: CurrentUserId, db: DbSession) -> TemplateRead:
    stmt = (
        select(WorkoutTemplateModel)
        .options(selectinload(WorkoutTemplateModel.items))
        .where(
            WorkoutTemplateModel.id == template_id,
            WorkoutTemplateModel.user_id == user_id,
            WorkoutTemplateModel.deleted_at.is_(None),
        )
    )
    tmpl = (await db.execute(stmt)).scalar_one_or_none()
    if not tmpl:
        raise HTTPException(status_code=404, detail=TEMPLATE_NOT_FOUND)
    return TemplateRead.model_validate(tmpl)


@router.delete("/{template_id:uuid}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template(template_id: UUID, user_id: CurrentUserId, db: DbSession) -> None:
    from datetime import datetime

    stmt = select(WorkoutTemplateModel).where(
        WorkoutTemplateModel.id == template_id,
        WorkoutTemplateModel.user_id == user_id,
        WorkoutTemplateModel.deleted_at.is_(None),
    )
    tmpl = (await db.execute(stmt)).scalar_one_or_none()
    if not tmpl:
        raise HTTPException(status_code=404, detail=TEMPLATE_NOT_FOUND)
    tmpl.deleted_at = datetime.now(UTC)
    await db.flush()


@router.post(
    "/{template_id}/duplicate", response_model=TemplateRead, status_code=status.HTTP_201_CREATED
)
async def duplicate_template(
    template_id: UUID, user_id: CurrentUserId, db: DbSession
) -> TemplateRead:
    stmt = select(WorkoutTemplateModel).where(
        WorkoutTemplateModel.id == template_id,
        WorkoutTemplateModel.user_id == user_id,
        WorkoutTemplateModel.deleted_at.is_(None),
    )
    src = (await db.execute(stmt)).scalar_one_or_none()
    if not src:
        raise HTTPException(status_code=404, detail=TEMPLATE_NOT_FOUND)
    clone = WorkoutTemplateModel(
        id=uuid4(),
        user_id=user_id,
        name=f"{src.name[:142]} (Kopie)",
        items=[
            WorkoutTemplateItemModel(
                exercise_id=i.exercise_id,
                target_sets=i.target_sets,
                target_reps=i.target_reps,
                sort_order=i.sort_order,
            )
            for i in src.items
        ],
        description=src.description,
    )
    db.add(clone)
    await db.flush()
    await db.refresh(clone)
    return TemplateRead.model_validate(clone)


@router.patch("/{template_id}/rename", response_model=TemplateRead)
async def rename_template(
    template_id: UUID,
    user_id: CurrentUserId,
    db: DbSession,
    name: str = Query(min_length=1, max_length=150),
) -> TemplateRead:
    stmt = select(WorkoutTemplateModel).where(
        WorkoutTemplateModel.id == template_id,
        WorkoutTemplateModel.user_id == user_id,
        WorkoutTemplateModel.deleted_at.is_(None),
    )
    tpl = (await db.execute(stmt)).scalar_one_or_none()
    if not tpl:
        raise HTTPException(status_code=404, detail=TEMPLATE_NOT_FOUND)
    tpl.name = name.strip() or tpl.name
    await db.flush()
    await db.refresh(tpl)
    return TemplateRead.model_validate(tpl)


@router.get("/count")
async def templates_count(user_id: CurrentUserId, db: DbSession) -> dict[str, int]:
    from sqlalchemy import func

    stmt = (
        select(func.count())
        .select_from(WorkoutTemplateModel)
        .where(
            WorkoutTemplateModel.user_id == user_id,
            WorkoutTemplateModel.deleted_at.is_(None),
        )
    )
    total = (await db.execute(stmt)).scalar_one()
    return {"count": int(total)}


@router.post("/generate", status_code=201)
async def generate_plan(
    body: PlanRequest, user_id: CurrentUserId, db: DbSession
) -> list[TemplateRead]:
    plans = await generate(db, user_id, body)
    if any(not p.items for p in plans):
        raise HTTPException(422, "Keine passenden Übungen verfügbar")
    return [await create_template(p, user_id, db) for p in plans]


@router.get("/progression")
async def overload(user_id: CurrentUserId, db: DbSession) -> dict[UUID, str]:
    return progression(await completed_sets(db, user_id))


@router.post("/{template_id:uuid}/items", status_code=204)
async def append_item(
    template_id: UUID, data: TemplateItemCreate, user_id: CurrentUserId, db: DbSession
) -> None:
    plan = await db.scalar(
        select(WorkoutTemplateModel)
        .where(
            WorkoutTemplateModel.id == template_id,
            WorkoutTemplateModel.user_id == user_id,
            WorkoutTemplateModel.deleted_at.is_(None),
        )
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not plan:
        raise HTTPException(404, TEMPLATE_NOT_FOUND)
    if not await db.scalar(
        select(ExerciseModel.id).where(ExerciseModel.id == data.exercise_id, visible(user_id))
    ):
        raise HTTPException(404, "Übung nicht gefunden")
    if any(item.exercise_id == data.exercise_id for item in plan.items):
        raise HTTPException(409, "Übung bereits im Plan.")
    db.add(
        WorkoutTemplateItemModel(
            template_id=template_id,
            exercise_id=data.exercise_id,
            target_sets=data.target_sets,
            target_reps=data.target_reps,
            sort_order=max((i.sort_order for i in plan.items), default=-1) + 1,
        )
    )
    await db.flush()
