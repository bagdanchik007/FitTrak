"""Exercise-relative workload, not a medical assessment of recovery."""

from collections import Counter, defaultdict
from datetime import date, timedelta
from math import exp
from uuid import UUID

from pydantic import BaseModel

from app.domain.exercise.involvement import GROUPS, involvement


class ExerciseStats(BaseModel):
    id: UUID
    sessions: int
    last: date
    average_kg: float | None
    highest_kg: float | None
    equipment: str | None


class MuscleLoad(BaseModel):
    group: str
    score: int
    volume: float | None
    sets: int
    reps: int
    sessions: int
    days: int
    span_days: int
    recent_sets: list[int]
    last: date | None
    relative_intensity: float | None
    unweighted_sets: int
    exercises: list[ExerciseStats]


class LoadReport(BaseModel):
    as_of: date
    period: int
    unmapped_sets: int
    muscles: list[MuscleLoad]


def effective(s):
    return (s.weight_kg or 0) + (s.body_load_kg or 0) - (s.assistance_kg or 0)


def calculate(rows, today, period):
    peak = defaultdict(float)
    hist = defaultdict(list)
    by_group = defaultdict(list)
    missing = 0
    for s in rows:
        if (
            s.performed_at > today
            or (period and (today - s.performed_at).days >= period)
            or not s.reps
        ):
            continue
        shares = involvement(s.guide_key, s.muscle_group, s.target_map).shares()
        if not shares:
            missing += 1
            continue
        hist[s.exercise_id].append(s)
        peak[s.exercise_id, bool(s.body_load_kg)] = max(
            peak[s.exercise_id, bool(s.body_load_kg)], effective(s)
        )
        for group, share in shares.items():
            by_group[group].append((s, share))
    stats = {}
    for key, sets in hist.items():
        weights = [s.weight_kg for s in sets if s.weight_kg]
        stats[key] = ExerciseStats(
            id=key,
            sessions=len({s.workout_id for s in sets}),
            last=max(s.performed_at for s in sets),
            equipment=sets[0].equipment,
            average_kg=round(sum(weights) / len(weights), 2) if weights else None,
            highest_kg=max(weights, default=None),
        )
    result = []
    for group in GROUPS:
        items = by_group[group]
        days = Counter(s.performed_at for s, _ in items)
        span = period or ((today - min(days)).days + 1 if days else 0)
        weeks = max(1, span / 7)
        work = volume = relative = denom = 0.0
        unknown = 0
        for s, share in items:
            ratio = None
            if effective(s):
                volume += share * effective(s) * s.reps
                ratio = effective(s) / peak[s.exercise_id, bool(s.body_load_kg)]
                relative += share * ratio
                denom += share
            else:
                unknown += 1
            effort = 0.5 + 0.05 * s.rpe if s.rpe else 1.0
            # Missing load contributes set and repetition work only.
            work += (
                share
                * effort
                * (0.6 + 0.04 * min(30, s.reps) + 0.05 * min(30, s.reps) * (ratio or 0))
            )
        frequency = 1 + 0.1 * min(3, max(0, len(days) / weeks - 1))
        score = round(100 * (1 - exp(-work * frequency / (10 * weeks))))
        result.append(
            MuscleLoad(
                group=group,
                score=max(1, score) if items else 0,
                volume=round(volume, 3) if denom else None,
                sets=len(items),
                reps=sum(s.reps for s, _ in items),
                sessions=len({s.workout_id for s, _ in items}),
                days=len(days),
                span_days=span,
                recent_sets=[days[today - timedelta(days=i)] for i in range(6, -1, -1)],
                last=max(days, default=None),
                relative_intensity=round(relative / denom * 100, 1) if denom else None,
                unweighted_sets=unknown,
                exercises=[stats[k] for k in dict.fromkeys(s.exercise_id for s, _ in items)],
            )
        )
    return LoadReport(as_of=today, period=period, unmapped_sets=missing, muscles=result)
