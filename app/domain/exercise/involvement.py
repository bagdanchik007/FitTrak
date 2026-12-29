"""Editorial movement families. Shares are heuristics, not EMG measurements."""

from pydantic import BaseModel

from app.domain.exercise.academy import LESSONS


class Involvement(BaseModel):
    primary: list[str]
    secondary: list[str]
    movement: str | None = None

    def shares(self):
        main = (0.8 if len(self.primary) == 3 else 0.75) if self.secondary else 1
        return {
            **{k: main / len(self.primary) for k in self.primary},
            **{k: (1 - main) / len(self.secondary) for k in self.secondary},
        }


# Key by stable guide identity, never assign a movement by fuzzy user-entered name.
FAMILIES = [
    (
        "chest",
        "triceps anterior",
        "Bench Press|Liegestütz|Breiter Liegestütz|Kurzhantel-Bankdrücken|Brustpresse am Kabel|Schrägbankdrücken|Brustdrücken mit Band",
    ),
    ("chest", "anterior", "Fliegende mit Kurzhanteln|Butterfly am Gerät"),
    ("triceps", "chest anterior", "Enges Bankdrücken|Enge Liegestütze|Dips an der Bank"),
    (
        "quads glutes",
        "adductors core",
        "Squat|Frontkniebeuge|Goblet-Kniebeuge|Kniebeuge am Kabel|Kniebeuge ohne Gewicht|Ausfallschritte|Gehende Ausfallschritte mit Hanteln",
    ),
    ("glutes hamstrings", "spine traps", "Deadlift"),
    ("spine", "glutes hamstrings", "Rückenheben in Bauchlage"),
    ("spine core", "glutes", "Diagonales Arm- und Beinheben"),
    ("lats", "biceps traps", "Pull-Up"),
    ("lats traps", "biceps rear", "Barbell Row|Rudern mit Band|Einarmiges Rudern|Rudern am Kabel"),
    (
        "anterior shoulders",
        "triceps",
        "Overhead Press|Schulterliegestütz|Schulterpresse am Gerät|Schulterdrücken im Sitzen|Schulterdrücken mit Kurzhanteln",
    ),
    ("shoulders", "traps", "Seitheben|Seitheben am Kabel"),
    (
        "biceps",
        "forearms",
        "Dumbbell Curl|Langhantel-Curls|Bizepsbeugen am Kabel|Hammerbeugen|Hammerbeugen am Seil",
    ),
    ("triceps", "", "Tricep Pushdown|Trizepsstrecken"),
    ("traps", "", "Schulterheben mit Kurzhanteln|Schulterheben mit Langhantel"),
    ("core", "", "Bauchpressen|Käferübung"),
    ("hip", "core", "Beinheben im Liegen"),
    ("glutes", "hamstrings", "Beckenheben"),
    ("calves", "", "Wadenheben"),
]
MOVEMENTS = {
    key: Involvement(primary=p.split(), secondary=s.split(), movement=key)
    for p, s, names in FAMILIES
    for key in names.split("|")
}
MOVEMENTS.update(
    {
        k: Involvement(primary=v.primary.split(), secondary=v.secondary.split(), movement=k)
        for k, v in LESSONS.items()
    }
)
REGIONS = {
    "legs": "quads glutes hamstrings calves adductors",
    "back": "spine lats traps",
    "shoulders": "anterior shoulders rear",
}
GROUPS = sorted({m for movement in MOVEMENTS.values() for m in movement.shares()})


def involvement(key: str | None, group: str | None, custom=None) -> Involvement:
    if custom:
        return Involvement(**custom)
    if key in MOVEMENTS:
        return MOVEMENTS[key]
    group = (group or "").lower().strip()
    return Involvement(
        primary=REGIONS.get(group, group if group in GROUPS else "").split(), secondary=[]
    )
