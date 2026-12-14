from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.finance import Deposit, GlossaryTerm
from app.schemas.finance import DepositOut, GlossaryTermOut, InstrumentClassOut

router = APIRouter(tags=["finance"])

INSTRUMENT_CLASSES: list[InstrumentClassOut] = [
    InstrumentClassOut(
        id="deposits",
        name="Банковские вклады",
        expected_yield="12,3–17,5% годовых",
        risk_level="Минимальный",
        liquidity="Низкая / средняя",
        entry_threshold="От 10 000 ₽",
        tax_note="НДФЛ на доход сверх необлагаемого лимита",
        protection="АСВ до 1,4 млн ₽ в банке",
        best_for="Фиксация высокой ставки и сохранение капитала на 3–24 мес.",
    ),
    InstrumentClassOut(
        id="savings-accounts",
        name="Накопительные счета",
        expected_yield="14–18% годовых",
        risk_level="Минимальный",
        liquidity="Мгновенная (24/7)",
        entry_threshold="От 1 ₽",
        tax_note="НДФЛ на доход сверх необлагаемого лимита",
        protection="АСВ до 1,4 млн ₽ в банке",
        best_for="Финансовая подушка и деньги, которые могут понадобиться в любой день",
    ),
    InstrumentClassOut(
        id="money-market",
        name="Фонды денежного рынка",
        expected_yield="Около ключевой ставки",
        risk_level="Низкий",
        liquidity="Высокая (торги в биржевые дни)",
        entry_threshold="От 100 ₽",
        tax_note="НДФЛ 13–15% при продаже пая (льгота от 3 лет / ИИС)",
        protection="Рыночный риск минимален, не страхуется АСВ",
        best_for="Гибкое размещение свободного кэша на брокерском счёте",
    ),
    InstrumentClassOut(
        id="ofz",
        name="ОФЗ (Гособлигации)",
        expected_yield="15–18% к погашению",
        risk_level="Низкий / умеренный",
        liquidity="Высокая (биржевой стакан)",
        entry_threshold="От ~1 000 ₽",
        tax_note="НДФЛ 13–15% с купонов и прибыли",
        protection="Гарантия государства, возможны колебания цены до погашения",
        best_for="Фиксация доходности на 1–5+ лет и предсказуемые купоны",
    ),
    InstrumentClassOut(
        id="stocks",
        name="Акции крупных компаний",
        expected_yield="Потенциально выше инфляции на 5+ лет",
        risk_level="Высокий",
        liquidity="Высокая (возможны просадки)",
        entry_threshold="От ~500 ₽",
        tax_note="НДФЛ 13–15% на дивиденды и рост (льготы при долгосроке)",
        protection="Без гарантий доходности; защита через диверсификацию",
        best_for="Долгосрочный рост капитала на горизонте от 3–5 лет",
    ),
    InstrumentClassOut(
        id="metals",
        name="Драгметаллы (ОМС / биржевое золото)",
        expected_yield="Защита от девальвации",
        risk_level="Средний / высокий",
        liquidity="Средняя / высокая",
        entry_threshold="От ~1 000 ₽",
        tax_note="НДФЛ при владении менее 3 лет",
        protection="Привязка к цене металла и валютному курсу, без АСВ",
        best_for="Страховая доля 5–10% портфеля против валютных и инфляционных шоков",
    ),
]


@router.get("/deposits", response_model=list[DepositOut])
def list_deposits(
    replenishment: bool | None = Query(default=None),
    partial_withdrawal: bool | None = Query(default=None),
    capitalization: bool | None = Query(default=None),
    max_min_amount: int | None = Query(default=None, ge=0),
    term_months: int | None = Query(default=None, ge=1),
    sort_by: str = Query(default="rate_desc", pattern="^(rate_desc|min_amount_asc|term_asc)$"),
    db: Session = Depends(get_db),
) -> list[Deposit]:
    """Return active deposit offers with optional filtering and sorting."""
    stmt = select(Deposit).where(Deposit.is_active.is_(True))

    if replenishment is True:
        stmt = stmt.where(Deposit.replenishment.is_(True))
    if partial_withdrawal is True:
        stmt = stmt.where(Deposit.partial_withdrawal.is_(True))
    if capitalization is True:
        stmt = stmt.where(Deposit.capitalization.is_(True))
    if max_min_amount is not None:
        stmt = stmt.where(Deposit.min_amount_rub <= max_min_amount)
    if term_months is not None:
        stmt = stmt.where(
            Deposit.term_min_months <= term_months,
            Deposit.term_max_months >= term_months,
        )

    if sort_by == "min_amount_asc":
        stmt = stmt.order_by(Deposit.min_amount_rub.asc(), Deposit.rate_percent.desc())
    elif sort_by == "term_asc":
        stmt = stmt.order_by(Deposit.term_min_months.asc(), Deposit.rate_percent.desc())
    else:
        stmt = stmt.order_by(Deposit.rate_percent.desc(), Deposit.min_amount_rub.asc())

    return list(db.scalars(stmt).all())


@router.get("/glossary", response_model=list[GlossaryTermOut])
def list_glossary(
    q: str | None = Query(default=None),
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[GlossaryTerm]:
    """Return financial glossary terms with optional search and category filter."""
    stmt = select(GlossaryTerm).order_by(GlossaryTerm.term.asc())

    if category and category != "Все":
        stmt = stmt.where(GlossaryTerm.category == category)

    terms = list(db.scalars(stmt).all())
    if q:
        needle = q.strip().lower()
        terms = [
            item
            for item in terms
            if needle in item.term.lower() or needle in item.short_definition.lower()
        ]
    return terms


@router.get("/instruments", response_model=list[InstrumentClassOut])
def list_instruments() -> list[InstrumentClassOut]:
    """Return comparison matrix for major asset classes."""
    return INSTRUMENT_CLASSES
