"""Boundary for future adapters. Never treat missing data as zero."""

from datetime import date
from typing import Protocol
from uuid import UUID


class WearableProvider(Protocol):
    name: str

    async def connected(self, user_id: UUID) -> bool: ...

    async def measured_steps(self, user_id: UUID, day: date) -> int | None: ...


async def wearable_status(user_id: UUID, provider: WearableProvider | None = None) -> dict:
    if provider is None:
        return {"provider": None, "connected": False}
    return {"provider": provider.name, "connected": await provider.connected(user_id)}
