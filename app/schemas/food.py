from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

Unit = Literal["g", "ml"]
Category = Literal["Frühstück", "Mittagessen", "Abendessen", "Snack"]


class Product(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)
    barcode: str = Field(pattern=r"^[0-9]{8,14}$")
    source: Literal["Open Food Facts"] = "Open Food Facts"
    name: str
    brand: str | None = None
    image_url: str | None = None
    unit: Unit | None
    kcal: float | None
    protein: float | None
    carbs: float | None
    fat: float | None
    saturated: float | None
    sugar: float | None
    fiber: float | None
    salt: float | None
    warning: str | None = None
    confirm_unit: bool = False


class Food(Product):
    id: UUID
    version: str


class Portion(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    food_id: UUID
    version: str = Field(max_length=50)
    quantity: float = Field(gt=0, le=10000)
    quantity_unit: Unit
    confirmed: bool = False
    meal_type: Category
