from datetime import UTC, date, datetime, timedelta
from uuid import UUID

import pytest

from app.application.services.push import applicable, schedule
from app.schemas.push import PushSettings
from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_water(client, db_session):
    a, b = await login(client, "water-a"), await login(client, "water-b")
    user = UUID((await client.get("/api/v1/users/me", headers=a)).json()["id"])
    today = date.today()
    settings = "/api/v1/daily/water/settings"

    def path(ago=0):
        return f"/api/v1/daily/{today - timedelta(days=ago)}/water"

    assert (await client.get(path())).status_code == 401
    assert (await client.post(path(), json={"ml": 250})).status_code == 401
    assert (await client.get(path(), headers=a)).json()["goal_ml"] is None
    for goal, hour in [(0, 0), (10001, 12), (2000, 24), (True, 1)]:
        resp = await client.put(settings, headers=a, json={"goal_ml": goal, "reminder_hour": hour})
        assert resp.status_code == 422
    for amount in [0, -5, 1.5, 5001, True, "250"]:
        assert (await client.post(path(), headers=a, json={"ml": amount})).status_code == 422
    assert (await client.post(path(-3), headers=a, json={"ml": 250})).status_code == 422
    assert await applicable(db_session, user, today, "water")
    await client.post(path(), headers=a, json={"ml": 250})
    assert not await applicable(db_session, user, today, "water")
    assert (
        await client.put(settings, headers=a, json={"goal_ml": 750, "reminder_hour": 0})
    ).status_code == 204
    assert await applicable(db_session, user, today, "water")
    for ago, amount in [(7, 125), (6, 400), (0, 500)]:
        result = await client.post(path(ago), headers=a, json={"ml": amount})
        assert result.status_code == 201
    data = result.json()
    assert data["total_ml"] == data["goal_ml"] == 750 and data["reminder_hour"] == 0
    assert list(data["week"].values()) == [400, 0, 0, 0, 0, 0, 750]
    assert not await applicable(db_session, user, today, "water")
    other = (await client.get(path(), headers=b)).json()
    assert other["entries"] == [] and other["goal_ml"] is None
    item = "/" + next(e["id"] for e in data["entries"] if e["ml"] == 500)
    assert (await client.delete(path() + item, headers=b)).status_code == 404
    assert (await client.delete(path(1) + item, headers=a)).status_code == 404
    assert (await client.delete(path() + item, headers=a)).status_code == 204
    assert (await client.get(path(), headers=a)).json()["total_ml"] == 250
    assert (
        await client.put(settings, headers=a, json={"goal_ml": None, "reminder_hour": None})
    ).status_code == 204
    assert (await client.get(path(), headers=a)).json()["goal_ml"] is None


def test_water_push_uses_local_hour_quiet_time_and_daily_limit():
    settings = PushSettings(
        zone="Europe/Berlin", categories={"water"}, hour=10, quiet_from=22, quiet_to=7
    )
    now = datetime(2026, 6, 1, 8, tzinfo=UTC)
    assert schedule(settings, {}, now - timedelta(minutes=1)) == []
    assert schedule(settings, {}, now) == ["water"]
    assert schedule(settings, {"water": "2026-06-01"}, now) == []
    assert schedule(settings, {}, now.replace(hour=20)) == []
