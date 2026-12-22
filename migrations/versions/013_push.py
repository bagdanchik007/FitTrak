"""Opt-in Expo push subscriptions."""

import sqlalchemy as sa
from alembic import op

revision = "013"
down_revision = "012"


def upgrade():
    op.create_table(
        "push_devices",
        sa.Column("fingerprint", sa.String(), primary_key=True),
        sa.Column(
            "user_id",
            sa.UUID(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        ),
        sa.Column("encrypted", sa.Text(), nullable=False),
        sa.Column("settings", sa.JSON(), nullable=False),
        sa.Column("sent", sa.JSON(), nullable=False),
    )


def downgrade():
    op.drop_table("push_devices")
