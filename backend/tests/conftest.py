import pytest

from app.config import settings


@pytest.fixture(autouse=True)
def full_places_mode(monkeypatch):
    # Tests assume real Places data, whatever PLACES_* a developer's .env sets.
    # Tests of the cheap modes override these with monkeypatch.
    monkeypatch.setattr(settings, "places_data_tier", "enterprise")
    monkeypatch.setattr(settings, "places_photos", True)
