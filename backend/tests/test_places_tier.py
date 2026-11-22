import pytest
from pydantic import ValidationError

from app.config import Settings, settings
from app.services import google_places
from tests.test_restaurants import FULL_PLACE, NO_PHOTO_NO_RATING, client, fake_google

NEARBY = "/api/v1/restaurants/nearby?lat=33.52&lng=-86.80&radius_m=1500"


# --- Tier switch -------------------------------------------------------------


def test_enterprise_mask_includes_rating(monkeypatch):
    monkeypatch.setattr(settings, "places_data_tier", "enterprise")
    assert "places.rating" in google_places.field_mask().split(",")


def test_pro_mask_drops_only_rating(monkeypatch):
    monkeypatch.setattr(settings, "places_data_tier", "enterprise")
    full = set(google_places.field_mask().split(","))
    monkeypatch.setattr(settings, "places_data_tier", "pro")
    assert set(google_places.field_mask().split(",")) == full - {"places.rating"}


def test_placeholder_rating_is_pinned_and_in_range():
    # Pinned values: a fresh process must give the same rating (no salted hash()).
    assert google_places.placeholder_rating("ChIJ_full") == 3.8
    assert google_places.placeholder_rating("ChIJ_bare") == 4.8
    for pid in (f"id{i}" for i in range(200)):
        r = google_places.placeholder_rating(pid)
        assert 3.5 <= r <= 4.9 and round(r, 1) == r


def test_default_tier_is_enterprise(monkeypatch):
    monkeypatch.delenv("PLACES_DATA_TIER", raising=False)
    assert Settings(_env_file=None).places_data_tier == "enterprise"


def test_invalid_tier_fails_loudly(monkeypatch):
    monkeypatch.setenv("PLACES_DATA_TIER", "basic")
    with pytest.raises(ValidationError):
        Settings(_env_file=None)


def test_pro_mode_uses_placeholder_even_if_google_sends_rating(monkeypatch):
    monkeypatch.setattr(settings, "places_data_tier", "pro")
    monkeypatch.setattr(google_places, "search_nearby", fake_google([FULL_PLACE]))
    assert client.get(NEARBY).json()["results"][0]["google_rating"] == 3.8


def test_pro_mode_fills_missing_rating(monkeypatch):
    monkeypatch.setattr(settings, "places_data_tier", "pro")
    monkeypatch.setattr(google_places, "search_nearby", fake_google([NO_PHOTO_NO_RATING]))
    assert client.get(NEARBY).json()["results"][0]["google_rating"] == 4.8


def test_enterprise_mode_keeps_real_rating_and_null(monkeypatch):
    monkeypatch.setattr(settings, "places_data_tier", "enterprise")
    monkeypatch.setattr(
        google_places, "search_nearby", fake_google([FULL_PLACE, NO_PHOTO_NO_RATING])
    )
    ratings = [r["google_rating"] for r in client.get(NEARBY).json()["results"]]
    assert ratings == [4.5, None]


# --- Photos switch -----------------------------------------------------------


def test_photos_off_returns_null_photo_url(monkeypatch):
    monkeypatch.setattr(settings, "places_photos", False)
    monkeypatch.setattr(google_places, "search_nearby", fake_google([FULL_PLACE]))
    assert client.get(NEARBY).json()["results"][0]["photo_url"] is None


def test_photos_off_proxy_404_without_calling_google(monkeypatch):
    async def must_not_call(*args, **kwargs):
        raise AssertionError("fetch_photo called while photos are off")

    monkeypatch.setattr(settings, "places_photos", False)
    monkeypatch.setattr(google_places, "fetch_photo", must_not_call)
    r = client.get("/api/v1/restaurants/photo?name=places/ChIJ_full/photos/ABC123")
    assert r.status_code == 404
    assert r.json() == {"error": "Photos are turned off"}


@pytest.mark.parametrize("value", ["0", "off", "no", "false"])
def test_photos_flag_parses_off_words(monkeypatch, value):
    monkeypatch.setenv("PLACES_PHOTOS", value)
    assert Settings(_env_file=None).places_photos is False


# --- Visibility --------------------------------------------------------------


def test_mode_warnings_empty_in_full_mode(monkeypatch):
    monkeypatch.setattr(settings, "places_data_tier", "enterprise")
    monkeypatch.setattr(settings, "places_photos", True)
    assert google_places.mode_warnings() == []


def test_mode_warnings_flag_cheap_settings(monkeypatch):
    monkeypatch.setattr(settings, "places_data_tier", "pro")
    monkeypatch.setattr(settings, "places_photos", False)
    warnings = google_places.mode_warnings()
    assert len(warnings) == 2
    assert any("PLACEHOLDER" in w for w in warnings)
    assert any("Photos are turned off" in w for w in warnings)
