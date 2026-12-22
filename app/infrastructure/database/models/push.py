from uuid import UUID

from sqlalchemy import JSON, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.database.base import Base


class PushDevice(Base):
    __tablename__ = "push_devices"
    fingerprint: Mapped[str] = mapped_column(primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    encrypted: Mapped[str] = mapped_column(Text)
    settings: Mapped[dict] = mapped_column(JSON)
    sent: Mapped[dict] = mapped_column(JSON, default=dict)
