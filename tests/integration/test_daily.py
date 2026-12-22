from datetime import date

import pytest

from app.domain.nutrition.daily import maintenance


async def login(client, name):
    email = f"{name}@test.com"
    password = "SecurePass123!"
    await client.post(
        "/api/v1/auth/register", json={"email": email, "password": password, "full_name": name}
    )
    res = await client.post("/api/v1/auth/login", data={"username": email, "password": password})
    return {"Authorization": "Bearer " + res.json()["access_token"]}


@pytest.mark.asyncio
async def test_daily(client):
    a, b = await login(client, "anna"), await login(client, "bob")
    url = f"/api/v1/daily/{date.today()}"
    assert (await client.get(url)).status_code == 401
    assert (
        await client.put(url + "/steps", headers=a, json={"steps": -1, "stride_cm": 75})
    ).status_code == 422
    for steps in (0, 10000):
        r = await client.put(url + "/steps", headers=a, json={"steps": steps, "stride_cm": 75})
        assert r.json()["distance"] == steps * 0.00075
    p = {
        "weight": 70,
        "height": 180,
        "age": 30,
        "sex": "m",
        "activity": "medium",
        "protein": 100,
        "carbs": 200,
        "fat": 70,
        "steps": 8000,
    }
    assert (await client.put(url + "/profile", headers=a, json=p)).json()["estimate"] == 2520
    assert maintenance(70, 180, 30, "w", "low") == 1817
    m = {"name": "Suppe", "kcal": 250, "protein": 12.5, "carbs": 30, "fat": 9}
    for i in (1, 2):
        data = (await client.post(url + "/meals", headers=a, json=m)).json()
        assert data["totals"]["protein"] == i * 12.5
    other = (await client.get(url, headers=b)).json()
    assert not other["meals"] and other["profile"] is other["log"] is None
    item = url + "/meals/" + data["meals"][0]["id"]
    assert (await client.delete(item, headers=b)).status_code == 404
    assert (await client.delete(item, headers=a)).json()["totals"]["kcal"] == 250
