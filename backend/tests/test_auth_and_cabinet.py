from datetime import datetime, timedelta, timezone

import pyotp
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.user import User


def _sequential_totp_codes(secret: str) -> tuple[str, str, str]:
    totp = pyotp.TOTP(secret)
    now = datetime.now(timezone.utc)
    return (
        totp.at(now - timedelta(seconds=30)),
        totp.at(now),
        totp.at(now + timedelta(seconds=30)),
    )


def _register_user(
    client: TestClient,
    email: str = "user@example.com",
    password: str = "StrongPass123",
    full_name: str = "Тест Пользователь",
):
    return client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "full_name": full_name},
    )


def test_register_sets_httponly_cookie_and_omits_refresh_in_json(client: TestClient) -> None:
    res = _register_user(client)
    assert res.status_code == 201
    data = res.json()
    assert data["access_token"]
    assert data["refresh_token"] is None
    assert data["user"]["email"] == "user@example.com"

    set_cookie = res.headers.get("set-cookie", "")
    assert "fhub_refresh_token=" in set_cookie
    assert "HttpOnly" in set_cookie

    me_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {data['access_token']}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["user"]["email"] == "user@example.com"
    assert me_res.json()["two_factor_enabled"] is False


def test_refresh_rotates_cookie_and_revokes_old_token(client: TestClient) -> None:
    reg = _register_user(client)
    old_cookie = reg.cookies.get("fhub_refresh_token")
    assert old_cookie

    ref = client.post("/api/auth/refresh", json={})
    assert ref.status_code == 200
    assert ref.json()["access_token"]
    assert ref.json()["refresh_token"] is None
    new_cookie = ref.cookies.get("fhub_refresh_token")
    assert new_cookie
    assert new_cookie != old_cookie

    # Replaying rotated old refresh token must fail
    client.cookies.clear()
    client.cookies.set("fhub_refresh_token", old_cookie, path="/api/auth")
    replay = client.post("/api/auth/refresh", json={})
    assert replay.status_code == 401


def test_logout_revokes_session_and_clears_cookie(client: TestClient) -> None:
    reg = _register_user(client)
    assert reg.cookies.get("fhub_refresh_token")

    out = client.post("/api/auth/logout", json={})
    assert out.status_code == 200

    after = client.post("/api/auth/refresh", json={})
    assert after.status_code == 401


def test_two_factor_setup_confirm_login_and_disable(client: TestClient) -> None:
    reg = _register_user(client)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    setup = client.post("/api/auth/2fa/setup", headers=headers)
    assert setup.status_code == 200
    secret = setup.json()["secret"]
    assert "FHub" in setup.json()["otpauth_uri"]

    code_prev, code_now, code_next = _sequential_totp_codes(secret)
    bad_code = "000000" if code_prev not in {"000000"} and code_now != "000000" and code_next != "000000" else "111111"
    bad_confirm = client.post("/api/auth/2fa/confirm", json={"code": bad_code}, headers=headers)
    assert bad_confirm.status_code == 400

    confirm = client.post("/api/auth/2fa/confirm", json={"code": code_prev}, headers=headers)
    assert confirm.status_code == 200
    assert confirm.json()["enabled"] is True

    # Login now requires 2FA step
    client.cookies.clear()
    step1 = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "StrongPass123"},
    )
    assert step1.status_code == 200
    assert step1.json()["requires_2fa"] is True
    assert step1.json()["access_token"] is None
    pending_token = step1.json()["two_factor_token"]

    step2 = client.post(
        "/api/auth/login/2fa",
        json={"two_factor_token": pending_token, "code": code_now},
    )
    assert step2.status_code == 200
    new_access = step2.json()["access_token"]
    assert new_access
    assert step2.cookies.get("fhub_refresh_token")

    # Disable 2FA
    disable = client.post(
        "/api/auth/2fa/disable",
        json={"password": "StrongPass123", "code": code_next},
        headers={"Authorization": f"Bearer {new_access}"},
    )
    assert disable.status_code == 200
    assert disable.json()["enabled"] is False


def test_change_password_and_reset_via_google_authenticator(client: TestClient) -> None:
    # Account without 2FA cannot reset via /password/reset-2fa
    _register_user(client, email="no2fa@example.com", password="Password123")
    no2fa_reset = client.post(
        "/api/auth/password/reset-2fa",
        json={"email": "no2fa@example.com", "code": "123456", "new_password": "NewPassword123"},
    )
    assert no2fa_reset.status_code == 400

    # Account with 2FA enabled
    reg = _register_user(client, email="with2fa@example.com", password="InitialPass123")
    access = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {access}"}
    secret = client.post("/api/auth/2fa/setup", headers=headers).json()["secret"]
    code_prev, code_now, code_next = _sequential_totp_codes(secret)

    client.post(
        "/api/auth/2fa/confirm",
        json={"code": code_prev},
        headers=headers,
    )

    # Change password inside cabinet requires 2FA code when enabled
    missing_code = client.post(
        "/api/auth/password/change",
        json={"current_password": "InitialPass123", "new_password": "ChangedPass123"},
        headers=headers,
    )
    assert missing_code.status_code == 400

    changed = client.post(
        "/api/auth/password/change",
        json={
            "current_password": "InitialPass123",
            "new_password": "ChangedPass123",
            "code": code_now,
        },
        headers=headers,
    )
    assert changed.status_code == 200
    assert changed.json()["access_token"]
    # Old access token must be rejected immediately after password change
    assert client.get("/api/auth/me", headers=headers).status_code == 401

    # Reset forgotten password via Google Authenticator revokes sessions
    reset = client.post(
        "/api/auth/password/reset-2fa",
        json={
            "email": "with2fa@example.com",
            "code": code_next,
            "new_password": "RecoveredPass123",
        },
    )
    assert reset.status_code == 200
    assert client.post("/api/auth/refresh", json={}).status_code == 401

    login_new = client.post(
        "/api/auth/login",
        json={"email": "with2fa@example.com", "password": "RecoveredPass123"},
    )
    assert login_new.status_code == 200
    assert login_new.json()["requires_2fa"] is True


def test_rate_limiting_on_login_and_2fa(client: TestClient) -> None:
    _register_user(client)

    for _ in range(8):
        res = client.post(
            "/api/auth/login",
            json={"email": "user@example.com", "password": "WrongPassword"},
        )
        assert res.status_code == 401

    blocked = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "WrongPassword"},
    )
    assert blocked.status_code == 429

    # Rate limit on /login/2fa (5 req / 60s)
    for _ in range(5):
        res_2fa = client.post(
            "/api/auth/login/2fa",
            json={"two_factor_token": "invalid", "code": "123456"},
        )
        assert res_2fa.status_code == 401

    blocked_2fa = client.post(
        "/api/auth/login/2fa",
        json={"two_factor_token": "invalid", "code": "123456"},
    )
    assert blocked_2fa.status_code == 429


def test_cabinet_requires_auth_and_manages_goals(client: TestClient) -> None:
    assert client.get("/api/cabinet/overview").status_code == 401

    reg = _register_user(client)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    created = client.post(
        "/api/cabinet/goals",
        json={"title": "Резерв", "target_amount_rub": 300000, "current_amount_rub": 50000},
        headers=headers,
    )
    assert created.status_code == 201
    goal_id = created.json()["id"]

    overview = client.get("/api/cabinet/overview", headers=headers)
    assert overview.status_code == 200
    assert len(overview.json()["financial_goals"]) == 1

    patched = client.patch(
        f"/api/cabinet/goals/{goal_id}",
        json={"current_amount_rub": 75000},
        headers=headers,
    )
    assert patched.status_code == 200
    assert patched.json()["current_amount_rub"] == 75000

    deleted = client.delete(f"/api/cabinet/goals/{goal_id}", headers=headers)
    assert deleted.status_code == 204


def test_totp_replay_within_same_timestep_rejected(client: TestClient) -> None:
    reg = _register_user(client, email="replay@example.com")
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    secret = client.post("/api/auth/2fa/setup", headers=headers).json()["secret"]
    code_prev, code_now, _ = _sequential_totp_codes(secret)

    assert (
        client.post("/api/auth/2fa/confirm", json={"code": code_prev}, headers=headers).status_code
        == 200
    )

    # Same timestep code must be rejected on login/2fa
    step1 = client.post(
        "/api/auth/login",
        json={"email": "replay@example.com", "password": "StrongPass123"},
    )
    pending = step1.json()["two_factor_token"]
    replayed = client.post(
        "/api/auth/login/2fa",
        json={"two_factor_token": pending, "code": code_prev},
    )
    assert replayed.status_code == 401

    # Next timestep succeeds
    ok = client.post(
        "/api/auth/login/2fa",
        json={"two_factor_token": pending, "code": code_now},
    )
    assert ok.status_code == 200


def test_logout_all_invalidates_all_access_and_refresh_tokens(client: TestClient) -> None:
    reg = _register_user(client, email="logoutall@example.com")
    token1 = reg.json()["access_token"]
    login2 = client.post(
        "/api/auth/login",
        json={"email": "logoutall@example.com", "password": "StrongPass123"},
    )
    token2 = login2.json()["access_token"]

    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token1}"}).status_code == 200
    out_all = client.post("/api/auth/logout-all", headers={"Authorization": f"Bearer {token2}"})
    assert out_all.status_code == 200

    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token1}"}).status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token2}"}).status_code == 401
    assert client.post("/api/auth/refresh", json={}).status_code == 401


def test_weak_password_and_inactive_user_rejected(
    client: TestClient, db_session: Session
) -> None:
    assert _register_user(client, email="weak1@example.com", password="12345678").status_code == 422
    assert _register_user(client, email="weak2@example.com", password="aaaaaaaa").status_code == 422

    _register_user(client, email="inactive@example.com", password="StrongPass123")
    user = db_session.query(User).filter(User.email == "inactive@example.com").one()
    user.is_active = False
    db_session.commit()

    res = client.post(
        "/api/auth/login",
        json={"email": "inactive@example.com", "password": "StrongPass123"},
    )
    assert res.status_code == 401
    assert res.json()["detail"] == "Неверный email или пароль"


def test_rate_limiting_on_refresh_and_2fa_setup(client: TestClient) -> None:
    reg = _register_user(client, email="rl@example.com")
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    for _ in range(10):
        assert client.post("/api/auth/2fa/setup", headers=headers).status_code == 200
    assert client.post("/api/auth/2fa/setup", headers=headers).status_code == 429

    client.cookies.clear()
    for _ in range(30):
        assert client.post("/api/auth/refresh", json={}).status_code == 401
    assert client.post("/api/auth/refresh", json={}).status_code == 429


def test_cabinet_overview_hides_sessions_and_enforces_limits(client: TestClient) -> None:
    reg = _register_user(client, email="limits@example.com")
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    overview = client.get("/api/cabinet/overview", headers=headers)
    assert overview.status_code == 200
    assert overview.json()["sessions"] == []

    # Integer overflow / unrealistic upper-bound blocked by validation
    huge_income = client.patch(
        "/api/cabinet/profile",
        json={"monthly_income_rub": 10_000_000_000},
        headers=headers,
    )
    assert huge_income.status_code == 422


def test_cookie_origin_validation_blocks_foreign_origin(client: TestClient) -> None:
    _register_user(client, email="origin@example.com")

    foreign = client.post(
        "/api/auth/refresh",
        json={},
        headers={"Origin": "https://evil.example.com"},
    )
    assert foreign.status_code == 403

    same_origin = client.post(
        "/api/auth/refresh",
        json={},
        headers={"Origin": "http://localhost:3000"},
    )
    assert same_origin.status_code == 200


def test_rate_limit_extracts_rightmost_public_ip_from_proxy_chain(client: TestClient) -> None:
    from starlette.requests import Request
    from app.core.rate_limit import get_client_ip

    scope = {
        "type": "http",
        "client": ("172.18.0.1", 12345),
        "headers": [
            (b"x-real-ip", b"172.18.0.1"),
            (b"x-forwarded-for", b"9.9.9.9, 1.1.1.1, 172.18.0.1"),
        ],
    }
    req = Request(scope)
    assert get_client_ip(req) == "1.1.1.1"
