import re

from fastapi import APIRouter, HTTPException, Query, Request, Response

from app.config import settings
from app.schemas import NearbyResponse, Restaurant
from app.services import google_places
from app.services.google_places import PlacesError
from app.services.places_budget import PlacesLimitReached

router = APIRouter(prefix="/restaurants", tags=["restaurants"])

# Only allow real Places photo resource names through the proxy.
PHOTO_NAME_RE = re.compile(r"^places/[\w-]+/photos/[\w-]+$")


def _to_restaurant(place: dict, request: Request) -> Restaurant | None:
    loc = place.get("location")
    if not place.get("id") or not loc:
        return None  # skip malformed entries rather than fail the whole request

    photo_url = None
    photos = place.get("photos") or []
    if photos and settings.places_photos:
        photo_url = str(
            request.url_for("restaurant_photo").include_query_params(name=photos[0]["name"])
        )

    return Restaurant(
        place_id=place["id"],
        name=place.get("displayName", {}).get("text", "Unknown"),
        address=place.get("formattedAddress", ""),
        latitude=loc["latitude"],
        longitude=loc["longitude"],
        google_rating=(
            google_places.placeholder_rating(place["id"])
            if settings.places_data_tier == "pro"
            else place.get("rating")
        ),
        photo_url=photo_url,
        journal_status=None,  # TODO: look up current user's entries by place_id
    )


@router.get("/nearby", response_model=NearbyResponse)
async def nearby(
    request: Request,
    lat: float = Query(ge=-90, le=90),
    lng: float = Query(ge=-180, le=180),
    radius_m: float = Query(default=1500, gt=0, le=50000),
):
    try:
        places = await google_places.search_nearby(lat, lng, radius_m)
    except PlacesLimitReached as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except PlacesError:
        raise HTTPException(status_code=502, detail="Could not load restaurants right now")
    results = [r for p in places if (r := _to_restaurant(p, request))]
    return NearbyResponse(results=results)


@router.get("/photo", name="restaurant_photo", include_in_schema=False)
async def photo(name: str = Query()):
    """Proxy for Google photos so the API key never reaches the mobile app."""
    if not settings.places_photos:
        # Also stops photo URLs handed out before the switch from costing anything.
        raise HTTPException(status_code=404, detail="Photos are turned off")
    if not PHOTO_NAME_RE.match(name):
        raise HTTPException(status_code=400, detail="Invalid photo name")
    try:
        data, content_type = await google_places.fetch_photo(name)
    except PlacesLimitReached as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except PlacesError:
        raise HTTPException(status_code=502, detail="Could not load photo")
    return Response(
        content=data,
        media_type=content_type,
        headers={"Cache-Control": "public, max-age=86400"},
    )
