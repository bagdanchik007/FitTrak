from datetime import date
from uuid import UUID

from sqlalchemy import ForeignKey, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.database.base import Base, UUIDPrimaryKeyMixin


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


class MealModel(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "meals"
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    day: Mapped[date]
    name: Mapped[str] = mapped_column(String(120))
    kcal: Mapped[int]
    protein: Mapped[float]
    carbs: Mapped[float]
    fat: Mapped[float]
