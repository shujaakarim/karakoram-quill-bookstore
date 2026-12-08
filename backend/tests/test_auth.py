def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "database": "connected"}


def test_signup_assigns_customer_and_sets_cookies(client):
    res = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Alice Reader",
            "email": "Alice@Example.com",
            "password": "StrongPassword1!",
            "role": "admin",  # Attempt privilege escalation; must be ignored
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "alice@example.com"
    assert data["role"] == "customer"
    assert "password_hash" not in data
    assert "access_token" in client.cookies
    assert "csrf_token" in client.cookies


def test_signup_duplicate_email_case_insensitive(client):
    payload = {
        "full_name": "Bob Reader",
        "email": "bob@example.com",
        "password": "StrongPassword1!",
    }
    assert client.post("/api/auth/signup", json=payload).status_code == 201
    res2 = client.post(
        "/api/auth/signup",
        json={**payload, "email": "BOB@EXAMPLE.COM"},
    )
    assert res2.status_code == 409


def test_login_me_and_logout_with_csrf(client):
    client.post(
        "/api/auth/signup",
        json={
            "full_name": "Charlie Reader",
            "email": "charlie@example.com",
            "password": "StrongPassword1!",
        },
    )
    client.cookies.clear()

    # Invalid password rejected
    bad = client.post(
        "/api/auth/login",
        json={"email": "charlie@example.com", "password": "WrongPassword1!"},
    )
    assert bad.status_code == 401

    # Valid login sets cookies
    ok = client.post(
        "/api/auth/login",
        json={"email": "charlie@example.com", "password": "StrongPassword1!"},
    )
    assert ok.status_code == 200
    assert ok.json()["email"] == "charlie@example.com"

    # /api/auth/me works
    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert "password_hash" not in me.json()

    # Logout without CSRF fails with 403
    no_csrf = client.post("/api/auth/logout")
    assert no_csrf.status_code == 403

    # Logout with CSRF succeeds and clears session
    csrf = client.cookies.get("csrf_token")
    out = client.post("/api/auth/logout", headers={"X-CSRF-Token": csrf})
    assert out.status_code == 200
    assert client.get("/api/auth/me").status_code == 401


def test_login_rate_limiting(client):
    for _ in range(5):
        res = client.post(
            "/api/auth/login",
            json={"email": "nobody@example.com", "password": "WrongPassword1!"},
        )
        assert res.status_code == 401

    limited = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "WrongPassword1!"},
    )
    assert limited.status_code == 429
