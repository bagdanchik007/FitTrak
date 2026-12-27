from datetime import date, timedelta
from types import SimpleNamespace

from app.domain.progress.analysis import analyze


def test_regions_keep_arm_details_and_unknowns():
    today = date(2026, 1, 2)
    rows = [
        SimpleNamespace(
            performed_at=today - timedelta(days=i),
            muscle_group=group,
            exercise_id=i,
            name=str(i),
            reps=5,
            weight_kg=None,
        )
        for i, group in enumerate(["Brust", "chest", "Bizeps", "triceps", "Arme", None, "Waden"])
    ]
    groups = {m["group"]: m for m in analyze(rows, today, 7)["muscles"]}
    assert set(groups) == {"chest", "biceps", "triceps", "arms", "ohne zuordnung", "waden"}
    assert groups["chest"]["sets"] == 2
    assert groups["chest"]["volume"] == 0
    assert groups["biceps"]["rest_days"] == 2
    assert sum(sum(m["daily_sets"].values()) for m in groups.values()) == len(rows)
