from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/api/v1/health").json() == {"status": "ok"}


def test_unknown_route_uses_error_shape():
    r = client.get("/api/v1/nope")
    assert r.status_code == 404 and "error" in r.json()
