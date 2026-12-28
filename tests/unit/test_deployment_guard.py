from secrets import token_urlsafe

import pytest

from app.core.config import Settings


def test_production_requires_explicit_safe_settings():
    settings = Settings(
        _env_file=None,
        app_env="production",
        debug=False,
        secret_key=token_urlsafe(40),
        database_url="postgresql+asyncpg://localhost/fittrack_test",
        cors_origins=["https://fit.example"],
    )
    settings.validate_deployment()
    for origin in (
        "*",
        "https://*.example",
        "http://localhost:5173",
        "https://user@fit.example",
        "https://fit.example/path",
    ):
        with pytest.raises(RuntimeError):
            settings.model_copy(update={"cors_origins": [origin]}).validate_deployment()
    with pytest.raises(RuntimeError):
        settings.model_copy(update={"debug": True}).validate_deployment()
    with pytest.raises(RuntimeError):
        settings.model_copy(
            update={"secret_key": "change-this-" + token_urlsafe(32)}
        ).validate_deployment()
    settings.model_copy(
        update={"app_env": "development", "cors_origins": ["http://localhost:5173"]}
    ).validate_deployment()
