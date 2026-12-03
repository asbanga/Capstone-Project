import pytest

from app.config import settings
from app.services.places_budget import budget


@pytest.fixture(autouse=True)
def full_places_mode(monkeypatch):
    # Tests assume real Places data, whatever PLACES_* a developer's .env sets.
    # Tests of the cheap modes override these with monkeypatch.
    monkeypatch.setattr(settings, "places_data_tier", "enterprise")
    monkeypatch.setattr(settings, "places_photos", True)


@pytest.fixture(autouse=True)
def fresh_places_budget(monkeypatch):
    # Every test starts with zero Places calls counted and the default limits.
    monkeypatch.setattr(settings, "places_per_minute_limit", 20)
    monkeypatch.setattr(settings, "places_daily_limit", 300)
    budget.reset()
    yield
    budget.reset()
