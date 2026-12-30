import base64
import io
import json

import httpx
import pytest
from PIL import Image

from app.application.services import vision
from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_photo(client, monkeypatch):
    path = "/api/v1/ai/meal-photo"
    a = await login(client, "photo")
    b = await login(client, "viewer")
    buf = io.BytesIO()
    Image.new("RGB", (32, 32)).save(buf, "JPEG", exif=b"Exif\\0\\0PRIVATE")
    data = {"image": base64.b64encode(buf.getvalue()).decode(), "consent": True}

    async def send(user, **changes):
        return await client.post(path, headers=user, json=data | changes)

    assert (await send({})).status_code == 401
    assert (await send(a, image="abcd")).status_code == 422
    assert (await send(a, consent=False)).status_code == 422

    async def predict(raw, note, lang):
        assert lang == "de"
        assert b"PRIVATE" not in raw
        if note == "timeout":
            raise httpx.ReadTimeout("private")
        if note == "broken":
            return "{}"
        return json.dumps(
            {
                "items": [
                    {
                        "name": "Reis",
                        "grams": 120,
                        "low": 90,
                        "high": 150,
                        "kcal": 130,
                        "carbs": 28,
                        "fat": 0.3,
                        "protein": 3,
                    }
                ],
                "questions": ["Öl?"],
            }
        )

    monkeypatch.setattr(vision, "predict", predict)
    assert (await send(a, context="timeout")).status_code == 504
    assert (await send(a, context="broken")).status_code == 502
    draft = (await send(a)).json()
    assert draft["items"][0]["grams"] == 120
    daily = "/api/v1/daily/2026-04-04"
    assert (await client.get(daily, headers=a)).json()["meals"] == []
    payload = {
        "submission_id": draft["submission_id"],
        "name": "Foto · geschätzt · Reis",
        "kcal": 156,
        "protein": 3.6,
        "carbs": 33.6,
        "fat": 0.36,
    }
    for _ in range(2):
        result = await client.post(daily + "/meals", headers=a, json=payload)
        assert result.json()["totals"]["kcal"] == 156
    assert (await client.get(daily, headers=b)).json()["meals"] == []
    from app.core.rate_limit import _hits

    _hits.clear()
    assert (await send(b)).status_code == 200
    for _ in range(5):
        assert (await send(a)).status_code == 409
    assert (await send(a)).status_code == 429
    _hits.clear()
    assert (await send(a)).status_code == 409


def test_photo_rejects_tiff_before_conversion():
    from fastapi import HTTPException

    buf = io.BytesIO()
    Image.new("RGB", (4, 4)).save(buf, "TIFF")
    with pytest.raises(HTTPException) as exc:
        vision.clean(base64.b64encode(buf.getvalue()).decode())
    assert exc.value.status_code == 422


@pytest.mark.asyncio
async def test_workers_photo(monkeypatch):
    from types import SimpleNamespace

    from fastapi import HTTPException

    cfg = SimpleNamespace(
        cloudflare_ai_token="mock",
        cloudflare_account_id="a" * 32,
        cloudflare_ai_model="vision",
        vision_model=None,
    )
    monkeypatch.setattr(vision, "get_settings", lambda: cfg)
    status = 200

    async def post(self, url, *, json, headers):
        assert (
            url
            == f"https://api.cloudflare.com/client/v4/accounts/{cfg.cloudflare_account_id}/ai/v1/chat/completions"
        )
        assert headers["Authorization"] == "Bearer mock"
        assert json["model"] == "vision"
        assert "language fr" in json["messages"][0]["content"]
        assert (
            json["messages"][1]["content"][1]["image_url"]["url"] == "data:image/jpeg;base64,YQ=="
        )
        return httpx.Response(
            status,
            request=httpx.Request("POST", url),
            json={
                "choices": [{"message": {"content": '```json\n{"items":[],"questions":[]}\n```'}}]
            },
        )

    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    assert vision.Estimate.model_validate_json(await vision.predict(b"a", "", "fr")).items == []
    for code, expected in [(429, 429), (403, 503)]:
        status = code
        with pytest.raises(HTTPException) as exc:
            await vision.predict(b"a", "", "fr")
        assert exc.value.status_code == expected
