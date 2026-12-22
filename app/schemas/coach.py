from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class WearableStatus(BaseModel):
    provider: str | None
    connected: bool


class Insights(BaseModel):
    training: str
    recovery: str
    steps: str
    nutrition: str
    external_available: bool
    external_provider: str | None = None
    wearable: WearableStatus


class CoachBody(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    id: UUID | None = None
    version: int = Field(default=0, ge=0)
    message: str = Field(default="", max_length=2000)
    retry: bool = False
    fitness: bool = False


class ChatSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    version: int
    title: str
    updated_at: datetime


class ChatDetail(ChatSummary):
    messages: list[dict[str, str]]
