from app.domain.consistency.band import consistency_band
from app.domain.streak.services import consistency_score


def band_payload(score: float | None) -> dict:
    return {"score": score, "band": consistency_band(score)}


def consistency_report(workout_days: int, window_days: int = 28) -> dict:
    score = consistency_score(workout_days, window_days)
    band = "high" if score >= 0.6 else "medium" if score >= 0.3 else "low"
    return {"workout_days": workout_days, "window_days": window_days, "score": score, "band": band}
