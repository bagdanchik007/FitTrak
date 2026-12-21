from pydantic import BaseModel


class WearableStatus(BaseModel):
    provider: str | None
    connected: bool


class Insights(BaseModel):
    training: str
    recovery: str
    steps: str
    nutrition: str
    external_available: bool
    wearable: WearableStatus


class CoachAnswer(BaseModel):
    reply: str
    engine: str
