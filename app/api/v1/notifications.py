"""Derived in-app notifications from user training state."""

import hashlib
from datetime import date

from fastapi import APIRouter
from sqlalchemy import case, delete, func, select
from sqlalchemy.dialects.postgresql import insert

from app.application.services.push import cipher
from app.core.dependencies import CurrentUserId, DbSession
from app.domain.notification.services import sort_notifications
from app.infrastructure.database.models.goal import GoalModel
from app.infrastructure.database.models.push import PushDevice
from app.infrastructure.database.models.workout import WorkoutModel
from app.schemas.push import Subscription

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.put("/device")
async def register(body: Subscription, user_id: CurrentUserId, db: DbSession):
    fingerprint = hashlib.sha256(body.token.encode()).hexdigest()
    values = {
        "user_id": user_id,
        "settings": body.model_dump(exclude={"token"}, mode="json"),
        "encrypted": cipher().encrypt(body.token.encode()).decode(),
    }
    stmt = insert(PushDevice).values(fingerprint=fingerprint, **values)
    # A phone can change accounts. Never carry the previous owner's tickets
    # or daily reminder state over to a different account.
    values["sent"] = case(
        (PushDevice.user_id == user_id, PushDevice.sent), else_=stmt.excluded.sent
    )
    await db.execute(stmt.on_conflict_do_update(index_elements=["fingerprint"], set_=values))
    return {"id": fingerprint}


@router.delete("/device/{fingerprint}", status_code=204)
async def disable(fingerprint: str, user_id: CurrentUserId, db: DbSession):
    await db.execute(
        delete(PushDevice).where(
            PushDevice.user_id == user_id, PushDevice.fingerprint == fingerprint
        )
    )


@router.get("")
async def list_notifications(user_id: CurrentUserId, db: DbSession) -> list[dict]:
    items: list[dict] = []
    today = date.today()

    last_stmt = select(func.max(WorkoutModel.performed_at)).where(
        WorkoutModel.user_id == user_id,
        WorkoutModel.deleted_at.is_(None),
        WorkoutModel.performed_at <= today,
    )
    last = (await db.execute(last_stmt)).scalar_one_or_none()
    if last is None:
        items.append(
            {
                "kind": "tip",
                "title": "Erstes Training erfassen",
                "body": "Speichere ein Training für deine Serie und Auswertung.",
                "created_at": today.isoformat(),
            }
        )
    elif (today - last).days >= 3:
        items.append(
            {
                "kind": "streak",
                "title": "Nächstes Training planen",
                "body": f"Dein letztes Training liegt {(today - last).days} Tage zurück.",
                "created_at": today.isoformat(),
            }
        )

    goal_stmt = select(GoalModel).where(
        GoalModel.user_id == user_id,
        GoalModel.deleted_at.is_(None),
        GoalModel.is_completed.is_(False),
        GoalModel.deadline.is_not(None),
        GoalModel.deadline < today,
    )
    overdue = (await db.execute(goal_stmt)).scalars().all()
    for g in overdue[:5]:
        items.append(
            {
                "kind": "goal",
                "title": "Ziel überfällig",
                "body": g.title,
                "created_at": today.isoformat(),
            }
        )

    return sort_notifications(items)
