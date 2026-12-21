from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.core.dependencies import CurrentUserId, DbSession
from app.core.limits import MAX_PAGE_SIZE
from app.infrastructure.database.models.body_weight import BodyWeightModel
from app.schemas.body_weight import BodyWeightCreate, BodyWeightRead

router = APIRouter(prefix="/body-weights", tags=["Body Weight"])


@router.post("", response_model=BodyWeightRead, status_code=status.HTTP_201_CREATED)
async def log_weight(
    data: BodyWeightCreate, user_id: CurrentUserId, db: DbSession
) -> BodyWeightRead:
    row = BodyWeightModel(id=uuid4(), user_id=user_id, **data.model_dump())
    db.add(row)
    await db.flush()
    await db.refresh(row)
    return BodyWeightRead.model_validate(row)


@router.get("", response_model=list[BodyWeightRead])
async def list_weights(
    user_id: CurrentUserId, db: DbSession, skip: int = 0, limit: int = 50
) -> list[BodyWeightRead]:
    stmt = (
        select(BodyWeightModel)
        .where(BodyWeightModel.user_id == user_id)
        .order_by(BodyWeightModel.recorded_at.desc(), BodyWeightModel.created_at.desc())
        .offset(skip)
        .limit(min(limit, MAX_PAGE_SIZE))
    )
    result = await db.execute(stmt)
    return [BodyWeightRead.model_validate(r) for r in result.scalars().all()]


@router.get("/delta", response_model=dict)
async def weight_delta(user_id: CurrentUserId, db: DbSession) -> dict:
    """Difference between earliest and latest logged weight for the user."""
    stmt = (
        select(BodyWeightModel)
        .where(BodyWeightModel.user_id == user_id)
        .order_by(BodyWeightModel.recorded_at.asc(), BodyWeightModel.created_at.asc())
    )
    rows = (await db.execute(stmt)).scalars().all()
    if len(rows) < 2:
        return {"delta_kg": None, "samples": len(rows), "trend": "unknown"}
    delta = round(rows[-1].weight_kg - rows[0].weight_kg, 2)
    from app.domain.body_weight.services import trend_direction

    return {
        "delta_kg": delta,
        "trend": trend_direction(delta),
        "samples": len(rows),
        "from_date": str(rows[0].recorded_at),
        "to_date": str(rows[-1].recorded_at),
    }


@router.get("/latest", response_model=BodyWeightRead)
async def latest_body_weight(user_id: CurrentUserId, db: DbSession) -> BodyWeightRead:
    stmt = (
        select(BodyWeightModel)
        .where(BodyWeightModel.user_id == user_id)
        .order_by(BodyWeightModel.recorded_at.desc(), BodyWeightModel.created_at.desc())
        .limit(1)
    )
    row = (await db.execute(stmt)).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="No body weight entries")
    return BodyWeightRead.model_validate(row)


@router.get("/count")
async def body_weights_count(user_id: CurrentUserId, db: DbSession) -> dict[str, int]:
    from sqlalchemy import func

    stmt = (
        select(func.count()).select_from(BodyWeightModel).where(BodyWeightModel.user_id == user_id)
    )
    total = (await db.execute(stmt)).scalar_one()
    return {"count": int(total)}


@router.get("/week-delta")
async def body_weight_week_delta(user_id: CurrentUserId, db: DbSession) -> dict:
    from datetime import date, timedelta

    from sqlalchemy import select

    from app.infrastructure.database.models.body_weight import BodyWeightModel

    today = date.today()
    since = today - timedelta(days=6)
    stmt = (
        select(BodyWeightModel)
        .where(
            BodyWeightModel.user_id == user_id,
            BodyWeightModel.recorded_at <= today,
            BodyWeightModel.recorded_at >= since,
        )
        .order_by(BodyWeightModel.recorded_at.asc(), BodyWeightModel.created_at.asc())
    )
    rows = (await db.execute(stmt)).scalars().all()
    if len(rows) < 2:
        return {"delta_kg": None, "samples": len(rows)}
    delta = round(float(rows[-1].weight_kg) - float(rows[0].weight_kg), 2)
    return {
        "delta_kg": delta,
        "samples": len(rows),
        "from": str(rows[0].recorded_at),
        "to": str(rows[-1].recorded_at),
    }


async def owned_weight(key: UUID, user_id: UUID, db: DbSession) -> BodyWeightModel:
    entry = await db.scalar(
        select(BodyWeightModel).where(BodyWeightModel.id == key, BodyWeightModel.user_id == user_id)
    )
    if not entry:
        raise HTTPException(404, "Gewichtseintrag nicht gefunden")
    return entry


@router.put("/{entry_id:uuid}")
async def edit_weight(
    entry_id: UUID, data: BodyWeightCreate, user_id: CurrentUserId, db: DbSession
) -> BodyWeightRead:
    entry = await owned_weight(entry_id, user_id, db)
    for k, v in data.model_dump().items():
        setattr(entry, k, v)
    await db.flush()
    return BodyWeightRead.model_validate(entry)


@router.delete("/{entry_id:uuid}", status_code=204)
async def delete_weight(entry_id: UUID, user_id: CurrentUserId, db: DbSession) -> None:
    await db.delete(await owned_weight(entry_id, user_id, db))
    await db.flush()
