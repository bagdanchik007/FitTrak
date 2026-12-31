from datetime import UTC, datetime

import httpx
import pytest
from sqlalchemy import select

from app.application.services.push import deliver, schedule
from app.infrastructure.database.models.push import PushDevice
from app.schemas.push import PushSettings
from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_devices(client, db_session):
    a = await login(client, "anna")
    b = await login(client, "bob")
    payload = {
        "categories": ["week"],
        "hour": 18,
        "quiet_from": 22,
        "quiet_to": 8,
        "zone": "Europe/Berlin",
        "token": "ExpoPushToken[example_test_token]",
    }
    path = "/api/v1/notifications/device"
    assert (
        await client.put(path, headers=a, json={**payload, "zone": "unknown"})
    ).status_code == 422
    response = await client.put(path, headers=a, json=payload)
    assert response.status_code == 200
    url = path + "/" + response.json()["id"]
    await client.delete(url, headers=b)
    device = await db_session.scalar(select(PushDevice))
    assert payload["token"] not in device.encrypted
    cfg = PushSettings(**device.settings)
    now = datetime(2026, 1, 4, 17, tzinfo=UTC)
    assert schedule(cfg, {}, now) == ["week"]
    assert schedule(cfg, {}, now.replace(hour=21)) == []
    async with httpx.AsyncClient(
        transport=httpx.MockTransport(
            lambda req: httpx.Response(200, json={"data": [{"status": "ok"}]})
        )
    ) as transport:
        await deliver(db_session, transport, device, now)
    assert schedule(cfg, device.sent, now) == []
    await client.delete(url, headers=a)
    assert await db_session.scalar(select(PushDevice)) is None


@pytest.mark.asyncio
async def test_push_scheduler_recovers_and_cancels(monkeypatch):
    import asyncio
    from unittest.mock import AsyncMock

    from app.application.services import push

    send = AsyncMock(side_effect=[RuntimeError(), None])
    pause = AsyncMock(side_effect=[None, asyncio.CancelledError()])
    monkeypatch.setattr(push, "run", send)
    monkeypatch.setattr(push.asyncio, "sleep", pause)
    with pytest.raises(asyncio.CancelledError):
        await push.push_loop()
    assert send.await_count == 2
    pause.assert_awaited_with(600)


@pytest.mark.asyncio
async def test_receipt_lifecycle_and_account_change(client, db_session):
    from datetime import timedelta

    a, b = await login(client, "owner"), await login(client, "next")
    payload = {
        "categories": ["week"],
        "hour": 18,
        "quiet_from": 22,
        "quiet_to": 8,
        "zone": "Europe/Berlin",
        "token": "ExpoPushToken[example_test_token]",
    }
    path = "/api/v1/notifications/device"
    assert (await client.put(path, headers=a, json=payload)).status_code == 200
    device = await db_session.scalar(select(PushDevice))
    now = datetime(2026, 1, 4, 17, tzinfo=UTC)
    calls = []

    def handler(req):
        calls.append(req.url.path)
        if req.url.path.endswith("/send"):
            return httpx.Response(200, json={"data": [{"status": "ok", "id": "ticket"}]})
        assert req.url.path.endswith("/getReceipts")
        assert req.content == b'{"ids":["ticket"]}'
        if len(calls) == 2:
            return httpx.Response(503)
        return httpx.Response(200, json={"data": {"ticket": {"status": "ok"}}})

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as transport:
        await deliver(db_session, transport, device, now)
        await deliver(db_session, transport, device, now + timedelta(minutes=14))
        assert len(calls) == 1
        await deliver(db_session, transport, device, now + timedelta(minutes=15))
        assert device.sent["_receipts"] == {"ticket": int(now.timestamp())}
        await deliver(db_session, transport, device, now + timedelta(minutes=25))
        assert device.sent == {"week": "2026-01-04"}
        assert len(calls) == 3
    await db_session.commit()
    assert (await client.put(path, headers=a, json=payload)).status_code == 200
    await db_session.refresh(device)
    assert device.sent == {"week": "2026-01-04"}
    assert (await client.put(path, headers=b, json=payload)).status_code == 200
    await db_session.refresh(device)
    assert device.sent == {}


@pytest.mark.asyncio
async def test_expired_receipts_and_unregistered_device():
    from types import SimpleNamespace
    from unittest.mock import AsyncMock

    from app.application.services.push import check_receipts

    now = datetime(2026, 1, 4, 17, tzinfo=UTC)
    stamp = int(now.timestamp())
    device = SimpleNamespace(sent={"_receipts": {"expired": stamp - 86400, "live": stamp - 900}})
    db = AsyncMock()

    def handler(req):
        assert req.content == b'{"ids":["live"]}'
        return httpx.Response(
            200,
            json={
                "data": {"live": {"status": "error", "details": {"error": "DeviceNotRegistered"}}}
            },
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as transport:
        assert not await check_receipts(db, transport, device, now)
        db.delete.assert_awaited_once_with(device)
        device.sent = {"_receipts": {"expired": stamp - 86400}}
        assert await check_receipts(db, transport, device, now)
        assert device.sent == {}
