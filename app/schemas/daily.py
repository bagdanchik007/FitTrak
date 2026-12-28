from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from app.schemas.food import Category, Unit


class Profile(BaseModel):
    weight: float = Field(ge=30, le=400)
    height: int = Field(ge=100, le=250)
    age: int = Field(ge=18, le=110)
    sex: Literal["m", "w"]
    activity: Literal["low", "medium", "high"]
    steps: int = Field(gt=0, le=200000)
    kcal: int | None = Field(default=None, gt=0, le=20000)
    protein: int = Field(gt=0, le=1000)
    carbs: int = Field(gt=0, le=2000)
    fat: int = Field(gt=0, le=1000)


class Steps(BaseModel):
    steps: int = Field(ge=0, le=200000)
    stride_cm: float = Field(ge=10, le=200)


class Meal(BaseModel):
    meal_type: Category | None = None
    model_config = ConfigDict(str_strip_whitespace=True, from_attributes=True, extra="forbid")
    name: str = Field(min_length=1, max_length=120)
    kcal: int = Field(ge=0, le=20000)
    protein: float = Field(ge=0, le=1000)
    carbs: float = Field(ge=0, le=2000)
    fat: float = Field(ge=0, le=1000)


class MealInput(Meal):
    submission_id: UUID | None = None


class MealEntry(Meal):
    id: UUID
    food_id: UUID | None = None
    quantity: float | None = None
    quantity_unit: Unit | None = None


class ImportSteps(Steps):
    day: date
    source: Literal["healthkit", "health_connect", "pedometer"]
    observed_at: AwareDatetime
    distance_m: float | None = Field(default=None, ge=0, le=500000)
    active_kcal: float | None = Field(default=None, ge=0, le=30000)


class Reading(Steps):
    source: str
    synced_at: datetime | None
    distance_m: float | None
    active_kcal: float | None


class DailyReport(BaseModel):
    profile: Profile | None
    estimate: int | None
    log: Reading | None
    activity_kcal: float | None = None
    distance: float | None
    meals: list[MealEntry]
    totals: dict[str, float]
    remaining: float | None = None


class TemplateInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    name: str = Field(min_length=1, max_length=100)
    day: date
    meal_ids: list[UUID] = Field(min_length=1, max_length=30)
    favorite: bool = False


class TemplateMeal(Meal):
    food_id: UUID | None = None
    quantity: float | None = None
    quantity_unit: Unit | None = None


class SavedMealTemplate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    favorite: bool
    items: list[TemplateMeal]
    totals: dict[str, float]


class FavoriteChange(BaseModel):
    favorite: bool = Field(strict=True)
