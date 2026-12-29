import asyncio
import json
from datetime import date
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import select, update

from app.application.services import chat_service as service
from app.application.services import vision
from app.application.services.ai_coach_service import (
    build_workout_suggestion,
    personal_insights,
)
from app.core.config import get_settings
from app.core.dependencies import CurrentUserId, DbSession
from app.core.rate_limit import rate_limit
from app.infrastructure.database.models.chat import Chat
from app.infrastructure.database.models.workout import WorkoutModel
from app.schemas.coach import ChatDetail, ChatSummary, CoachBody, Insights

router = APIRouter(prefix="/ai", tags=["AI Coach"])


class SuggestBody(BaseModel):
    recent_focuses: list[str] = Field(default_factory=list)
    experience: str = "intermediate"
    focus: str | None = None
    use_history: bool = True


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


@router.get("/insights")
async def insights(user_id: CurrentUserId, db: DbSession) -> Insights:
    return await personal_insights(db, user_id)


@router.get("/chats")
async def chats(user_id: CurrentUserId, db: DbSession) -> list[ChatSummary]:
    rows = await db.execute(
        select(Chat.id, Chat.title, Chat.version, Chat.updated_at)
        .where(Chat.user_id == user_id)
        .order_by(Chat.updated_at.desc())
    )
    return [ChatSummary(**row) for row in rows.mappings()]


async def owned(db, uid, cid):
    chat = await db.scalar(select(Chat).where(Chat.user_id == uid, Chat.id == cid))
    if not chat:
        raise HTTPException(404, "Chat nicht gefunden")
    return chat


@router.get("/chats/{cid}")
async def detail(cid: UUID, user_id: CurrentUserId, db: DbSession) -> ChatDetail:
    return ChatDetail.model_validate(await owned(db, user_id, cid))


@router.delete("/chats/{cid}", status_code=204)
async def remove(cid: UUID, user_id: CurrentUserId, db: DbSession):
    await db.delete(await owned(db, user_id, cid))


def event(**values):
    return json.dumps(values, ensure_ascii=False) + "\n"


@router.post(
    "/coach",
    dependencies=[Depends(rate_limit(12))],
    response_class=StreamingResponse,
    responses={200: {"content": {"application/x-ndjson": {}}}},
)
async def coach(body: CoachBody, user_id: CurrentUserId, db: DbSession):
    cfg = get_settings()
    if not cfg.gemini_api_key and not cfg.openai_api_key:
        raise HTTPException(503, "KI nicht konfiguriert")
    chat = await owned(db, user_id, body.id) if body.id else None
    if body.version != (chat.version if chat else 0):
        raise HTTPException(409, "Chat neu laden")
    history = list(chat.messages) if chat else []
    question = body.message
    if body.retry:
        if not history or question:
            raise HTTPException(422, "Keine Antwort zum Wiederholen")
        question = history[-2]["content"]
        history = history[:-2]
    if not question or len(history) >= 200:
        raise HTTPException(422, "Frage fehlt oder Chat voll")
    profile = await service.fitness(db, user_id) if body.fitness else None
    prompt = service.context(history, question, profile)
    await db.rollback()  # release the connection during inference

    async def stream():
        pieces = []
        try:
            async with asyncio.timeout(90):
                async for part in service.generate(prompt):
                    pieces.append(part)
                    yield event(delta=part)
            text = "".join(pieces)
            if not text.strip():
                raise service.ProviderError("Keine Antwort erhalten. Bitte anders formulieren.")
            messages = history + [
                {"role": "user", "content": question},
                {"role": "assistant", "content": text},
            ]
            version = body.version + 1
            if body.id:
                result = await db.execute(
                    update(Chat)
                    .where(
                        Chat.id == body.id, Chat.user_id == user_id, Chat.version == body.version
                    )
                    .values(messages=messages, version=version)
                    .execution_options(synchronize_session=False)
                )
                if not result.rowcount:
                    await db.rollback()
                    yield event(error="Chat inzwischen geändert. Bitte neu laden.")
                    return
                cid = body.id
            else:
                cid = uuid4()
                db.add(
                    Chat(
                        id=cid,
                        user_id=user_id,
                        title=" ".join(question.split())[:80],
                        messages=messages,
                        version=version,
                    )
                )
            await db.commit()
            yield event(id=str(cid), version=version)
        except service.ProviderError as exc:
            yield event(error=str(exc))
        except Exception:
            await db.rollback()
            yield event(error="Antwort konnte nicht abgeschlossen werden. Bitte erneut versuchen.")

    return StreamingResponse(
        stream(),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@router.post("/meal-photo", dependencies=[Depends(rate_limit(6))], response_model=vision.Draft)
async def meal_photo(request: Request, user_id: CurrentUserId):
    """JSON with consent=true, base64 image and optional context. No diary write."""
    return await vision.analyze(request, user_id)
