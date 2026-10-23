from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")
    google_places_api_key: str = ""
    jwt_secret: str = "dev-only-change-me"
    database_url: str = ""

settings = Settings()
