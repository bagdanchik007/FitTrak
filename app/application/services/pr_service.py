from app.domain.pr.detect import best_of, is_pr
from app.domain.progress.services import format_pr_label, is_new_personal_record


def evaluate_candidate(
    *,
    exercise_name: str,
    previous_best_kg: float | None,
    weight_kg: float,
    reps: int,
) -> dict:
    """Evaluate a lift against the previous best for an exercise."""
    is_record = is_new_personal_record(previous_best_kg, weight_kg)
    margin = weight_kg - previous_best_kg if previous_best_kg is not None else None
    improvement = (
        margin / previous_best_kg * 100
        if margin is not None and previous_best_kg > 0
        else None
    )
    return {
        "is_personal_record": is_record,
        "label": format_pr_label(exercise_name, weight_kg, reps) if is_record else None,
        "previous_best_kg": previous_best_kg,
        "candidate_kg": weight_kg,
        "margin_kg": margin,
        "improvement_pct": improvement,
    }

def evaluate_pr(weight_kg: float, history: list[float]) -> dict:
    previous = best_of(history)
    return {
        "weight_kg": weight_kg,
        "previous_best": previous,
        "is_pr": is_pr(weight_kg=weight_kg, previous_best=previous),
    }
