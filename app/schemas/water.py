from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class WaterInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ml: int = Field(strict=True, ge=1, le=5000)


class WaterPreferences(BaseModel):
    model_config = ConfigDict(extra="forbid")
    goal_ml: int | None = Field(strict=True, ge=1, le=10000)
    reminder_hour: int | None = Field(strict=True, ge=0, le=23)


class WaterReading(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    ml: int
    created_at: datetime


class WaterReport(WaterPreferences):
    day: date
    total_ml: int
    week: dict[date, int]
    entries: list[WaterReading]
