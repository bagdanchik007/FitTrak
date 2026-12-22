from datetime import date, timedelta

import pytest

from app.core.config import get_settings
from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_local_insights(client, monkeypatch):
    monkeypatch.setattr(get_settings(), "gemini_api_key", None)
    a = await login(client, "anna")
    b = await login(client, "bob")
    url = "/api/v1/"
    monkeypatch.setattr(get_settings(), "openai_api_key", None)
    await client.put(url + "preferences/me", headers=a, json={"weekly_goal_workouts": 2})
    await client.put(
        url + f"daily/{date.today()}/steps", headers=a, json={"steps": 1234, "stride_cm": 75}
    )
    for ago in [0, 6, 7, -1]:
        await client.post(
            url + "workouts",
            headers=a,
            json={"title": "Beine", "performed_at": str(date.today() - timedelta(days=ago))},
        )
    for endpoint, key in [
        ("summary/weekly", "workouts"),
        ("summary/training-days", "training_days"),
        ("stats/dashboard", "workouts_last_7_days"),
    ]:
        result = await client.get(url + endpoint, headers=a)
        assert result.json()[key] == 2
    data = (await client.get(url + "ai/insights", headers=a)).json()
    assert "2 von 2" in data["training"]
    assert data["wearable"] == {"connected": False, "provider": None}
    assert not data["external_available"]
    assert (
        await client.post(url + "ai/coach", headers=a, json={"message": "Test"})
    ).status_code == 503
    other = (await client.get(url + "ai/insights", headers=b)).json()
    assert "1234" not in other["steps"] and "0 von 3" in other["training"]
