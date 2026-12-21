"""Add personal daily goals, steps and meals."""

import sqlalchemy as sa
from alembic import op

revision = "007"
down_revision = "006"
branch_labels = depends_on = None


def owner(primary=False):
    return sa.Column(
        "user_id",
        sa.Uuid(),
        sa.ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=primary,
        nullable=False,
    )


def upgrade():
    op.create_table("daily_profiles", owner(True), sa.Column("settings", sa.JSON(), nullable=False))
    op.create_table(
        "step_logs",
        owner(True),
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("steps", sa.Integer(), nullable=False),
        sa.Column("stride_cm", sa.Float(), nullable=False),
    )
    op.create_table(
        "meals",
        sa.Column("id", sa.Uuid(), primary_key=True),
        owner(),
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("kcal", sa.Integer(), nullable=False),
        *(sa.Column(key, sa.Float(), nullable=False) for key in ("protein", "carbs", "fat")),
    )
    op.create_index("ix_meals_user_id", "meals", ["user_id"])


def downgrade():
    for table in ("meals", "step_logs", "daily_profiles"):
        op.drop_table(table)
