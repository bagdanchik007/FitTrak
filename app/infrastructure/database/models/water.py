from datetime import date, datetime
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, Index, func
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.database.base import Base, UUIDPrimaryKeyMixin


class WaterSettings(Base):
    __tablename__ = "water_settings"
    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    goal_ml: Mapped[int | None]
    reminder_hour: Mapped[int | None]


class WaterEntry(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "water_entries"
    __table_args__ = (Index("ix_water_user_day", "user_id", "day"),)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    day: Mapped[date]
    ml: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
