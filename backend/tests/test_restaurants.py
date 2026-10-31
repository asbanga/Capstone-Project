from fastapi.testclient import TestClient

from app.main import app
from app.services import google_places
from app.services.google_places import PlacesError

client = TestClient(app)

# What Google's Nearby Search actually returns (trimmed to the fields we ask for).
FULL_PLACE = {
    "id": "ChIJ_full",
    "displayName": {"text": "Trattoria Roma"},
    "formattedAddress": "123 Main St, Birmingham, AL",
    "location": {"latitude": 33.5207, "longitude": -86.8025},
    "rating": 4.5,
    "photos": [{"name": "places/ChIJ_full/photos/ABC123"}],
}
NO_PHOTO_NO_RATING = {
    "id": "ChIJ_bare",
    "displayName": {"text": "Bare Bones Diner"},
    "formattedAddress": "9 Side St, Birmingham, AL",
    "location": {"latitude": 33.51, "longitude": -86.81},
}
NO_LOCATION = {"id": "ChIJ_broken", "displayName": {"text": "Broken Entry"}}


def fake_google(places):
    async def _fake(lat, lng, radius_m):
        return places
    return _fake


def test_nearby_maps_google_response_to_contract(monkeypatch):
    monkeypatch.setattr(google_places, "search_nearby", fake_google([FULL_PLACE]))
    r = client.get("/api/v1/restaurants/nearby?lat=33.52&lng=-86.80&radius_m=1500")
    assert r.status_code == 200
    item = r.json()["results"][0]
    assert item["place_id"] == "ChIJ_full"
    assert item["name"] == "Trattoria Roma"
    assert item["address"] == "123 Main St, Birmingham, AL"
    assert item["latitude"] == 33.5207
    assert item["longitude"] == -86.8025
    assert item["google_rating"] == 4.5
    assert item["journal_status"] is None
    # photo_url must point at OUR proxy, never at Google (which would leak the key)
    assert "/api/v1/restaurants/photo" in item["photo_url"]
    assert "key=" not in item["photo_url"]


def test_nearby_handles_missing_optional_fields(monkeypatch):
    monkeypatch.setattr(google_places, "search_nearby", fake_google([NO_PHOTO_NO_RATING]))
    r = client.get("/api/v1/restaurants/nearby?lat=33.52&lng=-86.80")
    item = r.json()["results"][0]
    assert item["google_rating"] is None
    assert item["photo_url"] is None


def test_nearby_skips_malformed_places(monkeypatch):
    monkeypatch.setattr(google_places, "search_nearby", fake_google([NO_LOCATION, FULL_PLACE]))
    r = client.get("/api/v1/restaurants/nearby?lat=33.52&lng=-86.80")
    assert [x["place_id"] for x in r.json()["results"]] == ["ChIJ_full"]


def test_nearby_empty_results(monkeypatch):
    monkeypatch.setattr(google_places, "search_nearby", fake_google([]))
    r = client.get("/api/v1/restaurants/nearby?lat=33.52&lng=-86.80")
    assert r.status_code == 200 and r.json() == {"results": []}


def test_nearby_passes_default_radius(monkeypatch):
    seen = {}

    async def spy(lat, lng, radius_m):
        seen.update(lat=lat, lng=lng, radius_m=radius_m)
        return []

    monkeypatch.setattr(google_places, "search_nearby", spy)
    client.get("/api/v1/restaurants/nearby?lat=33.52&lng=-86.80")
    assert seen == {"lat": 33.52, "lng": -86.80, "radius_m": 1500}


def test_nearby_google_failure_returns_502_with_error_shape(monkeypatch):
    async def boom(lat, lng, radius_m):
        raise PlacesError("quota exceeded")

    monkeypatch.setattr(google_places, "search_nearby", boom)
    r = client.get("/api/v1/restaurants/nearby?lat=33.52&lng=-86.80")
    assert r.status_code == 502
    assert "error" in r.json()


def test_nearby_rejects_bad_coordinates():
    r = client.get("/api/v1/restaurants/nearby?lat=500&lng=-86.80")
    assert r.status_code == 422  # change to 400 if you switch to the contract's code
    assert "error" in r.json()


def test_nearby_requires_lat_and_lng():
    r = client.get("/api/v1/restaurants/nearby")
    assert r.status_code == 422 and "error" in r.json()


def test_photo_rejects_invalid_name():
    r = client.get("/api/v1/restaurants/photo", params={"name": "https://evil.com/x"})
    assert r.status_code == 400 and "error" in r.json()


def test_photo_proxy_returns_image_bytes(monkeypatch):
    async def fake_photo(name, max_width_px=400):
        return b"\x89PNGfake", "image/png"

    monkeypatch.setattr(google_places, "fetch_photo", fake_photo)
    r = client.get("/api/v1/restaurants/photo", params={"name": "places/ABC/photos/XYZ"})
    assert r.status_code == 200
    assert r.headers["content-type"] == "image/png"
    assert r.content == b"\x89PNGfake"