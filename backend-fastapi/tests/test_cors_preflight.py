from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_auth_login_preflight_allows_localhost_vite_origin():
    response = client.options(
        "/api/auth/login",
        headers={
            "origin": "http://localhost:5174",
            "access-control-request-method": "POST",
            "access-control-request-headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5174"
    assert response.headers["access-control-allow-credentials"] == "true"
