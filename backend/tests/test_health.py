from fastapi.testclient import TestClient

from app.config import settings
from app.main import app

client = TestClient(app)


def test_health(monkeypatch):
    # Pin the defaults so a developer's own .env doesn't change the result.
    monkeypatch.setattr(settings, "places_data_tier", "enterprise")
    monkeypatch.setattr(settings, "places_photos", True)
    assert client.get("/api/v1/health").json() == {
        "status": "ok",
        "places_data_tier": "enterprise",
        "places_photos": True,
        "places_calls_today": 0,
        "places_daily_limit": 300,
        "places_calls_last_minute": 0,
        "places_per_minute_limit": 20,
    }


def test_unknown_route_uses_error_shape():
    r = client.get("/api/v1/nope")
    assert r.status_code == 404 and "error" in r.json()
