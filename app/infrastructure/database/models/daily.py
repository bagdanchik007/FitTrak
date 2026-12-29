from datetime import date, datetime
from uuid import UUID

from sqlalchemy import JSON, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class FoodModel(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "foods"
    barcode: Mapped[str] = mapped_column(String(14), unique=True)
    product: Mapped[dict] = mapped_column(JSON)


class DailyProfile(Base):
    __tablename__ = "daily_profiles"
    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    settings: Mapped[dict] = mapped_column(JSON)


class StepLog(Base):
    __tablename__ = "step_logs"
    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    day: Mapped[date] = mapped_column(primary_key=True)
    steps: Mapped[int]
    stride_cm: Mapped[float]
    source: Mapped[str] = mapped_column(String(24), server_default="manual")
    observed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    distance_m: Mapped[float | None]
    active_kcal: Mapped[float | None]


class MealModel(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "meals"
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    day: Mapped[date]
    name: Mapped[str] = mapped_column(String(120))
    kcal: Mapped[int]
    protein: Mapped[float]
    carbs: Mapped[float]
    fat: Mapped[float]
    food_id: Mapped[UUID | None] = mapped_column(ForeignKey("foods.id"))
    quantity: Mapped[float | None]
    quantity_unit: Mapped[str | None] = mapped_column(String(2))
    meal_type: Mapped[str | None] = mapped_column(String(12))


class MealTemplate(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "meal_templates"
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    favorite: Mapped[bool]
    items: Mapped[list[dict]] = mapped_column(JSON)
