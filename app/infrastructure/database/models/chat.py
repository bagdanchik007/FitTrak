from uuid import UUID

from sqlalchemy import ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Chat(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    __tablename__ = "coach_chats"
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(80))
    version: Mapped[int]
    messages: Mapped[list[dict]] = mapped_column(JSONB)
