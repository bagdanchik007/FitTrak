from datetime import date, timedelta

import pytest

from app.core.config import get_settings
from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_local_insights(client, monkeypatch):
    a = await login(client, "anna")
    b = await login(client, "bob")
    url = "/api/v1/"
    monkeypatch.setattr(get_settings(), "openai_api_key", None)
    await client.put(url + "preferences/me", headers=a, json=dict(weekly_goal_workouts=2))
    await client.put(
        url + f"daily/{date.today()}/steps", headers=a, json=dict(steps=1234, stride_cm=75)
    )
    for ago in [0, 6, 7, -1]:
        await client.post(
            url + "workouts",
            headers=a,
            json=dict(title="Beine", performed_at=str(date.today() - timedelta(days=ago))),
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
    answer = (
        await client.post(url + "ai/coach", headers=a, json={"message": "Meine Schritte?"})
    ).json()
    assert answer["engine"] == "rules" and "1234" in answer["reply"]
    other = (await client.get(url + "ai/insights", headers=b)).json()
    assert "1234" not in other["steps"] and "0 von 3" in other["training"]
    monkeypatch.setattr(get_settings(), "openai_api_key", "dummy")

    def offline(*args):
        raise OSError("offline")

    monkeypatch.setattr("app.application.services.ai_coach_service._openai_chat", offline)
    res = await client.post(
        url + "ai/coach", headers=a, json={"external": True, "message": "Wochenziel"}
    )
    assert res.json()["engine"] == "rules" and "2 von 2" in res.json()["reply"]
