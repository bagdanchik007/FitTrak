import pytest

from app.application.services.catalog_service import DEFAULT_EXERCISES
from app.domain.exercise.guides import GUIDES
from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_catalog_ownership_and_favorites(client):
    a, b = await login(client, "guides"), await login(client, "second")
    base = "/api/v1/exercises"
    rows = (await client.post(base + "/seed-defaults", headers=a)).json()
    assert len(rows) == len(DEFAULT_EXERCISES) == len(GUIDES)
    assert all(x["description"] and x["guide"]["secondary"] for x in rows)
    assert all(len(x["guide"]["steps"]) == 3 and x["guide"]["correction"] for x in rows)
    bench = next(x for x in rows if x["name"] == "Bench Press")
    assert bench["guide"]["author"] == "Everkinetic"
    assert (await client.post(base + "/seed-defaults", headers=a)).json() == []
    fav = "/api/v1/favorites"
    key = bench["id"]
    assert (await client.post(fav, headers=b, json={"exercise_id": key})).status_code == 404
    assert (await client.post(fav, headers=a, json={"exercise_id": key})).status_code == 201
    assert (await client.get(fav + "/count", headers=a)).json()["count"] == 1
    assert (await client.patch(base + "/" + key, headers=a, json={"name": "Eigene Übung"})).json()[
        "guide"
    ] is None
    assert (await client.delete(base + "/" + key, headers=a)).status_code == 204
    assert (await client.get(fav, headers=a)).json() == []
    assert (await client.post(base, headers=a, json={"name": "   "})).status_code == 422
