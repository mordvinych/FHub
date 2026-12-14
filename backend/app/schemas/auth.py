import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


def _validate_password_strength(value: str) -> str:
    if len(set(value)) < 2 or not any(ch.isalpha() for ch in value) or not any(
        ch.isdigit() for ch in value
    ):
        raise ValueError("Пароль должен быть от 8 символов и содержать буквы и цифры")
    return value


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=120)

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, value: str) -> str:
        return _validate_password_strength(value)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class LoginTwoFactorIn(BaseModel):
    two_factor_token: str
    code: str = Field(min_length=4, max_length=32)


class RefreshIn(BaseModel):
    refresh_token: str | None = None


class LogoutIn(BaseModel):
    refresh_token: str | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str | None = None
    role: str
    is_active: bool
    is_verified: bool
    created_at: datetime
    last_login_at: datetime | None = None


class UserProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    preferred_theme: str
    risk_profile: str | None = None
    monthly_income_rub: int | None = None
    monthly_expenses_rub: int | None = None
    updated_at: datetime


class AuthMeOut(BaseModel):
    user: UserOut
    profile: UserProfileOut
    two_factor_enabled: bool


class AuthTokensOut(BaseModel):
    requires_2fa: bool = False
    two_factor_token: str | None = None
    access_token: str | None = None
    refresh_token: str | None = None
    token_type: str = "bearer"
    user: UserOut | None = None


class TwoFactorSetupOut(BaseModel):
    secret: str
    otpauth_uri: str


class TwoFactorConfirmIn(BaseModel):
    code: str = Field(min_length=6, max_length=12)


class TwoFactorConfirmOut(BaseModel):
    enabled: bool
    backup_codes: list[str]


class TwoFactorDisableIn(BaseModel):
    password: str = Field(min_length=1, max_length=128)
    code: str = Field(min_length=4, max_length=32)


class PasswordChangeIn(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)
    code: str | None = Field(default=None, max_length=32)

    @field_validator("new_password")
    @classmethod
    def check_new_password_strength(cls, value: str) -> str:
        return _validate_password_strength(value)


class PasswordResetTwoFactorIn(BaseModel):
    email: EmailStr
    code: str = Field(min_length=6, max_length=12)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def check_reset_password_strength(cls, value: str) -> str:
        return _validate_password_strength(value)
