"""WebSocket live workout session tracking."""

import asyncio
import json
import time

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect

from app.application.services.live_session_hub import live_session_hub
from app.core.dependencies import CurrentUserId, get_current_user_id
from app.core.security import decode_token
from app.infrastructure.database.session import AsyncSessionLocal

router = APIRouter(tags=["Live Session"])


@router.websocket("/ws/live-session")
async def live_session_ws(websocket: WebSocket) -> None:
    """Native clients use Authorization. Retain the browser transport."""
    scheme, _, value = websocket.headers.get("authorization", "").partition(" ")
    protocols = websocket.scope.get("subprotocols", [])
    token = value if scheme.lower() == "bearer" else websocket.query_params.get("token")
    if len(protocols) == 2 and protocols[0] == "fittrack":
        token = protocols[1]
    if not token:
        await websocket.close(code=4401)
        return
    try:
        async with AsyncSessionLocal() as db:
            user_id = str(await get_current_user_id(token, db))
        expires = float((decode_token(token) or {}).get("exp", 0))
    except HTTPException:
        await websocket.close(code=4401)
        return

    await live_session_hub.connect(user_id, websocket)
    await websocket.send_text(
        json.dumps({"type": "connected", "session": live_session_hub.active_session(user_id)})
    )
    try:
        while True:
            raw = await asyncio.wait_for(websocket.receive_text(), max(0, expires - time.time()))
            try:
                payload = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_text(json.dumps({"type": "error", "detail": "invalid_json"}))
                continue
            snapshot = await live_session_hub.handle_event(
                user_id, payload if isinstance(payload, dict) else {}
            )
            await websocket.send_text(json.dumps({"type": "ack", "session": snapshot}))
    except TimeoutError:
        await websocket.close(code=4401)
    except WebSocketDisconnect:
        pass
    finally:
        await live_session_hub.disconnect(user_id, websocket)


@router.get("/live-session/status")
async def live_session_status(user_id: CurrentUserId) -> dict:
    """HTTP snapshot of the caller's active live session (if any)."""
    session = live_session_hub.active_session(str(user_id))
    return {"active": session is not None, "session": session}
