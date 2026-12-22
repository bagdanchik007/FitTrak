"""Workout suggestion heuristics (no network)."""

from __future__ import annotations

FOCUS_ROTATION = ("push", "pull", "legs", "upper", "full_body")

TEMPLATES: dict[str, list[str]] = {
    "push": [
        "Bench Press",
        "Overhead Press",
        "Incline DB Press",
        "Triceps Pushdown",
        "Lateral Raise",
    ],
    "pull": ["Barbell Row", "Pull-Up", "Lat Pulldown", "Face Pull", "Barbell Curl"],
    "legs": ["Back Squat", "Romanian Deadlift", "Leg Press", "Walking Lunge", "Calf Raise"],
    "upper": ["Bench Press", "Barbell Row", "Overhead Press", "Pull-Up", "Lateral Raise"],
    "full_body": ["Squat", "Bench Press", "Barbell Row", "Romanian Deadlift", "Plank"],
}


def suggest_focus(*, recent_focuses: list[str] | None = None) -> str:
    recent = [f.lower().strip() for f in (recent_focuses or []) if f]
    for focus in FOCUS_ROTATION:
        if focus not in recent[:3]:
            return focus
    return FOCUS_ROTATION[len(recent) % len(FOCUS_ROTATION)]


def suggest_session(*, focus: str, experience: str = "intermediate") -> dict:
    key = focus.lower().strip() if focus else "full_body"
    if key not in TEMPLATES:
        key = "full_body"
    exercises = list(TEMPLATES[key])
    sets = 3 if experience != "beginner" else 2
    reps = "8-12" if experience != "advanced" else "5-8"
    return {
        "focus": key,
        "experience": experience,
        "exercises": [
            {"name": name, "sets": sets, "reps": reps, "rest_seconds": 90 if key == "legs" else 75}
            for name in exercises
        ],
        "notes": f"Rule-based {key} session. Adjust loads to leave 1–2 reps in reserve.",
        "engine": "rules",
    }


KEYWORDS = {
    "push": (
        "drück",
        "brust",
        "schulter",
        "push",
        "bench",
        "press",
        "chest",
        "triceps",
        "shoulder",
    ),
    "pull": (
        "zieh",
        "rücken",
        "rudern",
        "klimmzug",
        "pull",
        "row",
        "lat",
        "back",
        "curl",
        "deadlift",
    ),
    "legs": ("bein", "kniebeuge", "leg", "squat", "lunge", "quad", "hamstring", "calf", "glute"),
    "upper": ("upper", "oberkörper"),
    "full_body": ("ganzkörper", "full", "fullbody", "full-body", "fbw"),
}


def infer_focus_from_title(title: str) -> str | None:
    low = (title or "").lower()
    for focus, words in KEYWORDS.items():
        if any(w in low for w in words):
            return focus
    return None


def infer_focuses_from_titles(titles: list[str], *, limit: int = 5) -> list[str]:
    found: list[str] = []
    for title in titles[:20]:
        focus = infer_focus_from_title(title)
        if focus:
            found.append(focus)
        if len(found) >= limit:
            break
    return found
