# IMPORTANT!!! PHOTOS NOT WORKING, WORK IN PROGRESS

import hashlib

import httpx

from app.config import settings
from app.services.places_budget import budget

BASE = "https://places.googleapis.com/v1"
NEARBY_URL = f"{BASE}/places:searchNearby"

# Google bills the whole request at the highest tier of any field asked for.
# Pro tier: 5,000 free calls/month. Enterprise: 1,000.
PRO_FIELDS = [
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.location",
    "places.photos.name",
]
# Any field here moves Nearby Search to Enterprise. Requested only when
# PLACES_DATA_TIER=enterprise. Put future Enterprise fields in this list.
ENTERPRISE_FIELDS = ["places.rating"]


def field_mask() -> str:
    fields = PRO_FIELDS + (ENTERPRISE_FIELDS if settings.places_data_tier == "enterprise" else [])
    return ",".join(fields)


def mode_warnings() -> list[str]:
    """One line per cheap Places setting, logged at startup. Empty in full mode."""
    warnings = []
    if settings.places_data_tier == "pro":
        warnings.append(
            "PLACES_DATA_TIER=pro: google_rating values are PLACEHOLDER data, not Google's."
        )
    if not settings.places_photos:
        warnings.append("PLACES_PHOTOS=false: Photos are turned off; photo_url is null.")
    return warnings


def placeholder_rating(place_id: str) -> float:
    """A fake but stable 3.5–4.9 rating for PLACES_DATA_TIER=pro.

    Uses sha256, not hash(), so the value is the same in every process.
    """
    digest = int(hashlib.sha256(place_id.encode()).hexdigest()[:8], 16)
    return round(3.5 + (digest % 15) / 10, 1)


class PlacesError(Exception):
    """Google was unreachable, rejected the request, or the key is missing."""


def _headers(field_mask: str | None = None) -> dict[str, str]:
    api_key = settings.google_places_api_key.get_secret_value()
    if not api_key:
        raise PlacesError("GOOGLE_PLACES_API_KEY is not set")
    headers = {"X-Goog-Api-Key": api_key}
    if field_mask:
        headers["X-Goog-FieldMask"] = field_mask
    return headers


async def search_nearby(lat: float, lng: float, radius_m: float) -> list[dict]:
    """Return Google's raw place dicts for restaurants near (lat, lng)."""
    body = {
        "includedTypes": ["restaurant"],
        "maxResultCount": 20,
        "locationRestriction": {
            "circle": {
                "center": {"latitude": lat, "longitude": lng},
                "radius": radius_m,
            }
        },
    }
    headers = _headers(field_mask())
    budget.take("nearby")  # raises PlacesLimitReached before any Google call
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(NEARBY_URL, json=body, headers=headers)
            resp.raise_for_status()
    except httpx.HTTPError as exc:
        raise PlacesError(f"Google Places request failed: {exc}") from exc
    # Google omits the "places" key entirely when nothing is found.
    return resp.json().get("places", [])


async def fetch_photo(photo_name: str, max_width_px: int = 400) -> tuple[bytes, str]:
    """Download a photo by its resource name. Returns (bytes, content_type)."""
    url = f"{BASE}/{photo_name}/media"
    headers = _headers()
    budget.take("photo")  # raises PlacesLimitReached before any Google call
    try:
        async with httpx.AsyncClient(timeout=10, follow_redirects=True) as client:
            resp = await client.get(
                url, params={"maxWidthPx": max_width_px}, headers=headers
            )
            resp.raise_for_status()
    except httpx.HTTPError as exc:
        raise PlacesError(f"Google photo request failed: {exc}") from exc
    return resp.content, resp.headers.get("content-type", "image/jpeg")
