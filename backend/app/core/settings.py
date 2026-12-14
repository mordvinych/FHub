from urllib.parse import quote_plus

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized application settings loaded from .env with URL assembly."""

    app_name: str
    app_version: str
    environment: str = "production"

    db_user: str
    db_password: str
    db_host: str
    db_port: int
    db_name: str

    backend_host: str
    backend_port: int
    frontend_port: int

    cors_origins: str

    jwt_secret_key: str
    access_token_expire_minutes: int
    refresh_token_expire_days: int
    totp_encryption_key: str

    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    @property
    def database_url(self) -> str:
        """Assemble PostgreSQL SQLAlchemy URL from raw DB_* values."""
        user = quote_plus(self.db_user)
        password = quote_plus(self.db_password)
        return (
            f"postgresql+psycopg://{user}:{password}"
            f"@{self.db_host}:{self.db_port}/{self.db_name}"
        )

    @property
    def backend_url(self) -> str:
        """Assemble backend HTTP URL."""
        return f"http://{self.backend_host}:{self.backend_port}"

    @property
    def frontend_url(self) -> str:
        """Assemble frontend HTTP URL."""
        return f"http://localhost:{self.frontend_port}"

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() == "production"

    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        if self.is_production:
            if len(self.jwt_secret_key) < 32 or "replace_with" in self.jwt_secret_key:
                raise ValueError(
                    "JWT_SECRET_KEY must be at least 32 characters and not a placeholder in production"
                )
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
