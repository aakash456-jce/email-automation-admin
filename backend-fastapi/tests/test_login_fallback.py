from fastapi.testclient import TestClient
import importlib.util

spec = importlib.util.spec_from_file_location('main', 'c:/Users/WELCOME/.gemini/antigravity/scratch/email-automation-admin/backend-fastapi/main.py')
main = importlib.util.module_from_spec(spec)
spec.loader.exec_module(main)

client = TestClient(main.app)


def test_login_works_with_demo_fallback():
    response = client.post('/api/auth/login', json={"email": "admin@system.com", "password": "Admin@123"})
    assert response.status_code == 200
    data = response.json()
    assert data['success'] is True
    assert data['user']['role'] == 'Admin'
