from datetime import date, timedelta

import pytest

from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_real_set_records_and_range(client):
    a = await login(client, "analyst")
    b = await login(client, "other")
    ex = (
        await client.post(
            "/api/v1/exercises", headers=a, json={"name": "Rudern", "muscle_group": "back"}
        )
    ).json()
    for ago, kg, reps in [(7, 100, 3), (0, 50, 12), (-1, 200, 5), (0, None, 6)]:
        r = await client.post(
            "/api/v1/workouts",
            headers=a,
            json={
                "title": "Training",
                "performed_at": str(date.today() - timedelta(days=ago)),
                "sets": [{"exercise_id": ex["id"], "set_number": 1, "weight_kg": kg, "reps": reps}],
            },
        )
        assert r.status_code == 201
    url = "/api/v1/progress/"
    day = str(date.today())
    info = (await client.get(url + "analysis?days=7", headers=a)).json()
    assert info["as_of"] == day
    assert info["muscles"] == [
        {
            "group": "back",
            "sets": 2,
            "volume": 600,
            "rest_days": 0,
            "exercises": ["Rudern"],
            "daily_sets": {day: 2},
        }
    ]
    assert len(info["volume"]) == 7 and info["volume"][day] == 600
    assert info["strength"][0]["estimated"] == {day: 70}
    other = (await client.get(url + "analysis", headers=b)).json()
    assert other["strength"] == other["muscles"] == []
    month = (await client.get(url + "analysis?days=30", headers=a)).json()
    assert month["muscles"][0]["daily_sets"] == {
        day: 2,
        str(date.today() - timedelta(days=7)): 1,
    }
    assert (await client.get(url + "analysis?days=8", headers=a)).status_code == 422
    summary = (await client.get(url + "summary?days=7", headers=a)).json()
    assert len(summary["volume_last_30_days"]) == 1
    assert summary["personal_records"][0]["estimated_1rm"] == 110
    assert summary["total_volume_kg"] == 900
