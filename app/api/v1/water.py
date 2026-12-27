from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from fastapi import APIRouter, HTTPException
from sqlalchemy import delete

from app.application.services.daily_service import save_unique
from app.application.services.water import report
from app.core.dependencies import CurrentUserId, DbSession
from app.infrastructure.database.models.water import WaterEntry, WaterSettings
from app.schemas.water import WaterInput, WaterPreferences, WaterReport

router = APIRouter(prefix="/daily", tags=["Wasser"])


def validate_day(day: date):
    # The client supplies its local calendar day, including UTC+14.
    if not date(1900, 1, 1) <= day <= (datetime.now(UTC) + timedelta(hours=14)).date():
        raise HTTPException(422, "Ungültiger Kalendertag")


@router.get("/{day}/water")
async def water(day: date, user_id: CurrentUserId, db: DbSession) -> WaterReport:
    validate_day(day)
    return await report(db, user_id, day)


@router.post("/{day}/water", status_code=201)
async def add(day: date, body: WaterInput, user_id: CurrentUserId, db: DbSession) -> WaterReport:
    validate_day(day)
    db.add(WaterEntry(user_id=user_id, day=day, ml=body.ml))
    await db.flush()
    result = await report(db, user_id, day)
    # Both clients refresh immediately. Commit before the HTTP response is sent.
    await db.commit()
    return result


@router.delete("/{day}/water/{entry_id}", status_code=204)
async def remove(day: date, entry_id: UUID, user_id: CurrentUserId, db: DbSession):
    result = await db.execute(
        delete(WaterEntry).where(
            WaterEntry.user_id == user_id, WaterEntry.day == day, WaterEntry.id == entry_id
        )
    )
    if not result.rowcount:
        raise HTTPException(404, "Eintrag nicht gefunden")
    await db.commit()


@router.put("/water/settings", status_code=204)
async def settings(body: WaterPreferences, user_id: CurrentUserId, db: DbSession):
    await save_unique(db, WaterSettings, {"user_id": user_id}, body.model_dump())
    await db.commit()
