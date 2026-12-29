from datetime import date

import pytest

from app.domain.exercise.guides import GUIDES
from app.domain.exercise.involvement import MOVEMENTS
from tests.integration.test_daily import login


def test_shares():
    assert set(GUIDES) == set(MOVEMENTS)
    for targets in MOVEMENTS.values():
        shares = targets.shares()
        assert sum(shares.values()) == pytest.approx(1)
        assert all(shares[p] > shares[s] for p in targets.primary for s in targets.secondary)


@pytest.mark.asyncio
async def test_muscle_load(client):
    a, b = await login(client, "academy"), await login(client, "other")
    path = "/api/v1/progress/muscle-load"
    assert (await client.get(path)).status_code == 401
    assert (await client.get(path + "?days=8", headers=a)).status_code == 422
    catalog = (await client.post("/api/v1/exercises/seed-defaults", headers=a)).json()
    bench = next(x for x in catalog if x["name"] == "Bench Press")
    assert bench["muscles"]["secondary"] == ["triceps", "anterior"]
    key = bench["id"]
    w = (
        await client.post(
            "/api/v1/workouts",
            headers=a,
            json={"title": "Test", "performed_at": date.today().isoformat()},
        )
    ).json()
    url = "/api/v1/workouts/" + w["id"] + "/sets"
    for i, (kg, reps) in enumerate([(50, 8), (60, 5), (None, 10)], 1):
        body = {"set_number": i, "reps": reps, "weight_kg": kg, "exercise_id": key}
        assert (await client.post(url, headers=b, json=body)).status_code == 404
        assert (await client.post(url, headers=a, json=body)).status_code == 204
        assert (await client.post(url, headers=a, json=body)).status_code == 409
    for period in ("7", "30", "90", "all"):
        data = (await client.get(path + "?days=" + period, headers=a)).json()["muscles"]
        assert sum(m["volume"] or 0 for m in data) == 700
        chest = next(m for m in data if m["group"] == "chest")
        assert chest["volume"] == 525 and chest["sets"] == 3 and chest["reps"] == 23
        assert chest["sessions"] == 1 and chest["unweighted_sets"] == 1
        assert 0 < chest["score"] <= 100
    assert not any(m["sets"] for m in (await client.get(path, headers=b)).json()["muscles"])
    p = (await client.post("/api/v1/templates", headers=a, json={"name": "Test"})).json()
    url = "/api/v1/templates/" + p["id"] + "/items"
    for who, code in [(b, 404), (a, 204), (a, 409)]:
        assert (await client.post(url, headers=who, json={"exercise_id": key})).status_code == code
