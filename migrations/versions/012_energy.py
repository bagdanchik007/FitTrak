"""Optional active energy from platform aggregates."""

import sqlalchemy as sa
from alembic import op

revision = "012"
down_revision = "011"


def upgrade():
    op.add_column("step_logs", sa.Column("active_kcal", sa.Float()))


def downgrade():
    op.drop_column("step_logs", "active_kcal")
