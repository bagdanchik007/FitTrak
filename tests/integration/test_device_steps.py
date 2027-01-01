from datetime import UTC, datetime, timedelta

import pytest

from tests.integration.test_daily import login


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("source", "provider"), [("health_connect", "Health Connect"), ("healthkit", "Apple Health")]
)
async def test_device_steps(client, source, provider):
    a, b = await login(client, "anna"), await login(client, "bob")
    now = datetime.now(UTC)
    day = str(now.date())
    path = "/api/v1/daily/"
    sample = {
        "day": day,
        "steps": 1024,
        "stride_cm": 72,
        "observed_at": now.isoformat(),
        "source": source,
        "distance_m": 780,
        "active_kcal": 42,
    }

    async def sync(data):
        return await client.post(path + "sync/steps", headers=a, json=[data])

    assert (await sync(sample)).json() == {"updated": 1}
    assert (await client.get(path + day, headers=a)).json()["activity_kcal"] == 42
    assert (await client.get("/api/v1/ai/insights", headers=a)).json()["wearable"] == {
        "connected": False,
        "provider": provider,
    }
    assert (await sync(sample)).json() == {"updated": 0}
    assert (
        await sync({**sample, "steps": 3, "observed_at": (now - timedelta(hours=1)).isoformat()})
    ).json() == {"updated": 0}
    assert (await client.get(path + day, headers=b)).json()["log"] is None
    assert (await client.delete(path + "sync/steps", headers=b)).status_code == 204
    yesterday = str(now.date() - timedelta(days=1))
    assert (await sync({**sample, "day": yesterday})).json() == {"updated": 1}
    assert (await client.delete(path + "sync/steps", headers=a)).status_code == 204
    assert (await client.get(path + yesterday, headers=a)).json()["log"] is None
    assert (await sync(sample)).json() == {"updated": 1}
    assert (await client.get(path + day, headers=a)).json()["distance"] == 0.78
    assert (await client.get(path + day + "/activity", headers=a)).json()["week"]["steps"] == 1024
    await client.put(path + day + "/steps", headers=a, json={"steps": 5, "stride_cm": 70})
    assert (await sync(sample)).json() == {"updated": 0}
    assert (await client.get(path + day, headers=a)).json()["log"]["source"] == "manual"
    assert (await sync({**sample, "steps": -1})).status_code == 422
    assert (await client.delete(path + "sync/steps", headers=a)).status_code == 204
    assert (await client.get(path + day, headers=a)).json()["log"]["source"] == "manual"
