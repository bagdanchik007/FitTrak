"""Cache public products separately from personal meal snapshots."""

import sqlalchemy as sa
from alembic import op

revision = "009"
down_revision = "008"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "foods",
        sa.Column("id", sa.UUID(), primary_key=True),
        sa.Column("barcode", sa.String(14), unique=True, nullable=False),
        sa.Column("product", sa.JSON(), nullable=False),
        *[
            sa.Column(k, sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False)
            for k in ("created_at", "updated_at")
        ],
    )
    op.add_column("meals", sa.Column("food_id", sa.UUID(), sa.ForeignKey("foods.id")))
    op.add_column("meals", sa.Column("quantity", sa.Float()))
    op.add_column("meals", sa.Column("quantity_unit", sa.String(2)))
    op.add_column("meals", sa.Column("meal_type", sa.String(12)))


def downgrade():
    for key in ("meal_type", "quantity_unit", "quantity", "food_id"):
        op.drop_column("meals", key)
    op.drop_table("foods")
