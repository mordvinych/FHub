from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DepositOut(BaseModel):
    """Public schema for a bank deposit offer."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    bank_name: str
    deposit_name: str
    rate_percent: float
    term_min_months: int
    term_max_months: int
    min_amount_rub: int
    capitalization: bool
    replenishment: bool
    partial_withdrawal: bool
    asv_insured: bool
    highlight_tag: str | None = None
    conditions_note: str
    source_url: str
    is_active: bool
    updated_at: datetime


class GlossaryTermOut(BaseModel):
    """Public schema for a glossary term."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    term: str
    category: str
    short_definition: str
    example: str


class InstrumentClassOut(BaseModel):
    """Comparison matrix entry for an asset class."""

    id: str
    name: str
    expected_yield: str
    risk_level: str
    liquidity: str
    entry_threshold: str
    tax_note: str
    protection: str
    best_for: str
