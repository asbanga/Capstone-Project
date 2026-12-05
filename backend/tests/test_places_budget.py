"""The Places call limiter: a buggy client must not be able to drain the Google key."""

import asyncio
from datetime import date

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.config import Settings, settings
from app.main import app
from app.services import google_places
from app.services.places_budget import PlacesBudget, PlacesLimitReached, budget

client = TestClient(app)


class FakeTime:
    """A clock and calendar the tests can move forward by hand."""

    def __init__(self):
        self.now = 0.0
        self.day = date(2026, 12, 3)

    def clock(self) -> float:
        return self.now

    def today(self) -> date:
        return self.day


@pytest.fixture
def fake_time():
    return FakeTime()


@pytest.fixture
def limiter(fake_time):
    return PlacesBudget(clock=fake_time.clock, today=fake_time.today)


# --- the limiter itself ---

def test_per_minute_limit_refuses_the_next_call(limiter, monkeypatch):
    monkeypatch.setattr(settings, "places_per_minute_limit", 3)
    for _ in range(3):
        limiter.take("nearby")
    with pytest.raises(PlacesLimitReached, match="Try again in a minute"):
        limiter.take("nearby")


def test_refused_calls_are_not_counted(limiter, monkeypatch):
    monkeypatch.setattr(settings, "places_per_minute_limit", 1)
    limiter.take("nearby")
    for _ in range(5):
        with pytest.raises(PlacesLimitReached):
            limiter.take("nearby")
    assert limiter.status()["places_calls_today"] == 1


def test_per_minute_limit_frees_up_after_a_minute(limiter, fake_time, monkeypatch):
    monkeypatch.setattr(settings, "places_per_minute_limit", 2)
    limiter.take("nearby")
    limiter.take("nearby")
    fake_time.now = 59.9
    with pytest.raises(PlacesLimitReached):
        limiter.take("nearby")
    fake_time.now = 60.0
    limiter.take("nearby")  # the first two calls are now over a minute old


def test_daily_limit_refuses_even_when_the_minute_is_quiet(limiter, fake_time, monkeypatch):
    monkeypatch.setattr(settings, "places_daily_limit", 3)
    for i in range(3):
        fake_time.now = i * 120.0  # spread out, so the per-minute limit never applies
        limiter.take("nearby")
    fake_time.now = 1000.0
    with pytest.raises(PlacesLimitReached, match="today's limit"):
        limiter.take("nearby")


def test_daily_count_resets_on_a_new_central_day(limiter, fake_time, monkeypatch):
    monkeypatch.setattr(settings, "places_daily_limit", 1)
    limiter.take("nearby")
    with pytest.raises(PlacesLimitReached):
        limiter.take("nearby")
    fake_time.day = date(2026, 12, 4)
    fake_time.now = 1000.0
    limiter.take("nearby")
    assert limiter.status()["places_calls_today"] == 1


def test_photos_and_searches_share_one_count(limiter, monkeypatch):
    monkeypatch.setattr(settings, "places_per_minute_limit", 2)
    limiter.take("nearby")
    limiter.take("photo")
    with pytest.raises(PlacesLimitReached):
        limiter.take("photo")


def test_status_reports_counts_and_limits(limiter, monkeypatch):
    monkeypatch.setattr(settings, "places_per_minute_limit", 20)
    monkeypatch.setattr(settings, "places_daily_limit", 300)
    limiter.take("nearby")
    limiter.take("photo")
    assert limiter.status() == {
        "places_calls_today": 2,
        "places_daily_limit": 300,
        "places_calls_last_minute": 2,
        "places_per_minute_limit": 20,
    }


def test_limits_come_from_env(monkeypatch):
    monkeypatch.setenv("PLACES_PER_MINUTE_LIMIT", "30")
    monkeypatch.setenv("PLACES_DAILY_LIMIT", "500")
    s = Settings(_env_file=None)
    assert (s.places_per_minute_limit, s.places_daily_limit) == (30, 500)


def test_default_limits(monkeypatch):
    monkeypatch.delenv("PLACES_PER_MINUTE_LIMIT", raising=False)
    monkeypatch.delenv("PLACES_DAILY_LIMIT", raising=False)
    s = Settings(_env_file=None)
    assert (s.places_per_minute_limit, s.places_daily_limit) == (20, 300)


def test_zero_limit_is_rejected(monkeypatch):
    # A limit of 0 would silently turn off restaurant search; fail at startup instead.
    monkeypatch.setenv("PLACES_DAILY_LIMIT", "0")
    with pytest.raises(ValueError):
        Settings(_env_file=None)


# --- Google is never called once a limit is reached ---

class NoNetwork:
    """Stands in for httpx.AsyncClient. Fails the test if anything tries to reach Google."""

    def __init__(self, *args, **kwargs):
        raise AssertionError("Google was called even though the limit was reached")


@pytest.fixture
def at_the_limit(monkeypatch):
    monkeypatch.setattr(settings, "google_places_api_key", SecretStr("test-key"))
    monkeypatch.setattr(settings, "places_per_minute_limit", 1)
    budget.take("nearby")  # use up the only call this minute
    monkeypatch.setattr(httpx, "AsyncClient", NoNetwork)


def test_search_nearby_skips_google_at_the_limit(at_the_limit):
    with pytest.raises(PlacesLimitReached):
        asyncio.run(google_places.search_nearby(33.52, -86.80, 1500))


def test_fetch_photo_skips_google_at_the_limit(at_the_limit):
    with pytest.raises(PlacesLimitReached):
        asyncio.run(google_places.fetch_photo("places/abc/photos/xyz"))


def test_missing_key_does_not_use_up_the_budget(monkeypatch):
    monkeypatch.setattr(settings, "google_places_api_key", SecretStr(""))
    with pytest.raises(google_places.PlacesError):
        asyncio.run(google_places.search_nearby(33.52, -86.80, 1500))
    assert budget.status()["places_calls_today"] == 0


# --- what the app sees ---

def refuse(message):
    async def _refuse(*args, **kwargs):
        raise PlacesLimitReached(message)
    return _refuse


def test_nearby_returns_503_with_error_shape_at_the_limit(monkeypatch):
    monkeypatch.setattr(
        google_places, "search_nearby", refuse("Restaurant search is busy. Try again in a minute.")
    )
    r = client.get("/api/v1/restaurants/nearby?lat=33.52&lng=-86.80")
    assert r.status_code == 503
    assert r.json() == {"error": "Restaurant search is busy. Try again in a minute."}


def test_photo_returns_503_with_error_shape_at_the_limit(monkeypatch):
    monkeypatch.setattr(
        google_places, "fetch_photo", refuse("Restaurant search has reached today's limit.")
    )
    r = client.get("/api/v1/restaurants/photo?name=places/abc/photos/xyz")
    assert r.status_code == 503
    assert r.json() == {"error": "Restaurant search has reached today's limit."}


def test_health_shows_the_count_without_calling_google(monkeypatch):
    monkeypatch.setattr(httpx, "AsyncClient", NoNetwork)
    budget.take("nearby")
    body = client.get("/api/v1/health").json()
    assert body["places_calls_today"] == 1
    assert body["places_calls_last_minute"] == 1
