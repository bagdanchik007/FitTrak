"""Link existing defaults to the bundled exercise guides."""

import sqlalchemy as sa
from alembic import op

revision = "008"
down_revision = "007"
branch_labels = depends_on = None

DEFAULTS = [
    ("Bench Press", "chest", "barbell"),
    ("Squat", "legs", "barbell"),
    ("Deadlift", "back", "barbell"),
    ("Overhead Press", "shoulders", "barbell"),
    ("Barbell Row", "back", "barbell"),
    ("Pull-Up", "back", "bodyweight"),
    ("Dumbbell Curl", "biceps", "dumbbell"),
    ("Tricep Pushdown", "triceps", "cable"),
    ("Liegestütz", "chest", "bodyweight"),
    ("Breiter Liegestütz", "chest", "bodyweight"),
    ("Kniebeuge ohne Gewicht", "legs", "bodyweight"),
    ("Ausfallschritte", "legs", "bodyweight"),
    ("Rückenheben in Bauchlage", "back", "bodyweight"),
    ("Diagonales Arm- und Beinheben", "back", "bodyweight"),
    ("Schulterliegestütz", "shoulders", "bodyweight"),
    ("Enge Liegestütze", "triceps", "bodyweight"),
    ("Bauchpressen", "core", "bodyweight"),
    ("Beinheben im Liegen", "core", "bodyweight"),
    ("Kurzhantel-Bankdrücken", "chest", "dumbbell"),
    ("Fliegende mit Kurzhanteln", "chest", "dumbbell"),
    ("Einarmiges Rudern", "back", "dumbbell"),
    ("Goblet-Kniebeuge", "legs", "dumbbell"),
    ("Schulterdrücken mit Kurzhanteln", "shoulders", "dumbbell"),
    ("Seitheben", "shoulders", "dumbbell"),
    ("Trizepsstrecken", "triceps", "dumbbell"),
    ("Langhantel-Curls", "biceps", "barbell"),
    ("Frontkniebeuge", "legs", "barbell"),
    ("Enges Bankdrücken", "triceps", "barbell"),
    ("Rudern am Kabel", "back", "cable"),
    ("Brustpresse am Kabel", "chest", "cable"),
    ("Kniebeuge am Kabel", "legs", "cable"),
    ("Seitheben am Kabel", "shoulders", "cable"),
    ("Bizepsbeugen am Kabel", "biceps", "cable"),
]


def upgrade():
    op.add_column("exercises", sa.Column("guide_key", sa.String(120), nullable=True))
    exercises = sa.table(
        "exercises",
        *(
            sa.column(k)
            for k in ("name", "muscle_group", "equipment", "description", "deleted_at", "guide_key")
        ),
    )
    c = exercises.c
    for name, muscle, gear in DEFAULTS:
        op.execute(
            exercises.update()
            .where(
                c.name == op.inline_literal(name),
                c.muscle_group == op.inline_literal(muscle),
                c.equipment == op.inline_literal(gear),
                c.description.is_(None),
                c.deleted_at.is_(None),
            )
            .values(guide_key=op.inline_literal(name))
        )


def downgrade():
    op.drop_column("exercises", "guide_key")
