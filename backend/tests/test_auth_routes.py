import pytest
from app import create_app


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("MONGO_DB_NAME", "sentinel_api_test_auth")
    app = create_app()
    app.config["TESTING"] = True
    mongo = app.extensions["mongo"]
    mongo.db.users.delete_many({})
    with app.test_client() as test_client:
        yield test_client
    mongo.db.users.delete_many({})


def test_signup_invalid_email(client):
    res = client.post("/auth/signup", json={"email": "notanemail", "password": "ValidPassword123!"})
    assert res.status_code == 400
    assert res.json["error"] == "invalid_email"


def test_signup_weak_password(client):
    res = client.post("/auth/signup", json={"email": "user@example.com", "password": "123"})
    assert res.status_code == 400
    assert res.json["error"] == "invalid_password"


def test_signup_duplicate_email(client):
    user_data = {"email": "dupe@example.com", "password": "ValidPassword123!"}
    res1 = client.post("/auth/signup", json=user_data)
    assert res1.status_code == 201

    res2 = client.post("/auth/signup", json=user_data)
    assert res2.status_code == 409
    assert res2.json["error"] == "email_in_use"


def test_login_wrong_password(client):
    client.post("/auth/signup", json={"email": "login@example.com", "password": "ValidPassword123!"})

    res = client.post("/auth/login", json={"email": "login@example.com", "password": "WrongPassword123!"})
    assert res.status_code == 401
    assert res.json["error"] == "invalid_credentials"


def test_auth_me_requires_token(client):
    res_no_token = client.get("/auth/me")
    assert res_no_token.status_code == 401
    assert res_no_token.json["error"] == "authentication_required"

    # Signup and get token
    res_signup = client.post("/auth/signup", json={"email": "me@example.com", "password": "ValidPassword123!"})
    token = res_signup.json["access_token"]

    res_with_token = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res_with_token.status_code == 200
    assert res_with_token.json["user"]["email"] == "me@example.com"


def test_forgot_and_reset_password(client):
    client.post("/auth/signup", json={"email": "reset@example.com", "password": "OldPassword123!"})

    res_forgot = client.post("/auth/forgot-password", json={"email": "reset@example.com"})
    assert res_forgot.status_code == 200
    token = res_forgot.json.get("reset_token")
    assert token is not None

    # Reset password with token
    res_reset = client.post("/auth/reset-password", json={"reset_token": token, "new_password": "NewPassword123!"})
    assert res_reset.status_code == 200

    # Old password fails
    res_old = client.post("/auth/login", json={"email": "reset@example.com", "password": "OldPassword123!"})
    assert res_old.status_code == 401

    # New password succeeds
    res_new = client.post("/auth/login", json={"email": "reset@example.com", "password": "NewPassword123!"})
    assert res_new.status_code == 200

