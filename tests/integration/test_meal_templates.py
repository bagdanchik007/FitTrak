import pytest

from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_meal_templates(client):
    a, b = await login(client, "recipe-a"), await login(client, "recipe-b")
    root = "/api/v1/meal-templates"
    day = "2026-01-03"
    daily = "/api/v1/daily/" + day
    assert (await client.get(root)).status_code == 401
    for name in ["Haferflocken", "Milch"]:
        res = await client.post(
            daily + "/meals",
            headers=a,
            json={
                "name": name,
                "kcal": 100,
                "protein": 3.5,
                "carbs": 10,
                "fat": 5,
                "meal_type": "Frühstück",
            },
        )
    ids = [m["id"] for m in res.json()["meals"]]
    body = {"day": day, "name": "Frühstück", "meal_ids": ids}
    for patch in [
        {"name": " "},
        {"meal_ids": []},
        {"meal_ids": ids * 2},
        {"day": "2026-01-04"},
    ]:
        assert (await client.post(root, headers=a, json={**body, **patch})).status_code == 422
    assert (await client.post(root, headers=b, json=body)).status_code == 422
    saved = (await client.post(root, headers=a, json=body)).json()
    path = root + "/" + saved["id"]
    assert saved["totals"]["kcal"] == 200
    assert (await client.get(root, headers=b)).json() == []
    assert (await client.patch(path, headers=b, json={"favorite": True})).status_code == 404
    assert (await client.post(path + "/apply/" + day, headers=b)).status_code == 404
    assert (await client.delete(path, headers=b)).status_code == 404
    await client.patch(path, headers=a, json={"favorite": True})
    assert (await client.get(root, headers=a)).json()[0]["favorite"]
    await client.delete(daily + "/meals/" + ids[0], headers=a)
    result = (await client.post(path + "/apply/2026-01-04", headers=a)).json()
    assert len(result["meals"]) == 2 and result["totals"]["protein"] == 7
    assert all(m["meal_type"] == "Frühstück" and m["id"] not in ids for m in result["meals"])
    assert (await client.delete(path, headers=a)).status_code == 204
    assert (await client.get(root, headers=a)).json() == []
    assert (await client.get(daily, headers=a)).json()["totals"]["kcal"] == 100
