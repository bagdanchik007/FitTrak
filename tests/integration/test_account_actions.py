from datetime import date

import pytest

from app.core.config import get_settings
from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_profile_verification_journal_and_weight(client, monkeypatch):
    monkeypatch.setattr(get_settings(), "smtp_host", None)
    monkeypatch.setattr(get_settings(), "app_env", "development")
    a, b = await login(client, "owner"), await login(client, "visitor")
    url = "/api/v1/"
    assert (await client.get(url + "preferences/me/effective", headers=a)).json()[
        "weekly_goal_workouts"
    ] == 3
    assert (await client.patch(url + "users/me", headers=a, json={"full_name": "Mia"})).json()[
        "full_name"
    ] == "Mia"
    token = (await client.post(url + "auth/request-verification", headers=a)).json()["token"]
    assert token
    assert (await client.post(url + "auth/verify-email", json={"code": token})).status_code == 200
    assert (await client.get(url + "auth/verification-status", headers=a)).json()["verified"]
    assert not (await client.get(url + "auth/verification-status", headers=b)).json()["verified"]
    weights = url + "body-weights"
    payload = {"recorded_at": str(date.today()), "weight_kg": 72.1}
    item = weights + "/" + (await client.post(weights, headers=a, json=payload)).json()["id"]
    payload["weight_kg"] = 73
    assert (await client.put(item, headers=b, json=payload)).status_code == 404
    assert (await client.delete(item, headers=b)).status_code == 404
    assert (await client.put(item, headers=a, json=payload)).json()["weight_kg"] == 73
    assert (await client.delete(item, headers=a)).status_code == 204
    entry = (
        await client.post(
            url + "journal", headers=a, json={"title": "Abend", "body": "Rudern", "mood": "gut"}
        )
    ).json()
    path = url + "journal/" + entry["id"]
    assert (await client.patch(path, headers=b, json={"body": "Fremd"})).status_code == 404
    assert len((await client.get(url + "journal/search?q=ruder", headers=a)).json()) == 1
    assert (await client.delete(path, headers=a)).status_code == 204
