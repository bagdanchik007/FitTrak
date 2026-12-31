"""Run via python -m app.application.services.push every 10 minutes."""

import asyncio
import base64
import hashlib
import logging
from datetime import UTC, datetime
from zoneinfo import ZoneInfo

import httpx
from cryptography.fernet import Fernet
from sqlalchemy import select

from app.application.services.water import reminder_due
from app.core.config import get_settings
from app.infrastructure.database.models.daily import DailyProfile, MealModel, StepLog
from app.infrastructure.database.models.goal import GoalModel
from app.infrastructure.database.models.push import PushDevice
from app.infrastructure.database.models.user import UserModel
from app.infrastructure.database.models.workout import WorkoutModel
from app.infrastructure.database.session import AsyncSessionLocal
from app.schemas.push import PushSettings

labels = {
    "workout": "Zeit für deine Trainingsplanung.",
    "water": "Möchtest du dein Trinkprotokoll ergänzen?",
    "food": "Möchtest du dein Ernährungstagebuch ergänzen?",
    "steps": "Dein Schrittziel ist erreicht.",
    "goals": "Prüfe deine offenen Ziele.",
    "week": "Dein Wochenbericht ist in FitTrack verfügbar.",
}


def cipher():
    return Fernet(
        base64.urlsafe_b64encode(
            hashlib.sha256(("fittrack-push-v1:" + get_settings().secret_key).encode()).digest()
        )
    )


def schedule(settings, sent, instant):
    now = instant.astimezone(ZoneInfo(settings.zone))
    start, end = settings.quiet_from, settings.quiet_to
    h = now.hour
    if start <= h < end if start <= end else h >= start or h < end:
        return []
    return sorted(
        k
        for k in settings.categories
        if sent.get(k) != str(now.date())
        and (k == "steps" or h >= settings.hour)
        and (k != "week" or now.weekday() == 6)
    )


async def applicable(db, uid, day, kind):
    if kind == "water":
        return await reminder_due(db, uid, day)
    if kind == "steps":
        p = await db.get(DailyProfile, uid)
        log = await db.get(StepLog, (uid, day))
        return bool(p and log and log.steps >= p.settings["steps"])
    if kind == "week":
        return True
    if kind == "workout":
        return not await db.scalar(
            select(WorkoutModel.id)
            .where(
                WorkoutModel.user_id == uid,
                WorkoutModel.deleted_at.is_(None),
                WorkoutModel.performed_at == day,
            )
            .limit(1)
        )
    if kind == "food":
        return not await db.scalar(
            select(MealModel.id).where(MealModel.user_id == uid, MealModel.day == day).limit(1)
        )
    return bool(
        await db.scalar(
            select(GoalModel.id)
            .where(
                GoalModel.user_id == uid,
                GoalModel.deleted_at.is_(None),
                GoalModel.is_completed.is_(False),
            )
            .limit(1)
        )
    )


def expo_headers():
    auth = get_settings().expo_access_token
    return {"Authorization": "Bearer " + auth} if auth else {}


async def check_receipts(db, client, device, now):
    """Keep only short-lived Expo ticket IDs and timestamps, never message bodies."""
    tickets = device.sent.get("_receipts", {})
    if not tickets:
        return True
    stamp = int(now.timestamp())
    pending = {key: ts for key, ts in tickets.items() if stamp - ts < 86400}
    due = [key for key, ts in pending.items() if stamp - ts >= 900]
    if due:
        try:
            response = await client.post(
                "https://exp.host/--/api/v2/push/getReceipts",
                json={"ids": due},
                headers=expo_headers(),
            )
            response.raise_for_status()
            results = response.json()["data"]
            if not isinstance(results, dict):
                raise ValueError
        except (httpx.HTTPError, ValueError, KeyError, TypeError):
            logging.getLogger(__name__).warning("Expo receipts unavailable")
            results = {}
        for key in due:
            receipt = results.get(key)
            if not isinstance(receipt, dict) or receipt.get("status") not in ("ok", "error"):
                continue
            if receipt["status"] == "error":
                details = receipt.get("details")
                if isinstance(details, dict) and details.get("error") == "DeviceNotRegistered":
                    await db.delete(device)
                    return False
                logging.getLogger(__name__).warning("Expo reported a notification failure")
            del pending[key]
    if pending != tickets:
        sent = dict(device.sent)
        if pending:
            sent["_receipts"] = pending
        else:
            del sent["_receipts"]
        device.sent = sent
    return True


async def deliver(db, client, device, now):
    if not await check_receipts(db, client, device, now):
        return
    settings = PushSettings(**device.settings)
    day = now.astimezone(ZoneInfo(settings.zone)).date()
    for kind in schedule(settings, device.sent, now):
        if not await applicable(db, device.user_id, day, kind):
            continue
        token = cipher().decrypt(device.encrypted.encode()).decode()
        response = await client.post(
            "https://exp.host/--/api/v2/push/send",
            headers=expo_headers(),
            json=[
                {
                    "to": token,
                    "title": "FitTrack",
                    "body": labels[kind],
                    "ttl": 600,
                    "sound": "default",
                    "channelId": "fitness",
                }
            ],
        )
        response.raise_for_status()
        result = response.json()["data"][0]
        if result.get("details", {}).get("error") == "DeviceNotRegistered":
            await db.delete(device)
            return
        if result.get("status") != "ok":
            raise RuntimeError("Expo rejected notification")
        sent = {**device.sent, kind: str(day)}
        ticket = result.get("id")
        if isinstance(ticket, str) and 0 < len(ticket) <= 128:
            sent["_receipts"] = {**sent.get("_receipts", {}), ticket: int(now.timestamp())}
        device.sent = sent
        return


async def run():
    errors = 0
    async with AsyncSessionLocal() as db, httpx.AsyncClient(timeout=12) as client:
        keys = list(await db.scalars(select(PushDevice.fingerprint)))
        for key in keys:
            try:
                device = await db.scalar(
                    select(PushDevice)
                    .join(UserModel)
                    .where(
                        PushDevice.fingerprint == key,
                        UserModel.is_active,
                        UserModel.deleted_at.is_(None),
                    )
                    .with_for_update(skip_locked=True)
                )
                if device:
                    await deliver(db, client, device, datetime.now(UTC))
                await db.commit()
            except Exception:
                errors += 1
                await db.rollback()
    if errors:
        raise RuntimeError(f"Fehlgeschlagene Push-Aufträge: {errors}")


async def push_loop():
    """Optional in-process runner for single-instance hosting."""
    while True:
        try:
            await run()
        except Exception:
            logging.getLogger(__name__).warning("Push delivery failed, retrying next interval")
        await asyncio.sleep(600)


if __name__ == "__main__":
    asyncio.run(run())
