# IMPORTANT!!! PHOTOS NOT WORKING, WORK IN PROGRESS

import httpx

from app.config import settings

BASE = "https://places.googleapis.com/v1"
NEARBY_URL = f"{BASE}/places:searchNearby"

# Google bills by the fields requested, so ask only for what we needs.
FIELD_MASK = ",".join(
    [
        "places.id",
        "places.displayName",
        "places.formattedAddress",
        "places.location",
        "places.rating",
        "places.photos.name",
    ]
)


class PlacesError(Exception):
    """Google was unreachable, rejected the request, or the key is missing."""


def _headers(field_mask: str | None = None) -> dict[str, str]:
    if not settings.google_places_api_key:
        raise PlacesError("GOOGLE_PLACES_API_KEY is not set")
    headers = {"X-Goog-Api-Key": settings.google_places_api_key}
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
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(NEARBY_URL, json=body, headers=_headers(FIELD_MASK))
            resp.raise_for_status()
    except httpx.HTTPError as exc:
        raise PlacesError(f"Google Places request failed: {exc}") from exc
    # Google omits the "places" key entirely when nothing is found.
    return resp.json().get("places", [])


async def fetch_photo(photo_name: str, max_width_px: int = 400) -> tuple[bytes, str]:
    """Download a photo by its resource name. Returns (bytes, content_type)."""
    url = f"{BASE}/{photo_name}/media"
    try:
        async with httpx.AsyncClient(timeout=10, follow_redirects=True) as client:
            resp = await client.get(
                url, params={"maxWidthPx": max_width_px}, headers=_headers()
            )
            resp.raise_for_status()
    except httpx.HTTPError as exc:
        raise PlacesError(f"Google photo request failed: {exc}") from exc
    return resp.content, resp.headers.get("content-type", "image/jpeg")
