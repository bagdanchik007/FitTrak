"""Source and synchronization metadata on the existing daily totals."""

import sqlalchemy as sa
from alembic import op

revision = "011"
down_revision = "010"


def upgrade():
    op.add_column(
        "step_logs", sa.Column("source", sa.String(24), server_default="manual", nullable=False)
    )
    op.add_column("step_logs", sa.Column("observed_at", sa.DateTime(timezone=True)))
    op.add_column("step_logs", sa.Column("synced_at", sa.DateTime(timezone=True)))
    op.add_column("step_logs", sa.Column("distance_m", sa.Float()))


def downgrade():
    for name in ("distance_m", "synced_at", "observed_at", "source"):
        op.drop_column("step_logs", name)
