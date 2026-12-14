import uuid
from datetime import date, datetime

from sqlalchemy import (
    BigInteger,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class SavedDeposit(Base):
    """User's bookmarked deposit offer with optional personal note."""

    __tablename__ = "saved_deposits"
    __table_args__ = (UniqueConstraint("user_id", "deposit_id", name="uq_saved_deposit_user"),)

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    deposit_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("deposits.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    note: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class StrategyResult(Base):
    """Saved output from the investment strategy wizard."""

    __tablename__ = "strategy_results"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    goal: Mapped[str] = mapped_column(String(30), nullable=False)
    amount_rub: Mapped[int] = mapped_column(BigInteger, nullable=False)
    horizon_months: Mapped[int] = mapped_column(Integer, nullable=False)
    liquidity: Mapped[str] = mapped_column(String(30), nullable=False)
    risk_attitude: Mapped[str] = mapped_column(String(30), nullable=False)
    profile_name: Mapped[str] = mapped_column(String(120), nullable=False)
    allocation_json: Mapped[list[dict]] = mapped_column(JSONB, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class CalculatorSnapshot(Base):
    """Saved compound interest calculation in user cabinet."""

    __tablename__ = "calculator_snapshots"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    initial_amount_rub: Mapped[int] = mapped_column(BigInteger, nullable=False)
    monthly_contribution_rub: Mapped[int] = mapped_column(BigInteger, nullable=False)
    annual_rate_percent: Mapped[float] = mapped_column(Float, nullable=False)
    term_months: Mapped[int] = mapped_column(Integer, nullable=False)
    capitalization_mode: Mapped[str] = mapped_column(String(20), nullable=False)
    final_total_rub: Mapped[int] = mapped_column(BigInteger, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class FinancialGoal(Base):
    """Personal savings or investment goal tracked in user cabinet."""

    __tablename__ = "financial_goals"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(140), nullable=False)
    target_amount_rub: Mapped[int] = mapped_column(BigInteger, nullable=False)
    current_amount_rub: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
