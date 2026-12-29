"""Add optional water goals and individual manual entries."""

import sqlalchemy as sa
from alembic import op

revision = "014"
down_revision = "013"


def upgrade():
    op.create_table(
        "water_settings",
        sa.Column(
            "user_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
        ),
        sa.Column("goal_ml", sa.Integer()),
        sa.Column("reminder_hour", sa.Integer()),
    )
    op.create_table(
        "water_entries",
        sa.Column("id", sa.UUID(), primary_key=True),
        sa.Column(
            "user_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("ml", sa.Integer(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
    )
    op.create_index("ix_water_user_day", "water_entries", ["user_id", "day"])


def downgrade():
    op.drop_table("water_entries")
    op.drop_table("water_settings")
