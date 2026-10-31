# API response shapes (not DB tables; those live in models.py).
from typing import Literal

from pydantic import BaseModel


class Restaurant(BaseModel):
    place_id: str
    name: str
    address: str
    latitude: float
    longitude: float
    google_rating: float | None = None
    photo_url: str | None = None
    # Filled in once auth + journal exist. Stays None until then.
    journal_status: Literal["want_to_try", "tried"] | None = None


class NearbyResponse(BaseModel):
    results: list[Restaurant]
