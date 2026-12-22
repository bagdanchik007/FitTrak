from collections import defaultdict
from datetime import timedelta

from app.domain.streak.services import rest_days_since
from app.domain.workout.services import calculate_session_volume, estimate_1rm


def analyze(rows, today, days):
    start = today - timedelta(days=days - 1)
    interval = {7: 1, 30: 3, 90: 7, 365: 30}[days]
    muscles = defaultdict(list)
    exercises = defaultdict(list)
    periods = {start + timedelta(days=i): [] for i in range(0, days, interval)}
    for row in rows:
        muscles[(row.muscle_group or "Ohne Zuordnung").strip().lower()].append(row)
        exercises[row.exercise_id].append(row)
        offset = (row.performed_at - start).days
        periods[start + timedelta(days=offset // interval * interval)].append(row)
    groups = []
    for group, sets in muscles.items():
        groups.append(
            {
                "group": group,
                "sets": len(sets),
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
        "muscles": groups,
        "strength": strength,
        "interval": interval,
        "volume": {day: calculate_session_volume(sets) for day, sets in periods.items()},
    }
