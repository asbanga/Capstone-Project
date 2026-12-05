from app.config import Settings


def test_settings_repr_hides_secrets(monkeypatch):
    # Settings shows up in tracebacks; real secrets must never print there.
    monkeypatch.setenv("GOOGLE_PLACES_API_KEY", "places-key-should-not-print")
    monkeypatch.setenv("JWT_SECRET", "jwt-should-not-print")
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://u:db-pass-should-not-print@h/db")
    text = repr(Settings(_env_file=None))
    assert "should-not-print" not in text


def test_secrets_still_readable(monkeypatch):
    monkeypatch.setenv("GOOGLE_PLACES_API_KEY", "abc")
    assert Settings(_env_file=None).google_places_api_key.get_secret_value() == "abc"
