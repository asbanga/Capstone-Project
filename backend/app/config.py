from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")
    # SecretStr prints as '**********' in reprs and tracebacks.
    # Read the real value with .get_secret_value().
    google_places_api_key: SecretStr = SecretStr("")
    jwt_secret: SecretStr = SecretStr("dev-only-change-me")
    database_url: SecretStr = SecretStr("")
    # Google Places cost switches. Unset means full, real data (see backend/README.md).
    places_data_tier: Literal["pro", "enterprise"] = "enterprise"
    places_photos: bool = True
    # Hard caps on Google calls (Nearby Search + photos together); see
    # app/services/places_budget.py. Past either one, the API returns 503 instead of calling Google.
    places_per_minute_limit: int = Field(default=20, ge=1)
    places_daily_limit: int = Field(default=300, ge=1)

settings = Settings()
