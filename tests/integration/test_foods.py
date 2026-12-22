from uuid import uuid4

import httpx
import pytest

from app.core.security import create_access_token
from app.domain.nutrition.foods import normalize, portion
from app.infrastructure import open_food_facts as off
from app.schemas.food import Portion
from tests.integration.test_daily import login

CODE = "12345678"
RAW = {
    "code": CODE,
    "product_name": "Chicken",
    "product_name_de": "Hähnchenbrust",
    "brands": ["xx:Marke"],
    "nutrition_data_per": "100g",
    "nutriments": {
        "energy-kcal_100g": 120,
        "proteins_100g": 23,
        "fat_100g": 2.6,
        "carbohydrates_100g": 0,
    },
}
URL = "/api/v1/foods"
DAY = "/api/v1/daily/2026-02-01"


@pytest.fixture(autouse=True)
def clear():
    off._cache.clear()
    for calls in off._calls.values():
        calls.clear()


@pytest.fixture
async def users(client):
    result = []
    for name in ("Tim", "Anne"):
        email = name + "@example.com"
        pw = "SecurePass123!"
        await client.post(
            "/api/v1/auth/register", json={"email": email, "password": pw, "full_name": name}
        )
        token = await client.post("/api/v1/auth/login", data={"username": email, "password": pw})
        result.append({"Authorization": "Bearer " + token.json()["access_token"]})
    return result


def test_quality():
    p = normalize(RAW)
    assert p.sugar is None and p.carbs == 0
    assert normalize({**RAW, "nutrition_data_per": "serving"}).unit is None
    assert normalize({**RAW, "nutriments": {"energy-kj_100g": 418.4}}).kcal == 100
    assert normalize({**RAW, "nutriments": {"proteins_100g": -1}}).protein is None
    modern = normalize(
        {
            **RAW,
            "nutrition": {
                "aggregated_set": {
                    "per": "100ml",
                    "nutrients": {
                        "energy-kcal": {"unit": "kcal", "value": 33},
                        "proteins": {"source": "estimate", "value": 2, "unit": "g"},
                    },
                }
            },
        }
    )
    assert modern.unit == "ml" and modern.kcal == 33 and modern.protein is None and modern.warning


@pytest.mark.parametrize("amount,kcal,fat", [(200, 240, 5.2), (50, 60, 1.3), (12.5, 15, 0.33)])
def test_scale(amount, kcal, fat):
    b = Portion(
        food_id=uuid4(), version="v", quantity=amount, quantity_unit="ml", meal_type="Snack"
    )
    p = normalize({**RAW, "nutrition_data_per": "100ml"})
    assert (portion(p, b).kcal, portion(p, b).fat) == (kcal, fat)
    with pytest.raises(ValueError):
        portion(normalize(RAW), b)
    with pytest.raises(ValueError):
        portion(normalize({**RAW, "nutrition_data_per": "100ml", "nutriments": {}}), b)
    ambiguous = normalize({**RAW, "product_quantity_unit": "ml"})
    with pytest.raises(ValueError):
        portion(ambiguous, b)
    assert portion(ambiguous, b.model_copy(update={"confirmed": True})).kcal == kcal


@pytest.mark.asyncio
async def test_food_flow(client, users, monkeypatch):
    calls = []

    async def fetch(url, params):
        calls.append(url)
        return {"hits": [RAW, RAW]} if url == off.SEARCH else {"product": RAW}

    monkeypatch.setattr(off, "fetch", fetch)
    a, b = users
    assert (await client.get(URL + "/search?q=Reis")).status_code == 401
    for term in ("Reis", "reis"):
        hits = (await client.get(URL + "/search", params={"q": term}, headers=a)).json()
        assert len(hits) == 1 and hits[0]["name"] == "Hähnchenbrust"
    path = URL + "/barcode/" + CODE
    product = (await client.get(path, headers=a)).json()
    off._cache.clear()
    assert (await client.get(path, headers=b)).json() == product
    assert calls == [off.SEARCH, off.PRODUCT + CODE]
    assert (await client.get(URL + "/" + product["id"], headers=a)).json() == product
    data = {
        "food_id": product["id"],
        "quantity": 200,
        "quantity_unit": "g",
        "version": product["version"],
        "meal_type": "Mittagessen",
    }
    for patch, status in [
        ({"quantity": -2}, 422),
        ({"quantity_unit": "ml"}, 422),
        ({"version": "old"}, 409),
        ({"kcal": 0}, 422),
        ({"food_id": str(uuid4())}, 404),
    ]:
        assert (
            await client.post(DAY + "/meals", headers=a, json={**data, **patch})
        ).status_code == status
    profile = {
        "weight": 70,
        "height": 180,
        "age": 30,
        "sex": "m",
        "activity": "medium",
        "protein": 100,
        "carbs": 200,
        "fat": 70,
        "steps": 8000,
        "kcal": 2000,
    }
    await client.put(DAY + "/profile", headers=a, json=profile)
    await client.post(
        DAY + "/meals",
        headers=a,
        json={"name": "Obst", "kcal": 100, "protein": 1, "carbs": 23, "fat": 0},
    )
    r = (await client.post(DAY + "/meals", headers=a, json=data)).json()
    assert (
        r["totals"] == {"kcal": 340, "protein": 47, "carbs": 23, "fat": 5.2}
        and r["remaining"] == 1660
    )
    entry = next(x for x in r["meals"] if x["food_id"])
    assert entry["quantity"] == 200 and entry["meal_type"] == "Mittagessen"
    assert (await client.get(DAY, headers=b)).json()["meals"] == []
    path = DAY + "/meals/" + entry["id"]
    assert (await client.delete(path, headers=b)).status_code == 404
    assert (await client.delete(path, headers=a)).json()["remaining"] == 1900


@pytest.mark.asyncio
async def test_unavailable(client, monkeypatch):
    headers = {"Authorization": "Bearer " + create_access_token(str(uuid4()))}
    assert (await client.get(URL + "/barcode/" + CODE, headers=headers)).status_code == 401
    headers = await login(client, "shopper")

    async def fetch(url, params):
        if url == off.SEARCH:
            raise httpx.ReadTimeout("timeout")
        return {"result": {"id": "product_not_found"}}

    monkeypatch.setattr(off, "fetch", fetch)
    assert (await client.get(URL + "/barcode/" + CODE, headers=headers)).status_code == 404
    assert (await client.get(URL + "/barcode/abc", headers=headers)).status_code == 422
    for _i in range(10):
        assert (await client.get(URL + "/search?q=abc", headers=headers)).status_code == 503
    assert (await client.get(URL + "/search?q=abc", headers=headers)).status_code == 429
