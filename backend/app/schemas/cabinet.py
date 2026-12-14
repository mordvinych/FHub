import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.auth import UserOut, UserProfileOut
from app.schemas.finance import DepositOut


class ProfileUpdateIn(BaseModel):
    full_name: str | None = Field(default=None, max_length=120)
    preferred_theme: str | None = Field(default=None, pattern="^(light|dark)$")
    risk_profile: str | None = Field(default=None, max_length=30)
    monthly_income_rub: int | None = Field(default=None, ge=0, le=1_000_000_000)
    monthly_expenses_rub: int | None = Field(default=None, ge=0, le=1_000_000_000)


class SaveDepositIn(BaseModel):
    note: str | None = Field(default=None, max_length=255)


class SavedDepositOut(BaseModel):
    id: uuid.UUID
    deposit_id: int
    note: str | None = None
    created_at: datetime
    deposit: DepositOut


class StrategyCreateIn(BaseModel):
    goal: str = Field(max_length=30)
    amount_rub: int = Field(ge=0, le=100_000_000_000)
    horizon_months: int = Field(ge=1, le=600)
    liquidity: str = Field(max_length=30)
    risk_attitude: str = Field(max_length=30)
    profile_name: str = Field(max_length=120)
    allocation_json: list[dict] = Field(max_length=12)


class StrategyResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    goal: str
    amount_rub: int
    horizon_months: int
    liquidity: str
    risk_attitude: str
    profile_name: str
    allocation_json: list[dict]
    created_at: datetime


class CalculatorSnapshotCreateIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    initial_amount_rub: int = Field(ge=0, le=100_000_000_000)
    monthly_contribution_rub: int = Field(ge=0, le=100_000_000_000)
    annual_rate_percent: float = Field(ge=0, le=200)
    term_months: int = Field(ge=1, le=600)
    capitalization_mode: str = Field(pattern="^(monthly|quarterly|end)$")
    final_total_rub: int = Field(ge=0, le=100_000_000_000)


class CalculatorSnapshotOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    initial_amount_rub: int
    monthly_contribution_rub: int
    annual_rate_percent: float
    term_months: int
    capitalization_mode: str
    final_total_rub: int
    created_at: datetime


class FinancialGoalCreateIn(BaseModel):
    title: str = Field(min_length=1, max_length=140)
    target_amount_rub: int = Field(gt=0, le=100_000_000_000)
    current_amount_rub: int = Field(default=0, ge=0, le=100_000_000_000)
    target_date: date | None = None


class FinancialGoalUpdateIn(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=140)
    target_amount_rub: int | None = Field(default=None, gt=0, le=100_000_000_000)
    current_amount_rub: int | None = Field(default=None, ge=0, le=100_000_000_000)
    target_date: date | None = None


class FinancialGoalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    target_amount_rub: int
    current_amount_rub: int
    target_date: date | None = None
    created_at: datetime
    updated_at: datetime


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_agent: str | None = None
    ip_address: str | None = None
    expires_at: datetime
    created_at: datetime


class CabinetOverviewOut(BaseModel):
    user: UserOut
    profile: UserProfileOut
    two_factor_enabled: bool
    saved_deposits: list[SavedDepositOut]
    strategy_results: list[StrategyResultOut]
    calculator_snapshots: list[CalculatorSnapshotOut]
    financial_goals: list[FinancialGoalOut]
    sessions: list[SessionOut]
