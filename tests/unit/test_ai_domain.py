from app.domain.ai.services import suggest_focus, suggest_session


def test_suggest_focus_rotation():
    assert suggest_focus(recent_focuses=["push", "pull"]) == "legs"


def test_suggest_session():
    s = suggest_session(focus="push", experience="beginner")
    assert s["focus"] == "push"
    assert s["exercises"]
