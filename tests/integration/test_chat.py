import json

import httpx
import pytest

from app.application.services import chat_service as service
from app.core.config import get_settings
from tests.integration.test_daily import login


@pytest.mark.asyncio
async def test_chat(client, monkeypatch, db_session):
    cfg = get_settings()
    monkeypatch.setattr(cfg, "gemini_api_key", "test")
    a, b = await login(client, "anna"), await login(client, "bob")
    await db_session.commit()
    prompts = []

    async def stream(messages):
        prompts.append(messages)
        yield "Hallo"
        yield " Welt"

    monkeypatch.setattr(service, "generate", stream)
    url = "/api/v1/ai/"

    async def ask(h, **body):
        return await client.post(url + "coach", headers=h, json=body)

    assert (await ask({}, message="h")).status_code == 401
    first = await ask(a, message="Frage")
    events = [json.loads(line) for line in first.text.splitlines()]
    assert events[0] == {"delta": "Hallo"} and events[1] == {"delta": " Welt"}
    state = events[-1]
    path = url + "chats/" + state["id"]
    assert prompts[0][-1]["content"] == "Frage"
    assert (await client.get(path, headers=b)).status_code == 404
    assert (await client.delete(path, headers=b)).status_code == 404
    assert (await ask(b, **state, message="X")).status_code == 404
    assert (await client.get(url + "chats", headers=b)).json() == []
    second = await ask(a, **state, message="Mehr", fitness=True)
    assert (
        prompts[-1][-2]["content"] == "Hallo Welt"
        and "FitTrack-Daten" in prompts[-1][-1]["content"]
    )
    assert (await ask(a, **state, message="alt")).status_code == 409
    await ask(a, **json.loads(second.text.splitlines()[-1]), retry=True)
    assert prompts[-1][-1]["content"] == "Mehr"
    assert len((await client.get(path, headers=a)).json()["messages"]) == 4

    async def fail(messages):
        yield "partial"
        raise RuntimeError("private")

    monkeypatch.setattr(service, "generate", fail)
    failed = await ask(a, **dict(state, version=3), message="Test")
    assert "error" in failed.text and "private" not in failed.text
    assert (await client.get(path, headers=a)).json()["version"] == 3
    assert (await client.delete(path, headers=a)).status_code == 204
    assert (await client.get(path, headers=a)).status_code == 404


@pytest.mark.asyncio
async def test_provider(monkeypatch):
    monkeypatch.setattr(get_settings(), "gemini_api_key", "test")

    def reply(request):
        assert request.headers["authorization"] == "Bearer test"
        assert json.loads(request.content)["stream"]
        return httpx.Response(
            200, text='data: {"choices":[{"delta":{"content":"A"}}]}\n\ndata: [DONE]\n'
        )

    factory = httpx.AsyncClient
    monkeypatch.setattr(
        httpx, "AsyncClient", lambda **kw: factory(transport=httpx.MockTransport(reply), **kw)
    )
    assert [s async for s in service.generate([])] == ["A"]


def test_context_limits():
    history = [
        {"role": role, "content": str(i)} for i in range(10) for role in ("user", "assistant")
    ]
    prompt = service.context(history, "Next", None)
    assert prompt[1:-1] == history[-12:]
    assert prompt[-1]["content"] == "Next"
    history[-1]["content"] = "x" * 12001
    assert len(service.context(history, "Next", None)) == 2


@pytest.mark.asyncio
@pytest.mark.parametrize("status", [200, 429, 403])
async def test_workers_ai(monkeypatch, status):
    cfg = get_settings()
    monkeypatch.setattr(cfg, "cloudflare_account_id", "a" * 32)
    monkeypatch.setattr(cfg, "cloudflare_ai_token", "test-token")
    assert cfg.chat_provider == "Cloudflare Workers AI"

    def reply(request):
        assert request.url.host == "api.cloudflare.com"
        assert request.url.path.endswith("/ai/v1/chat/completions")
        assert request.headers["authorization"] == "Bearer test-token"
        assert json.loads(request.content)["model"] == cfg.cloudflare_ai_model
        return httpx.Response(
            status, text='data: {"choices":[{"delta":{"content":"Test"}}]}\n\ndata: [DONE]\n'
        )

    factory = httpx.AsyncClient
    monkeypatch.setattr(
        httpx, "AsyncClient", lambda **kw: factory(transport=httpx.MockTransport(reply), **kw)
    )
    if status == 200:
        assert [x async for x in service.generate([])] == ["Test"]
    else:
        with pytest.raises(service.ProviderError):
            await anext(service.generate([]))
