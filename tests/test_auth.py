"""Auth tests: run from the repo root with `pytest`."""
import os
import sys
import tempfile

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
os.chdir(ROOT)  # main.py loads models/ with relative paths
os.environ["POSHAN_DB_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ.pop("GEMINI_API_KEY", None)

from fastapi.testclient import TestClient  # noqa: E402
import main  # noqa: E402

client = TestClient(main.app)

PROFILE = {
    "username": "priya", "password": "correct-horse", "name": "Priya", "age": 25,
    "sex": "Female", "weight": 55, "diet_type": "Vegetarian",
    "activity": "Moderate", "monthly_budget": 5000,
}
FOOD = [{"food": "spinach", "frequency": "Daily", "portion": "Medium"}]


def auth(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module")
def token():
    r = client.post("/user/register", json=PROFILE)
    assert r.status_code == 200
    return r.json()["token"]


def test_no_hardcoded_key():
    src = open(os.path.join(ROOT, "main.py"), encoding="utf-8").read()
    assert "AIza" not in src


def test_password_not_stored_in_plain_text(token):
    con = main.get_db()
    row = con.execute("SELECT password_hash FROM users WHERE username='priya'").fetchone()
    con.close()
    assert "correct-horse" not in row["password_hash"]


def test_short_password_rejected():
    r = client.post("/user/register", json={**PROFILE, "username": "x1y2z3", "password": "short"})
    assert r.status_code == 422


def test_cannot_overwrite_other_user(token):
    r = client.post("/user/register", json={**PROFILE, "password": "attacker-pass", "name": "Hacker"})
    assert r.status_code == 409


def test_endpoints_need_token():
    assert client.get("/history/priya").status_code == 401
    assert client.post("/assess", json={"username": "priya", "food_log": FOOD}).status_code == 401
    assert client.get("/history/priya", headers=auth("garbage")).status_code == 401


def test_assess_and_history_with_token(token):
    r = client.post("/assess", json={"username": "priya", "food_log": FOOD}, headers=auth(token))
    assert r.status_code == 200
    r = client.get("/history/priya", headers=auth(token))
    assert r.status_code == 200 and len(r.json()["history"]) == 1


def test_cannot_read_other_users_history(token):
    other = client.post("/user/register", json={**PROFILE, "username": "ravi"}).json()["token"]
    assert client.get("/history/priya", headers=auth(other)).status_code == 403


def test_login(token):
    assert client.post("/user/login", json={"username": "priya", "password": "wrong-pass"}).status_code == 401
    r = client.post("/user/login", json={"username": "priya", "password": "correct-horse"})
    assert r.status_code == 200 and r.json()["token"]


def test_profile_hides_password_hash(token):
    r = client.get("/user/priya", headers=auth(token))
    assert r.status_code == 200 and "password_hash" not in r.json()
