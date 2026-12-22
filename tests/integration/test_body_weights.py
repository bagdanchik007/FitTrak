import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_log_body_weight(client: AsyncClient):
    await client.post(
        "/api/v1/auth/register",
        json={"email": "bw@test.com", "password": "SecurePass123!", "full_name": "B"},
    )
    login = await client.post(
        "/api/v1/auth/login",
        data={"username": "bw@test.com", "password": "SecurePass123!"},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    resp = await client.post(
        "/api/v1/body-weights",
        json={"recorded_at": "2026-09-01", "weight_kg": 82.3},
        headers=headers,
    )
    assert resp.status_code == 201
    assert resp.json()["weight_kg"] == 82.3


@pytest.mark.asyncio
async def test_weight_week_boundary(client):
    from datetime import date, timedelta

    from tests.integration.test_daily import login

    headers = await login(client, "weight")
    url = "/api/v1/body-weights"
    assert (await client.get(url + "/week-delta", headers=headers)).json()["samples"] == 0
    for ago, kg in [(7, 70), (6, 71), (0, 72), (-1, 73)]:
        await client.post(
            url,
            headers=headers,
            json={"recorded_at": str(date.today() - timedelta(days=ago)), "weight_kg": kg},
        )
    result = (await client.get(url + "/week-delta", headers=headers)).json()
    assert result["samples"] == 2
    assert result["delta_kg"] == 1
