from typing import Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, Field, field_validator

Category = Literal["workout", "food", "steps", "goals", "week", "water"]


class PushSettings(BaseModel):
    zone: str = Field(max_length=80)
    categories: set[Category] = Field(min_length=1)
    hour: int = Field(ge=0, le=23)
    quiet_from: int = Field(ge=0, le=23)
    quiet_to: int = Field(ge=0, le=23)

    @field_validator("zone")
    @classmethod
    def timezone(cls, value):
        try:
            ZoneInfo(value)
        except (ValueError, ZoneInfoNotFoundError):
            raise ValueError("Zeitzone unbekannt") from None
        return value


class Subscription(PushSettings):
    token: str = Field(pattern=r"^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]{10,180}\]$", repr=False)
