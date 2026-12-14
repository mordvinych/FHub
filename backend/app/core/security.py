import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timedelta, timezone

import jwt
import pyotp
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from cryptography.fernet import Fernet

from app.core.settings import settings

_password_hasher = PasswordHasher()
_ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    """Hash a plain-text password with Argon2id."""
    return _password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    """Verify a plain-text password against an Argon2 hash."""
    try:
        return _password_hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def hash_token(raw_value: str) -> str:
    """Return deterministic SHA-256 hex digest for refresh/backup tokens."""
    return hashlib.sha256(raw_value.encode("utf-8")).hexdigest()


def generate_refresh_token() -> str:
    """Generate a high-entropy opaque refresh token."""
    return secrets.token_urlsafe(48)


def create_access_token(user_id: uuid.UUID, token_version: int = 1) -> str:
    """Create short-lived JWT access token bound to user's token_version."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "type": "access",
        "ver": token_version,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.access_token_expire_minutes)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=_ALGORITHM)


def create_two_factor_token(user_id: uuid.UUID) -> str:
    """Create short-lived pending 2FA challenge JWT (5 minutes)."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "type": "2fa_pending",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=5)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=_ALGORITHM)


def decode_token(token: str, expected_type: str) -> uuid.UUID:
    """Decode and validate JWT token type, returning the user UUID."""
    payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[_ALGORITHM])
    if payload.get("type") != expected_type:
        raise jwt.InvalidTokenError("Unexpected token type")
    sub = payload.get("sub")
    if not sub:
        raise jwt.InvalidTokenError("Missing subject")
    return uuid.UUID(str(sub))


def decode_access_token(token: str) -> tuple[uuid.UUID, int]:
    """Decode access JWT and return (user_id, token_version)."""
    payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[_ALGORITHM])
    if payload.get("type") != "access":
        raise jwt.InvalidTokenError("Unexpected token type")
    sub = payload.get("sub")
    if not sub:
        raise jwt.InvalidTokenError("Missing subject")
    ver = payload.get("ver", 1)
    return uuid.UUID(str(sub)), int(ver)


def _fernet() -> Fernet:
    return Fernet(settings.totp_encryption_key.encode("utf-8"))


def generate_totp_secret() -> str:
    """Generate a Base32 TOTP secret."""
    return pyotp.random_base32()


def build_totp_uri(secret: str, email: str) -> str:
    """Build otpauth:// URI for authenticator apps."""
    return pyotp.TOTP(secret).provisioning_uri(name=email, issuer_name="FHub")


def encrypt_totp_secret(secret: str) -> str:
    """Encrypt TOTP secret before storing in PostgreSQL."""
    return _fernet().encrypt(secret.encode("utf-8")).decode("utf-8")


def decrypt_totp_secret(encrypted: str) -> str:
    """Decrypt stored TOTP secret."""
    return _fernet().decrypt(encrypted.encode("utf-8")).decode("utf-8")


def verify_totp_code_once(
    secret: str, code: str, last_used_timestep: int | None = None
) -> tuple[bool, int | None]:
    """Verify a 6-digit TOTP code with ±1 window while rejecting replayed timesteps."""
    cleaned = code.strip().replace(" ", "")
    if len(cleaned) != 6 or not cleaned.isdigit():
        return False, None
    totp = pyotp.TOTP(secret)
    current_step = int(datetime.now(timezone.utc).timestamp() // totp.interval)
    for offset in (-1, 0, 1):
        step = current_step + offset
        if last_used_timestep is not None and step <= last_used_timestep:
            continue
        expected = totp.at(step * totp.interval)
        if hmac.compare_digest(cleaned, expected):
            return True, step
    return False, None


def verify_totp_code(secret: str, code: str) -> bool:
    """Verify a 6-digit TOTP code with ±1 time-step tolerance."""
    ok, _ = verify_totp_code_once(secret, code)
    return ok


def generate_backup_codes(count: int = 8) -> tuple[list[str], list[str]]:
    """Generate readable recovery codes and their SHA-256 hashes."""
    plain_codes: list[str] = []
    hashed_codes: list[str] = []
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(count):
        part1 = "".join(secrets.choice(alphabet) for _ in range(4))
        part2 = "".join(secrets.choice(alphabet) for _ in range(4))
        code = f"{part1}-{part2}"
        plain_codes.append(code)
        hashed_codes.append(hash_token(code.replace("-", "")))
    return plain_codes, hashed_codes


def consume_backup_code(
    candidate_code: str, stored_hashes: list[str] | None
) -> tuple[bool, list[str]]:
    """Verify and consume one unused backup code if it matches."""
    if not stored_hashes:
        return False, []
    normalized = candidate_code.strip().upper().replace("-", "").replace(" ", "")
    candidate_hash = hash_token(normalized)
    for idx, existing in enumerate(stored_hashes):
        if hmac.compare_digest(candidate_hash, existing):
            remaining = stored_hashes[:idx] + stored_hashes[idx + 1 :]
            return True, remaining
    return False, stored_hashes
