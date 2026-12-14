from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Deposit(Base):
    """Bank deposit offer with concrete conditions and update timestamp."""

    __tablename__ = "deposits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    bank_name: Mapped[str] = mapped_column(String(120), nullable=False)
    deposit_name: Mapped[str] = mapped_column(String(180), nullable=False)
    rate_percent: Mapped[float] = mapped_column(Float, nullable=False)
    term_min_months: Mapped[int] = mapped_column(Integer, nullable=False)
    term_max_months: Mapped[int] = mapped_column(Integer, nullable=False)
    min_amount_rub: Mapped[int] = mapped_column(Integer, nullable=False)
    capitalization: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    replenishment: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    partial_withdrawal: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    asv_insured: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    highlight_tag: Mapped[str | None] = mapped_column(String(64), nullable=True)
    conditions_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    source_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class GlossaryTerm(Base):
    """Financial glossary term for beginner-friendly explanations."""

    __tablename__ = "glossary_terms"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    term: Mapped[str] = mapped_column(String(140), nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False)
    short_definition: Mapped[str] = mapped_column(Text, nullable=False)
    example: Mapped[str] = mapped_column(Text, default="", nullable=False)
