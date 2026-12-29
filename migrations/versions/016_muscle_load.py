"""Optional custom targets and bodyweight components. Existing loads remain external."""
import sqlalchemy as sa
from alembic import op

revision="016"
down_revision="015"

def upgrade():
    op.add_column("exercises",sa.Column("target_map",sa.JSON(),nullable=True))
    for k in ("body_load_kg","assistance_kg"):
        op.add_column("workout_sets",sa.Column(k,sa.Float(),nullable=True))

def downgrade():
    op.drop_column("workout_sets","assistance_kg")
    op.drop_column("workout_sets","body_load_kg")
    op.drop_column("exercises","target_map")
