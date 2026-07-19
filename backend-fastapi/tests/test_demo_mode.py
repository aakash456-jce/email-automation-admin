from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_demo_user_can_access_protected_routes_without_supabase():
    login_response = client.post(
        "/api/auth/login",
        json={"email": "admin@system.com", "password": "Admin@123"},
    )

    assert login_response.status_code == 200
    token = login_response.json()["token"]

    me_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_response.status_code == 200
    assert me_response.json()["user"]["email"] == "admin@system.com"

    health_response = client.get(
        "/api/monitor/health",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert health_response.status_code == 200
    assert health_response.json()["overall"] in {"healthy", "degraded"}

    users_response = client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert users_response.status_code == 200
    assert users_response.json()["success"] is True

    roles_response = client.get(
        "/api/roles",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert roles_response.status_code == 200
    assert roles_response.json()["success"] is True

    create_response = client.post(
        "/api/users",
        headers={"Authorization": f"Bearer {token}"},
        json={"name": "Test User", "email": "test@example.com", "password": "StrongPass123", "role_id": "demo-role"},
    )
    assert create_response.status_code == 201
    assert create_response.json()["success"] is True
