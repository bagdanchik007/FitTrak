from datetime import date

import pytest

from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_training_actions(client):
    a = await login(client, "actions")
    b = await login(client, "others")
    url = "/api/v1/workouts"
    tpl = "/api/v1/templates"
    assert (await client.get(url + "/count", headers=a)).json() == {"count": 0}
    assert (await client.get(url + "/rest-suggestion?reps=5")).json()["suggested_rest_seconds"] > 0
    key = (await client.post("/api/v1/exercises", headers=a, json={"name": "Test"})).json()["id"]
    data = {"name": "Training", "items": [{"exercise_id": key, "target_sets": 4, "target_reps": 8}]}
    original = (await client.post(tpl, headers=a, json=data)).json()
    path = tpl + "/" + original["id"]
    assert (await client.post(path + "/duplicate", headers=b)).status_code == 404
    clone = (await client.post(path + "/duplicate", headers=a)).json()
    assert clone["items"][0]["target_sets"] == 4
    assert clone["items"][0]["id"] != original["items"][0]["id"]
    assert (await client.delete("/api/v1/exercises/" + key, headers=a)).status_code == 409
    payload = {
        "title": "Einheit",
        "performed_at": str(date.today()),
        "duration_minutes": 40,
        "sets": [{"exercise_id": key, "set_number": 1, "reps": 8, "weight_kg": 30}],
    }
    saved = (await client.post(url, headers=a, json=payload)).json()
    entry = url + "/" + saved["id"]
    assert (await client.get(entry + "/metrics", headers=a)).json()["total_volume_kg"] == 240
    assert (await client.patch(entry, headers=b, json={"title": "Fremd"})).status_code == 404
    assert (await client.patch(entry, headers=a, json={"duration_minutes": None})).json()[
        "duration_minutes"
    ] is None
    assert (await client.delete(entry, headers=a)).status_code == 204
    assert (await client.get(entry, headers=a)).status_code == 404
