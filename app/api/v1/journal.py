from datetime import UTC
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.core.dependencies import CurrentUserId, DbSession
from app.core.limits import DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE
from app.core.messages import JOURNAL_NOT_FOUND
from app.domain.journal.services import normalize_mood
from app.infrastructure.database.models.journal import JournalEntryModel
from app.schemas.journal import JournalCreate, JournalRead, JournalUpdate

router = APIRouter(prefix="/journal", tags=["Journal"])


@router.post("", response_model=JournalRead, status_code=status.HTTP_201_CREATED)
async def create_entry(data: JournalCreate, user_id: CurrentUserId, db: DbSession) -> JournalRead:
    payload = data.model_dump()
    payload["mood"] = normalize_mood(payload.get("mood"))
    entry = JournalEntryModel(id=uuid4(), user_id=user_id, **payload)
    db.add(entry)
    await db.flush()
    await db.refresh(entry)
    return JournalRead.model_validate(entry)


@router.get("", response_model=list[JournalRead])
async def list_entries(
    user_id: CurrentUserId, db: DbSession, skip: int = 0, limit: int = DEFAULT_PAGE_SIZE
) -> list[JournalRead]:
    stmt = (
        select(JournalEntryModel)
        .where(JournalEntryModel.user_id == user_id, JournalEntryModel.deleted_at.is_(None))
        .order_by(JournalEntryModel.created_at.desc(), JournalEntryModel.id)
        .offset(skip)
        .limit(max(1, min(limit, MAX_PAGE_SIZE)))
    )
    result = await db.execute(stmt)
    return [JournalRead.model_validate(e) for e in result.scalars().all()]


@router.patch("/{entry_id}", response_model=JournalRead)
async def update_entry(
    entry_id: UUID, data: JournalUpdate, user_id: CurrentUserId, db: DbSession
) -> JournalRead:
    stmt = select(JournalEntryModel).where(
        JournalEntryModel.id == entry_id,
        JournalEntryModel.user_id == user_id,
        JournalEntryModel.deleted_at.is_(None),
    )
    entry = (await db.execute(stmt)).scalar_one_or_none()
    if not entry:
        raise HTTPException(status_code=404, detail=JOURNAL_NOT_FOUND)
    for k, v in data.model_dump(exclude_unset=True).items():
        if k in {"title", "body"} and not (v or "").strip():
            raise HTTPException(422, "Titel und Text sind erforderlich.")
        setattr(entry, k, normalize_mood(v) if k == "mood" else v)
    await db.flush()
    await db.refresh(entry)
    return JournalRead.model_validate(entry)


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_entry(entry_id: UUID, user_id: CurrentUserId, db: DbSession) -> None:
    from datetime import datetime

    stmt = select(JournalEntryModel).where(
        JournalEntryModel.id == entry_id,
        JournalEntryModel.user_id == user_id,
        JournalEntryModel.deleted_at.is_(None),
    )
    entry = (await db.execute(stmt)).scalar_one_or_none()
    if not entry:
        raise HTTPException(status_code=404, detail=JOURNAL_NOT_FOUND)
    entry.deleted_at = datetime.now(UTC)
    await db.flush()


# Mood values are free-text; domain helpers can validate optionally


@router.get("/search", response_model=list[JournalRead])
async def search_journal(
    user_id: CurrentUserId,
    db: DbSession,
    q: str = "",
    skip: int = 0,
    limit: int = DEFAULT_PAGE_SIZE,
) -> list[JournalRead]:
    stmt = select(JournalEntryModel).where(
        JournalEntryModel.user_id == user_id,
        JournalEntryModel.deleted_at.is_(None),
    )
    if q.strip():
        stmt = stmt.where(
            JournalEntryModel.title.icontains(q.strip(), autoescape=True)
            | JournalEntryModel.body.icontains(q.strip(), autoescape=True)
            | JournalEntryModel.mood.icontains(q.strip(), autoescape=True)
        )
    stmt = (
        stmt.order_by(JournalEntryModel.created_at.desc(), JournalEntryModel.id)
        .offset(max(0, skip))
        .limit(max(1, min(limit, MAX_PAGE_SIZE)))
    )
    rows = (await db.execute(stmt)).scalars().all()
    return [JournalRead.model_validate(r) for r in rows]


@router.get("/mood-stats")
async def journal_mood_stats(user_id: CurrentUserId, db: DbSession) -> dict:
    from collections import Counter

    stmt = select(JournalEntryModel.mood).where(
        JournalEntryModel.user_id == user_id,
        JournalEntryModel.deleted_at.is_(None),
        JournalEntryModel.mood.is_not(None),
    )
    moods = [m for (m,) in (await db.execute(stmt)).all() if m]
    counts = dict(Counter(moods))
    return {"total_with_mood": len(moods), "counts": counts}


@router.get("/count")
async def journal_count(user_id: CurrentUserId, db: DbSession) -> dict[str, int]:
    from sqlalchemy import func

    stmt = (
        select(func.count())
        .select_from(JournalEntryModel)
        .where(
            JournalEntryModel.user_id == user_id,
            JournalEntryModel.deleted_at.is_(None),
        )
    )
    total = (await db.execute(stmt)).scalar_one()
    return {"count": int(total)}


@router.get("/mood-polarity")
async def mood_polarity_breakdown(user_id: CurrentUserId, db: DbSession) -> dict:
    from collections import Counter

    from app.domain.journal.services import mood_polarity

    stmt = select(JournalEntryModel.mood).where(
        JournalEntryModel.user_id == user_id,
        JournalEntryModel.deleted_at.is_(None),
        JournalEntryModel.mood.is_not(None),
    )
    moods = [r[0] for r in (await db.execute(stmt)).all()]
    aliases = {
        "motiviert": "motivated",
        "zufrieden": "good",
        "erholt": "good",
        "glücklich": "great",
        "stolz": "great",
        "entspannt": "good",
        "müde": "tired",
        "schlecht": "bad",
        "unruhig": "low",
    }
    counts = Counter(mood_polarity(aliases.get(m.lower(), m)) for m in moods)
    return {
        "positive": counts.get("positive", 0),
        "neutral": counts.get("neutral", 0),
        "negative": counts.get("negative", 0),
    }
