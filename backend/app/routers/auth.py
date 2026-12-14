from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse
import uuid

import jwt
from fastapi import APIRouter, Body, Cookie, Depends, HTTPException, Request, Response, status
from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.rate_limit import get_client_ip, rate_limiter
from app.core.security import (
    build_totp_uri,
    create_access_token,
    create_two_factor_token,
    decode_token,
    decrypt_totp_secret,
    encrypt_totp_secret,
    generate_refresh_token,
    generate_totp_secret,
    hash_password,
    hash_token,
    verify_password,
    verify_totp_code_once,
)
from app.core.settings import settings
from app.db.session import get_db
from app.models.user import User, UserProfile, UserSession, UserTwoFactor
from app.schemas.auth import (
    AuthMeOut,
    AuthTokensOut,
    LoginIn,
    LoginTwoFactorIn,
    LogoutIn,
    PasswordChangeIn,
    PasswordResetTwoFactorIn,
    RefreshIn,
    RegisterIn,
    TwoFactorConfirmIn,
    TwoFactorConfirmOut,
    TwoFactorDisableIn,
    TwoFactorSetupOut,
    UserOut,
    UserProfileOut,
)

router = APIRouter(prefix="/auth", tags=["auth"])
REFRESH_COOKIE_NAME = "fhub_refresh_token"


def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def _is_https_request(request: Request) -> bool:
    return (
        request.url.scheme == "https"
        or request.headers.get("x-forwarded-proto", "").lower() == "https"
    )


def _set_refresh_cookie(response: Response, request: Request, raw_refresh: str) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=raw_refresh,
        httponly=True,
        samesite="lax",
        secure=_is_https_request(request),
        max_age=settings.refresh_token_expire_days * 86400,
        path="/api/auth",
    )


def _clear_refresh_cookie(response: Response, request: Request) -> None:
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        httponly=True,
        samesite="lax",
        secure=_is_https_request(request),
        path="/api/auth",
    )


def _revoke_all_user_sessions(db: Session, user_id: uuid.UUID) -> None:
    now = datetime.now(timezone.utc)
    active_sessions = db.scalars(
        select(UserSession).where(
            UserSession.user_id == user_id,
            UserSession.revoked_at.is_(None),
        )
    ).all()
    for sess in active_sessions:
        sess.revoked_at = now
        db.add(sess)


def _verify_cookie_origin(request: Request) -> None:
    """Ensure browser cookie requests originate from same host or allowed CORS origins."""
    origin = request.headers.get("origin")
    if not origin:
        return
    clean_origin = origin.rstrip("/")
    if clean_origin in settings.cors_origin_list:
        return
    parsed = urlparse(clean_origin)
    host_header = (request.headers.get("host") or "").lower()
    if parsed.scheme in {"http", "https"} and host_header and parsed.netloc.lower() == host_header:
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Недопустимый источник запроса",
    )


def _issue_session_tokens(
    db: Session, user: User, request: Request
) -> tuple[str, str]:
    now = datetime.now(timezone.utc)
    db.execute(
        delete(UserSession).where(
            UserSession.user_id == user.id,
            or_(
                UserSession.expires_at < now - timedelta(days=1),
                UserSession.revoked_at < now - timedelta(days=7),
            ),
        )
    )
    raw_refresh = generate_refresh_token()
    session = UserSession(
        user_id=user.id,
        token_hash=hash_token(raw_refresh),
        user_agent=(request.headers.get("user-agent") or "")[:255] or None,
        ip_address=get_client_ip(request),
        expires_at=now + timedelta(days=settings.refresh_token_expire_days),
    )
    user.last_login_at = now
    db.add(session)
    db.commit()
    db.refresh(user)
    return create_access_token(user.id, token_version=user.token_version), raw_refresh


def _ensure_profile_and_2fa(db: Session, user: User) -> tuple[UserProfile, UserTwoFactor]:
    profile = db.get(UserProfile, user.id)
    if profile is None:
        profile = UserProfile(user_id=user.id)
        db.add(profile)

    two_factor = db.get(UserTwoFactor, user.id)
    if two_factor is None:
        two_factor = UserTwoFactor(user_id=user.id, is_enabled=False, method="totp")
        db.add(two_factor)

    db.commit()
    db.refresh(profile)
    db.refresh(two_factor)
    return profile, two_factor


@router.post("/register", response_model=AuthTokensOut, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterIn,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthTokensOut:
    """Create a new user account, profile, and initial session."""
    client_ip = get_client_ip(request)
    rate_limiter.check(f"register:{client_ip}", limit=5, window_seconds=60)

    normalized_email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Пользователь с таким email уже зарегистрирован",
        )

    user = User(
        email=normalized_email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip() if payload.full_name else None,
    )
    db.add(user)
    db.flush()

    db.add(UserProfile(user_id=user.id))
    db.add(UserTwoFactor(user_id=user.id, is_enabled=False, method="totp"))
    db.commit()
    db.refresh(user)

    access_token, refresh_token = _issue_session_tokens(db, user, request)
    _set_refresh_cookie(response, request, refresh_token)
    return AuthTokensOut(
        requires_2fa=False,
        access_token=access_token,
        user=UserOut.model_validate(user),
    )


@router.post("/login", response_model=AuthTokensOut)
def login(
    payload: LoginIn,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthTokensOut:
    """Authenticate by email/password; return 2FA challenge if enabled."""
    client_ip = get_client_ip(request)
    normalized_email = payload.email.strip().lower()
    rate_limiter.check(f"login:ip:{client_ip}", limit=10, window_seconds=60)
    rate_limiter.check(f"login:email:{normalized_email}", limit=8, window_seconds=60)

    user = db.scalar(select(User).where(User.email == normalized_email))
    if (
        user is None
        or not user.is_active
        or not verify_password(payload.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный email или пароль",
        )

    _, two_factor = _ensure_profile_and_2fa(db, user)
    if two_factor.is_enabled:
        return AuthTokensOut(
            requires_2fa=True,
            two_factor_token=create_two_factor_token(user.id),
        )

    access_token, refresh_token = _issue_session_tokens(db, user, request)
    _set_refresh_cookie(response, request, refresh_token)
    return AuthTokensOut(
        requires_2fa=False,
        access_token=access_token,
        user=UserOut.model_validate(user),
    )


@router.post("/login/2fa", response_model=AuthTokensOut)
def login_two_factor(
    payload: LoginTwoFactorIn,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthTokensOut:
    """Complete login by verifying a Google Authenticator 6-digit TOTP code."""
    client_ip = get_client_ip(request)
    rate_limiter.check(f"login_2fa:{client_ip}", limit=5, window_seconds=60)

    try:
        user_id = decode_token(payload.two_factor_token, expected_type="2fa_pending")
    except (jwt.PyJWTError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Сессия подтверждения 2FA истекла, войдите заново",
        ) from exc

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Пользователь не найден",
        )

    two_factor = db.get(UserTwoFactor, user.id)
    if two_factor is None or not two_factor.is_enabled or not two_factor.totp_secret_encrypted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Двухфакторная аутентификация не настроена",
        )

    secret = decrypt_totp_secret(two_factor.totp_secret_encrypted)
    valid, matched_step = verify_totp_code_once(
        secret, payload.code, last_used_timestep=two_factor.last_used_timestep
    )
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный или уже использованный 6-значный код Google Authenticator",
        )

    two_factor.last_used_timestep = matched_step
    db.add(two_factor)

    access_token, refresh_token = _issue_session_tokens(db, user, request)
    _set_refresh_cookie(response, request, refresh_token)
    return AuthTokensOut(
        requires_2fa=False,
        access_token=access_token,
        user=UserOut.model_validate(user),
    )


@router.post("/refresh", response_model=AuthTokensOut)
def refresh_tokens(
    request: Request,
    response: Response,
    payload: RefreshIn | None = Body(default=None),
    refresh_cookie: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    db: Session = Depends(get_db),
) -> AuthTokensOut:
    """Rotate HttpOnly refresh token cookie and return a new short-lived access token."""
    _verify_cookie_origin(request)
    rate_limiter.check(f"refresh:{get_client_ip(request)}", limit=30, window_seconds=60)
    raw_refresh = refresh_cookie or (payload.refresh_token if payload else None)
    if not raw_refresh:
        _clear_refresh_cookie(response, request)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Сессия недействительна или отсутствует",
        )

    token_hash = hash_token(raw_refresh)
    session = db.scalar(select(UserSession).where(UserSession.token_hash == token_hash))

    now = datetime.now(timezone.utc)
    if (
        session is None
        or session.revoked_at is not None
        or _as_utc(session.expires_at) <= now
    ):
        _clear_refresh_cookie(response, request)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Сессия недействительна или истекла",
        )

    user = db.get(User, session.user_id)
    if user is None or not user.is_active:
        _clear_refresh_cookie(response, request)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Пользователь не найден",
        )

    session.revoked_at = now
    db.add(session)
    db.commit()

    access_token, new_refresh = _issue_session_tokens(db, user, request)
    _set_refresh_cookie(response, request, new_refresh)
    return AuthTokensOut(
        requires_2fa=False,
        access_token=access_token,
        user=UserOut.model_validate(user),
    )


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    payload: LogoutIn | None = Body(default=None),
    refresh_cookie: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Revoke refresh token session and clear HttpOnly cookie."""
    _verify_cookie_origin(request)
    raw_refresh = refresh_cookie or (payload.refresh_token if payload else None)
    if raw_refresh:
        token_hash = hash_token(raw_refresh)
        session = db.scalar(select(UserSession).where(UserSession.token_hash == token_hash))
        if session is not None and session.revoked_at is None:
            session.revoked_at = datetime.now(timezone.utc)
            db.add(session)
            db.commit()
    _clear_refresh_cookie(response, request)
    return {"status": "ok"}


@router.post("/logout-all")
def logout_all_sessions(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Revoke all refresh sessions and invalidate all active access tokens."""
    current_user.token_version += 1
    db.add(current_user)
    _revoke_all_user_sessions(db, current_user.id)
    db.commit()
    _clear_refresh_cookie(response, request)
    return {"status": "ok"}


@router.get("/me", response_model=AuthMeOut)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AuthMeOut:
    """Return current authenticated user, profile, and 2FA status."""
    profile, two_factor = _ensure_profile_and_2fa(db, current_user)
    return AuthMeOut(
        user=UserOut.model_validate(current_user),
        profile=UserProfileOut.model_validate(profile),
        two_factor_enabled=two_factor.is_enabled,
    )


@router.post("/2fa/setup", response_model=TwoFactorSetupOut)
def setup_two_factor(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TwoFactorSetupOut:
    """Generate a new TOTP secret and otpauth URI (requires confirmation to enable)."""
    rate_limiter.check(f"2fa_setup:{current_user.id}", limit=10, window_seconds=60)
    _, two_factor = _ensure_profile_and_2fa(db, current_user)
    if two_factor.is_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Двухфакторная аутентификация уже включена",
        )

    secret = generate_totp_secret()
    two_factor.totp_secret_encrypted = encrypt_totp_secret(secret)
    two_factor.method = "totp"
    two_factor.last_used_timestep = None
    db.add(two_factor)
    db.commit()

    return TwoFactorSetupOut(
        secret=secret,
        otpauth_uri=build_totp_uri(secret, current_user.email),
    )


@router.post("/2fa/confirm", response_model=TwoFactorConfirmOut)
def confirm_two_factor(
    payload: TwoFactorConfirmIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TwoFactorConfirmOut:
    """Verify the first TOTP code and enable Google Authenticator 2FA."""
    rate_limiter.check(f"2fa_confirm:{current_user.id}", limit=10, window_seconds=60)
    _, two_factor = _ensure_profile_and_2fa(db, current_user)
    if not two_factor.totp_secret_encrypted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сначала запустите настройку 2FA",
        )

    secret = decrypt_totp_secret(two_factor.totp_secret_encrypted)
    valid, matched_step = verify_totp_code_once(
        secret, payload.code, last_used_timestep=two_factor.last_used_timestep
    )
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неверный или уже использованный 6-значный код Google Authenticator",
        )

    two_factor.is_enabled = True
    two_factor.backup_codes_hash = None
    two_factor.last_used_timestep = matched_step
    two_factor.confirmed_at = datetime.now(timezone.utc)
    db.add(two_factor)
    db.commit()

    return TwoFactorConfirmOut(enabled=True, backup_codes=[])


@router.post("/2fa/disable")
def disable_two_factor(
    payload: TwoFactorDisableIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    """Disable 2FA after verifying password and active Google Authenticator code."""
    rate_limiter.check(f"2fa_disable:{current_user.id}", limit=5, window_seconds=60)
    if not verify_password(payload.password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный текущий пароль",
        )

    _, two_factor = _ensure_profile_and_2fa(db, current_user)
    if not two_factor.is_enabled or not two_factor.totp_secret_encrypted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Двухфакторная аутентификация не включена",
        )

    secret = decrypt_totp_secret(two_factor.totp_secret_encrypted)
    valid, _ = verify_totp_code_once(
        secret, payload.code, last_used_timestep=two_factor.last_used_timestep
    )
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неверный или уже использованный 6-значный код Google Authenticator",
        )

    two_factor.is_enabled = False
    two_factor.totp_secret_encrypted = None
    two_factor.backup_codes_hash = None
    two_factor.last_used_timestep = None
    two_factor.confirmed_at = None
    db.add(two_factor)
    db.commit()

    return {"enabled": False}


@router.post("/password/change", response_model=AuthTokensOut)
def change_password(
    payload: PasswordChangeIn,
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AuthTokensOut:
    """Change password inside cabinet (requires Google Authenticator code if 2FA is active)."""
    rate_limiter.check(f"pwd_change:{current_user.id}", limit=5, window_seconds=60)
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный текущий пароль",
        )

    _, two_factor = _ensure_profile_and_2fa(db, current_user)
    if two_factor.is_enabled and two_factor.totp_secret_encrypted:
        if not payload.code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Введите 6-значный код из Google Authenticator",
            )
        secret = decrypt_totp_secret(two_factor.totp_secret_encrypted)
        valid, matched_step = verify_totp_code_once(
            secret, payload.code, last_used_timestep=two_factor.last_used_timestep
        )
        if not valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Неверный или уже использованный 6-значный код Google Authenticator",
            )
        two_factor.last_used_timestep = matched_step
        db.add(two_factor)

    current_user.password_hash = hash_password(payload.new_password)
    current_user.token_version += 1
    db.add(current_user)
    _revoke_all_user_sessions(db, current_user.id)
    db.commit()

    access_token, refresh_token = _issue_session_tokens(db, current_user, request)
    _set_refresh_cookie(response, request, refresh_token)
    return AuthTokensOut(
        requires_2fa=False,
        access_token=access_token,
        user=UserOut.model_validate(current_user),
    )


@router.post("/password/reset-2fa")
def reset_password_with_two_factor(
    payload: PasswordResetTwoFactorIn,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Reset forgotten password using Google Authenticator 2FA code."""
    client_ip = get_client_ip(request)
    normalized_email = payload.email.strip().lower()
    rate_limiter.check(f"pwd_reset:ip:{client_ip}", limit=5, window_seconds=60)
    rate_limiter.check(f"pwd_reset:email:{normalized_email}", limit=5, window_seconds=60)

    user = db.scalar(select(User).where(User.email == normalized_email))
    two_factor = db.get(UserTwoFactor, user.id) if user else None
    if (
        user is None
        or not user.is_active
        or two_factor is None
        or not two_factor.is_enabled
        or not two_factor.totp_secret_encrypted
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Не удалось сбросить пароль. Проверьте данные и код Google Authenticator.",
        )

    secret = decrypt_totp_secret(two_factor.totp_secret_encrypted)
    valid, matched_step = verify_totp_code_once(
        secret, payload.code, last_used_timestep=two_factor.last_used_timestep
    )
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Не удалось сбросить пароль. Проверьте данные и код Google Authenticator.",
        )

    two_factor.last_used_timestep = matched_step
    db.add(two_factor)
    user.password_hash = hash_password(payload.new_password)
    user.token_version += 1
    db.add(user)
    _revoke_all_user_sessions(db, user.id)
    db.commit()
    _clear_refresh_cookie(response, request)

    return {"status": "ok"}
