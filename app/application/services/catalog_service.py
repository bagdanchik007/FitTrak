from sqlalchemy import select

from app.domain.exercise.academy import LESSONS
from app.infrastructure.database.models.exercise import ExerciseModel
from app.infrastructure.database.models.user import UserModel

DEFAULT_EXERCISES = [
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
    ("Hammerbeugen", "biceps", "dumbbell"),
    ("Dips an der Bank", "triceps", "bodyweight"),
    ("Schulterheben mit Kurzhanteln", "shoulders", "dumbbell"),
    ("Schulterheben mit Langhantel", "shoulders", "barbell"),
    ("Butterfly am Gerät", "chest", "machine"),
    ("Schrägbankdrücken", "chest", "barbell"),
    ("Gehende Ausfallschritte mit Hanteln", "legs", "dumbbell"),
    ("Schulterpresse am Gerät", "shoulders", "machine"),
    ("Hammerbeugen am Seil", "biceps", "cable"),
    ("Schulterdrücken im Sitzen", "shoulders", "barbell"),
    ("Wadenheben", "legs", "bodyweight"),
    ("Beckenheben", "legs", "bodyweight"),
    ("Käferübung", "core", "bodyweight"),
    ("Rudern mit Band", "back", "band"),
    ("Brustdrücken mit Band", "chest", "band"),
]


def visible(user_id):
    return ExerciseModel.deleted_at.is_(None) & (
        ExerciseModel.created_by.is_(None) | (ExerciseModel.created_by == user_id)
    )


async def seed_catalog(db, user_id):
    await db.execute(select(UserModel.id).where(UserModel.id == user_id).with_for_update())
    names = {
        n.casefold() for n in await db.scalars(select(ExerciseModel.name).where(visible(user_id)))
    }
    rows = [
        ExerciseModel(name=n, guide_key=n, muscle_group=m, equipment=e, created_by=user_id)
        for n, m, e in DEFAULT_EXERCISES
        if n.casefold() not in names
    ]
    db.add_all(rows)
    await db.flush()
    return rows


DEFAULT_EXERCISES.extend((k, v.region, v.equipment) for k, v in LESSONS.items())
