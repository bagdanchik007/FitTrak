"""Simple in-memory rate limiting helper (portfolio-friendly, not production-grade)."""

import time
from collections import defaultdict
from math import ceil
from threading import Lock

from fastapi import HTTPException, Request, status

# path -> list of timestamps
_hits: dict[str, list[float]] = defaultdict(list)
_lock = Lock()


def rate_limit(max_requests: int = 60, window_seconds: int = 60):
    """Dependency factory for basic IP-based rate limiting."""

    async def dependency(request: Request) -> None:
        client = request.client.host if request.client else "unknown"
        key = f"{client}:{request.url.path}"
        now = time.monotonic()
        with _lock:
            window = [t for t in _hits[key] if now - t < window_seconds]
            if len(window) >= max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Zu viele Anfragen. Bitte später erneut versuchen.",
                    headers={"Retry-After": str(max(1, ceil(window_seconds - (now - window[0]))))},
                )
            window.append(now)
            _hits[key] = window

    return dependency
