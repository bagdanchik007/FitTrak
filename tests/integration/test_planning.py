from datetime import date, timedelta

import pytest

from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_planning(client):
    a, b = await login(client, "anna"), await login(client, "bob")
    ex = "/api/v1/exercises"
    tpl = "/api/v1/templates"
    options = {"goal": "Kraft", "level": "Einstieg", "days": 3, "equipment": ["dumbbell"]}
    r = await client.post(tpl + "/generate", headers=a, json=options)
    assert r.status_code == 201, r.text
    plans = r.json()
    assert len(plans) == 3
    assert (await client.get(tpl, headers=b)).json() == []
    assert (await client.post(ex + "/seed-defaults", headers=a)).json() == []
    page = (await client.get(ex + "?equipment=dumbbell", headers=a)).json()
    ids = {e["id"] for e in page["items"]}
    for plan in plans:
        assert len(plan["items"]) >= 3
        for item in plan["items"]:
            assert item["exercise_id"] in ids
            assert (item["target_sets"], item["target_reps"]) == (2, 5)
    key = next(iter(ids))
    assert (await client.get(ex + "/search?q=heben", headers=a)).json()
    assert (await client.get(ex, headers=b)).json()["total"] == 0
    assert (await client.patch(ex + "/" + key, headers=b, json={"name": "Nein"})).status_code == 404
    assert (await client.get(ex + "/" + key, headers=b)).status_code == 404
    assert (
        await client.post(tpl, headers=b, json={"name": "Test", "items": [{"exercise_id": key}]})
    ).status_code == 404
    for ago in (2, 1):
        payload = {
            "title": "Test",
            "performed_at": str(date.today() - timedelta(days=ago)),
            "sets": [{"exercise_id": key, "set_number": 1, "reps": 12, "weight_kg": 10}],
        }
        assert (await client.post("/api/v1/workouts", headers=a, json=payload)).status_code == 201
    assert "Gewichtsstufe" in (await client.get(tpl + "/progression", headers=a)).json()[key]
    assert not (await client.get(tpl + "/progression", headers=b)).json()


def test_empty_equipment_pool_does_not_select_empty_groups():
    from app.domain.plan.program import schedule
    from app.schemas.template import PlanRequest

    options = PlanRequest(goal="Kraft", level="Einstieg", days=1, equipment=["dumbbell"])
    assert list(schedule(options, [])) == [[]]
