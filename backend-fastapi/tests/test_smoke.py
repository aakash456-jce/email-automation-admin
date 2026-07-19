from fastapi.testclient import TestClient
import importlib.util

spec = importlib.util.spec_from_file_location('main', 'c:/Users/WELCOME/.gemini/antigravity/scratch/email-automation-admin/backend-fastapi/main.py')
main = importlib.util.module_from_spec(spec)
spec.loader.exec_module(main)

client = TestClient(main.app)


def test_ping():
    response = client.get('/api/ping')
    assert response.status_code == 200
