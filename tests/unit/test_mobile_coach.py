from datetime import timedelta
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest
from fastapi import WebSocketDisconnect

from app.api.v1 import live
from app.core.security import create_access_token, create_refresh_token


@pytest.mark.asyncio
@pytest.mark.parametrize("kind", ["browser", "native", "refresh", "deleted", "expired"])
async def test_live_access(kind, monkeypatch):
    uid = uuid4()
    token = (create_refresh_token if kind == "refresh" else create_access_token)(uid)
    if kind == "expired":
        token = create_access_token(uid, timedelta(minutes=-1))
    session = MagicMock()
    session.return_value.__aenter__.return_value.scalar.return_value = (
        None if kind == "deleted" else uid
    )
    monkeypatch.setattr(live, "AsyncSessionLocal", session)
    ws = AsyncMock()
    ws.headers = {} if kind == "browser" else {"authorization": "Bearer " + token}
    ws.query_params = {}
    ws.scope = {"subprotocols": ["fittrack", token] if kind == "browser" else []}
    ws.receive_text.side_effect = WebSocketDisconnect()
    await live.live_session_ws(ws)
    if kind in {"refresh", "deleted", "expired"}:
        ws.close.assert_awaited_once_with(code=4401)
        ws.accept.assert_not_awaited()
    elif kind == "browser":
        ws.accept.assert_awaited_once_with(subprotocol="fittrack")
    else:
        ws.accept.assert_awaited_once_with()
