"""AI coach application service — rules always; optional OpenAI if configured."""

from __future__ import annotations

import json
import logging
import urllib.error
import urllib.request
from datetime import date, timedelta

from sqlalchemy import select

from app.application.interfaces.wearable import wearable_status
from app.application.services.daily_service import report
from app.application.services.recovery_hint_service import recovery_hint
from app.application.services.summary_service import goal_for_week
from app.core.config import get_settings
from app.domain.ai.prompt_safety import sanitize_coach_message
from app.domain.ai.services import (
    coach_reply,
    infer_focuses_from_titles,
    personal_reply,
    suggest_focus,
    suggest_session,
)
from app.infrastructure.database.models.workout import WorkoutModel
from app.schemas.coach import Insights

logger = logging.getLogger("fittrack.ai")


def build_workout_suggestion(
    *,
    recent_focuses: list[str] | None = None,
    recent_titles: list[str] | None = None,
    experience: str = "intermediate",
    focus: str | None = None,
) -> dict:
    focuses = list(recent_focuses or [])
    if recent_titles:
        focuses = infer_focuses_from_titles(recent_titles) + focuses
    chosen = focus or suggest_focus(recent_focuses=focuses)
    session = suggest_session(focus=chosen, experience=experience)
    session["based_on_history"] = bool(recent_titles or recent_focuses)
    session["inferred_recent_focuses"] = focuses[:5]
    return session


def answer_coach(message: str, insights=None, external=True) -> dict:
    settings = get_settings()
    api_key = getattr(settings, "openai_api_key", None)
    if api_key and external:
        try:
            safe = sanitize_coach_message(message)
            text = _openai_chat(api_key, safe)
            if not text:
                raise ValueError("Leere Antwort")
            return {"reply": text, "engine": "openai"}
        except Exception:
            logger.exception("openai_coach_failed")
    safe = sanitize_coach_message(message)
    return {
        "reply": personal_reply(safe, insights) if insights else coach_reply(safe),
        "engine": "rules",
    }


def _openai_chat(api_key: str, message: str) -> str:
    body = json.dumps(
        {
            "model": "gpt-4o-mini",
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are FitTrack coach. Short, practical fitness advice. "
                        "No medical diagnosis. Antworte auf Deutsch."
                    ),
                },
                {"role": "user", "content": message[:2000]},
            ],
            "max_tokens": 300,
        }
    ).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=body,
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode())
    return data["choices"][0]["message"]["content"].strip()


async def personal_insights(db, user_id):
    today = date.today()
    goal = await goal_for_week(db, user_id)
    days = set(
        await db.scalars(
            select(WorkoutModel.performed_at).where(
                WorkoutModel.user_id == user_id,
                WorkoutModel.deleted_at.is_(None),
                WorkoutModel.performed_at.between(today - timedelta(days=6), today),
            )
        )
    )
    daily = await report(db, user_id, today)
    training = (
        f"{goal['workouts_done']} von {goal['weekly_goal']} Trainings in den letzten sieben Tagen. "
    )
    if recovery_hint(len(days))["rest_recommended"]:
        recovery = f"An {len(days)} von sieben Tagen trainiert. Plane einen Ruhetag ein."
        training += "Priorisiere Erholung vor weiteren Einheiten."
    else:
        training += (
            "Wochenziel erreicht."
            if goal["goal_met"]
            else "Plane den nächsten freien Termin für dein Training."
        )
        if not days:
            recovery = "Keine Trainings in den letzten sieben Tagen. Für eine Erholungsschätzung fehlen aktuelle Daten."
        elif today in days:
            recovery = "Heute bereits trainiert. Gib beanspruchten Muskelgruppen Zeit zur Erholung."
        else:
            recovery = f"Zuletzt am {max(days):%d.%m.%Y} trainiert. Prüfe vor dem nächsten Training, wie erholt du bist."
    steps = "Heute fehlen Schritte. Trage unter Aktivität die Tagessumme ein."
    if daily.log:
        km = f"{daily.distance:g}".replace(".", ",")
        steps = f"Heute {daily.log.steps} Schritte manuell erfasst, etwa {km} km. "
        if daily.profile:
            diff = daily.profile.steps - daily.log.steps
            steps += f"Noch {diff} Schritte bis zum Ziel." if diff > 0 else "Schrittziel erreicht."
    nutrition = "Heute noch keine Mahlzeiten erfasst. Ergänze zuerst dein Ernährungstagebuch."
    if daily.meals:
        nutrition = f"Heute {daily.totals['kcal']:g} kcal und {daily.totals['protein']:g} g Eiweiß erfasst".replace(
            ".", ","
        )
        if daily.profile:
            nutrition += f" bei einem Ziel von {daily.profile.kcal or daily.estimate} kcal und {daily.profile.protein} g Eiweiß."
        else:
            nutrition += ". Lege unter Ernährung deine Tagesziele fest."
    return Insights(
        training=training,
        recovery=recovery,
        steps=steps,
        nutrition=nutrition,
        external_available=bool(get_settings().openai_api_key),
        wearable=await wearable_status(user_id),
    )
