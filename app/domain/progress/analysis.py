from collections import Counter, defaultdict
from datetime import timedelta

from app.domain.exercise.services import normalize_muscle_group
from app.domain.streak.services import rest_days_since
from app.domain.workout.services import calculate_session_volume, estimate_1rm

_GROUPS = {
    "brust": "chest",
    "rücken": "back",
    "rumpf": "core",
    "bauch": "core",
    "beine": "legs",
    "schultern": "shoulders",
    "bizeps": "biceps",
    "trizeps": "triceps",
    "arme": "arms",
}


def _region(value: str | None) -> str:
    # Preserve the two separate arm regions used by the exercise catalogue.
    key = (value or "").strip().lower()
    if key in ("biceps", "triceps"):
        return key
    return _GROUPS.get(key) or normalize_muscle_group(key) or "ohne zuordnung"


def analyze(rows, today, days):
    start = today - timedelta(days=days - 1)
    interval = {7: 1, 30: 3, 90: 7, 365: 30}[days]
    muscles = defaultdict(list)
    exercises = defaultdict(list)
    periods = {start + timedelta(days=i): [] for i in range(0, days, interval)}
    for row in rows:
        muscles[_region(row.muscle_group)].append(row)
        exercises[row.exercise_id].append(row)
        offset = (row.performed_at - start).days
        periods[start + timedelta(days=offset // interval * interval)].append(row)
    groups = []
    for group, sets in muscles.items():
        groups.append(
            {
                "group": group,
                "sets": len(sets),
                "daily_sets": Counter(s.performed_at for s in sets),
                "volume": calculate_session_volume(sets),
                "exercises": sorted({s.name for s in sets}),
                "rest_days": rest_days_since(max(s.performed_at for s in sets), today),
            }
        )
    strength = []
    for key, sets in exercises.items():
        estimated = {}
        reps = {}
        for s in sets:
            day = s.performed_at
            value = estimate_1rm(s.weight_kg or 0, s.reps)
            if value:
                estimated[day] = max(estimated.get(day, 0), value)
            reps[day] = max(reps.get(day, 0), s.reps)
        strength.append({"id": key, "name": sets[0].name, "estimated": estimated, "reps": reps})
    return {
        "as_of": today,
        "muscles": groups,
        "strength": strength,
        "interval": interval,
        "volume": {day: calculate_session_volume(sets) for day, sets in periods.items()},
    }
