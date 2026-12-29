import os
from functools import lru_cache
from urllib.parse import urlsplit

import certifi
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url


class Settings(BaseSettings):
    """Runtime configuration. Token TTLs and database URL are the primary controls."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
        hide_input_in_errors=True,
    )

    # Application
    app_name: str = "FitTrack"
    app_env: str = "development"
    debug: bool = False
    cleanup_enabled: bool = False
    push_scheduler_enabled: bool = False
    api_v1_prefix: str = "/api/v1"

    # Security — access tokens are short-lived bearers
    secret_key: str = Field(..., min_length=32, repr=False)
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    algorithm: str = "HS256"

    # Database
    database_url: str = Field(..., description="Async SQLAlchemy database URL", repr=False)

    # CORS
    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://localhost:8000",
        "http://localhost:5173",
    ]

    # Optional Redis for multi-instance live sessions
    redis_url: str | None = Field(default=None, repr=False)

    # Optional SMTP for real email delivery
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = Field(default=None, repr=False)
    smtp_from: str = "noreply@fittrack.local"
    smtp_tls: bool = True

    # Server-side providers. Chat is disabled without credentials.
    cloudflare_account_id: str | None = Field(default=None, pattern=r"^[a-f0-9]{32}$")
    cloudflare_ai_token: str | None = Field(default=None, repr=False)
    cloudflare_ai_model: str = "@cf/google/gemma-4-26b-a4b-it"

    @property
    def chat_provider(self) -> str | None:
        if self.cloudflare_ai_token and self.cloudflare_account_id:
            return "Cloudflare Workers AI"
        if self.gemini_api_key:
            return "Google Gemini"
        return "OpenAI" if self.openai_api_key else None

    openai_api_key: str | None = Field(default=None, repr=False)
    expo_access_token: str | None = Field(default=None, repr=False)
    gemini_api_key: str | None = Field(default=None, repr=False)
    vision_model: str | None = None
    gemini_model: str = "gemini-3.1-flash-lite"

    @field_validator("database_url")
    @classmethod
    def neon_connection(cls, value: str) -> str:
        # Only adapt direct Neon URLs. Local databases keep their existing settings.
        url = make_url(value)
        if not (url.host or "").lower().endswith(".neon.tech"):
            return value
        if "-pooler." in url.host:
            raise ValueError("Use the direct Neon connection for migrations.")
        if url.drivername not in {"postgres", "postgresql", "postgresql+asyncpg"}:
            raise ValueError("PostgreSQL required.")
        # asyncpg uses ssl instead of libpq sslmode. Verify the server certificate.
        url = url.difference_update_query(["sslmode", "channel_binding"])
        url = url.set(drivername="postgresql+asyncpg").update_query_dict({"ssl": "verify-full"})
        return url.render_as_string(hide_password=False)

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: str | list[str]) -> list[str]:
        if isinstance(v, str):
            import json

            try:
                return json.loads(v)
            except json.JSONDecodeError:
                return [origin.strip() for origin in v.split(",")]
        return v

    def validate_deployment(self) -> None:
        """Reject unsafe production defaults before serving any requests."""
        if self.app_env.strip().lower() not in {"prod", "production"}:
            return
        if self.debug or self.secret_key.lower().startswith(("change-this", "change-me")):
            raise RuntimeError("Production requires DEBUG=false and a private SECRET_KEY.")
        for origin in self.cors_origins:
            parsed = urlsplit(origin)
            if (
                parsed.scheme != "https"
                or not parsed.hostname
                or parsed.username is not None
                or parsed.password is not None
                or "*" in origin
                or parsed.path
                or parsed.query
                or parsed.fragment
                or any(c.isspace() for c in origin)
            ):
                raise RuntimeError("Production CORS_ORIGINS requires exact HTTPS origins.")

    @property
    def is_development(self) -> bool:
        return self.app_env.lower() in ("development", "dev", "local")


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if (make_url(settings.database_url).host or "").lower().endswith(".neon.tech"):
        # asyncpg verify-full defaults to ~/.postgresql/root.crt on a fresh host.
        os.environ.setdefault("PGSSLROOTCERT", certifi.where())
    return settings
