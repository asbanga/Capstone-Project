"""A hard cap on Google Places calls, so a buggy client can't drain the key.

Every call to Google (Nearby Search or a photo) must call ``budget.take()`` first. Past
either limit, ``take()`` raises PlacesLimitReached and the caller must not call Google.

Limits come from PLACES_PER_MINUTE_LIMIT and PLACES_DAILY_LIMIT (see app/config.py).
Counts live in memory: they reset when the server restarts. That's fine for one
uvicorn process (the Dockerfile runs one). With several workers, each would have its own
count and the real limit would multiply.
"""

import logging
import time
from collections import deque
from collections.abc import Callable
from datetime import date, datetime, timedelta, timezone

from app.config import settings

log = logging.getLogger("app")

# The day resets at midnight US Central Standard Time (UTC-6), so it never resets
# mid-showcase. A fixed offset avoids needing tzdata in the Docker image. During daylight
# saving time the reset happens at 1 AM CDT instead, which doesn't matter for a daily cap.
CENTRAL_STANDARD = timezone(timedelta(hours=-6))
WINDOW_SECONDS = 60


class PlacesLimitReached(Exception):
    """A Places call was refused because a limit was reached. Google was not called."""


def _central_today() -> date:
    return datetime.now(CENTRAL_STANDARD).date()


class PlacesBudget:
    def __init__(
        self,
        clock: Callable[[], float] = time.monotonic,
        today: Callable[[], date] = _central_today,
    ):
        self._clock = clock
        self._today = today
        self.reset()

    def reset(self) -> None:
        self._recent: deque[float] = deque()  # monotonic times of calls in the last minute
        self._day = self._today()
        self._day_count = 0

    def _roll(self) -> None:
        """Drop calls older than a minute and start a new day's count at midnight."""
        now = self._clock()
        while self._recent and now - self._recent[0] >= WINDOW_SECONDS:
            self._recent.popleft()
        today = self._today()
        if today != self._day:
            self._day = today
            self._day_count = 0

    def take(self, kind: str) -> None:
        """Record one Google call, or raise PlacesLimitReached if a limit is reached."""
        self._roll()
        if self._day_count >= settings.places_daily_limit:
            log.warning("Places daily limit (%d) reached; refused a %s call",
                        settings.places_daily_limit, kind)
            raise PlacesLimitReached("Restaurant search has reached today's limit.")
        if len(self._recent) >= settings.places_per_minute_limit:
            log.warning("Places per-minute limit (%d) reached; refused a %s call",
                        settings.places_per_minute_limit, kind)
            raise PlacesLimitReached("Restaurant search is busy. Try again in a minute.")
        self._recent.append(self._clock())
        self._day_count += 1

    def status(self) -> dict:
        """Counts for /health. Never calls Google."""
        self._roll()
        return {
            "places_calls_today": self._day_count,
            "places_daily_limit": settings.places_daily_limit,
            "places_calls_last_minute": len(self._recent),
            "places_per_minute_limit": settings.places_per_minute_limit,
        }


budget = PlacesBudget()
