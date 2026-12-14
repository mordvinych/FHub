from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.finance import Deposit, GlossaryTerm

SEED_DEPOSITS = [
    {
        "bank_name": "Т-Банк",
        "deposit_name": "СмартВклад",
        "rate_percent": 12.3,
        "term_min_months": 2,
        "term_max_months": 24,
        "min_amount_rub": 50000,
        "capitalization": True,
        "replenishment": True,
        "partial_withdrawal": True,
        "asv_insured": True,
        "highlight_tag": "Гибкие опции",
        "conditions_note": "12,3% на 2–3 мес.; пополнение первые 30 дней, ежемесячная капитализация, частичное снятие от 60 дней.",
        "source_url": "https://www.tbank.ru/savings/deposit/",
    },
    {
        "bank_name": "Сбербанк",
        "deposit_name": "Лучший %",
        "rate_percent": 13.5,
        "term_min_months": 1,
        "term_max_months": 36,
        "min_amount_rub": 100000,
        "capitalization": False,
        "replenishment": False,
        "partial_withdrawal": False,
        "asv_insured": True,
        "highlight_tag": "Новые деньги",
        "conditions_note": "До 13,5% на 3–7 мес. для средств, не размещавшихся во вкладах банка последние 2 месяца; выплата в конце срока.",
        "source_url": "https://www.sberbank.ru/ru/person/contributions/deposits/best_percent",
    },
    {
        "bank_name": "Альфа-Банк",
        "deposit_name": "Альфа-Вклад Максимальный",
        "rate_percent": 13.7,
        "term_min_months": 2,
        "term_max_months": 36,
        "min_amount_rub": 10000,
        "capitalization": True,
        "replenishment": False,
        "partial_withdrawal": False,
        "asv_insured": True,
        "highlight_tag": "С капитализацией",
        "conditions_note": "До 13,7% с ежемесячной капитализацией на новые деньги (отсутствие на счетах 60–90 дней).",
        "source_url": "https://alfabank.ru/make-money/deposits/",
    },
    {
        "bank_name": "Яндекс Банк",
        "deposit_name": "Сейв (срочный вклад)",
        "rate_percent": 14.0,
        "term_min_months": 3,
        "term_max_months": 24,
        "min_amount_rub": 10000,
        "capitalization": False,
        "replenishment": True,
        "partial_withdrawal": False,
        "asv_insured": True,
        "highlight_tag": "Онлайн в Яндекс Пэй",
        "conditions_note": "14% на срок 91 день; пополнение доступно первые 7 дней, выплата процентов в конце срока.",
        "source_url": "https://bank.yandex.ru/save",
    },
    {
        "bank_name": "ВТБ",
        "deposit_name": "ВТБ-Вклад",
        "rate_percent": 14.0,
        "term_min_months": 2,
        "term_max_months": 36,
        "min_amount_rub": 10000,
        "capitalization": False,
        "replenishment": False,
        "partial_withdrawal": False,
        "asv_insured": True,
        "highlight_tag": "Новые деньги",
        "conditions_note": "До 14% на 3–6 мес. при открытии онлайн на новые средства; выплата в конце срока.",
        "source_url": "https://www.vtb.ru/personal/vklady-i-scheta/",
    },
    {
        "bank_name": "Озон Банк",
        "deposit_name": "Вклад Срочный",
        "rate_percent": 14.1,
        "term_min_months": 1,
        "term_max_months": 24,
        "min_amount_rub": 10000,
        "capitalization": True,
        "replenishment": False,
        "partial_withdrawal": False,
        "asv_insured": True,
        "highlight_tag": "От 10 000 ₽",
        "conditions_note": "Ставка до 14,1% с учётом ежемесячной капитализации; оформление онлайн через Ozon Банк.",
        "source_url": "https://finance.ozon.ru/",
    },
    {
        "bank_name": "Газпромбанк",
        "deposit_name": "Новые деньги",
        "rate_percent": 13.8,
        "term_min_months": 2,
        "term_max_months": 36,
        "min_amount_rub": 15000,
        "capitalization": False,
        "replenishment": False,
        "partial_withdrawal": False,
        "asv_insured": True,
        "highlight_tag": "Срок 120 дней",
        "conditions_note": "До 13,8% на 120 дней для новых средств при открытии онлайн от 15 000 ₽.",
        "source_url": "https://www.gazprombank.ru/personal/increase/deposits/",
    },
    {
        "bank_name": "Совкомбанк",
        "deposit_name": "Зимняя сказка",
        "rate_percent": 17.5,
        "term_min_months": 3,
        "term_max_months": 36,
        "min_amount_rub": 50000,
        "capitalization": False,
        "replenishment": True,
        "partial_withdrawal": False,
        "asv_insured": True,
        "highlight_tag": "До 17,5% с Халвой",
        "conditions_note": "До 17,5% на 36 мес. с подпиской Халва.Десятка и правилом 10×20; пополнение первые 10 дней.",
        "source_url": "https://sovcombank.ru/deposits",
    },
]

SEED_GLOSSARY = [
    {
        "slug": "key-rate",
        "term": "Ключевая ставка ЦБ",
        "category": "База",
        "short_definition": "Основной ориентир стоимости денег в экономике. Когда ключевая ставка растёт, банки повышают проценты по вкладам и кредитам.",
        "example": "При росте ключевой ставки банки обычно пересматривают ставки по новым вкладам в течение 1–2 недель.",
    },
    {
        "slug": "capitalization",
        "term": "Капитализация процентов",
        "category": "Вклады",
        "short_definition": "Присоединение начисленных процентов к телу вклада, за счёт чего следующие проценты начисляются уже на увеличенную сумму.",
        "example": "При ставке 18% годовых и ежемесячной капитализации эффективная доходность за год выше 18% — около 19.56%.",
    },
    {
        "slug": "asv",
        "term": "Страхование вкладов (АСВ)",
        "category": "Вклады",
        "short_definition": "Государственная система защиты сбережений: вклады и накопительные счета в банках-участниках застрахованы на сумму до 1,4 млн ₽ в одном банке.",
        "example": "Если вы размещаете 2,8 млн ₽, разумно распределить их по 1,4 млн ₽ в два разных банка.",
    },
    {
        "slug": "liquidity",
        "term": "Ликвидность",
        "category": "База",
        "short_definition": "Скорость, с которой актив можно превратить в деньги без потери его стоимости.",
        "example": "Накопительный счёт обладает высокой ликвидностью (деньги доступны сразу), а вклад без снятия — низкой до конца срока.",
    },
    {
        "slug": "ofz",
        "term": "ОФЗ (Облигации федерального займа)",
        "category": "Инвестиции",
        "short_definition": "Государственные долговые бумаги, по которым государство обязуется выплачивать купонный доход и вернуть номинал в срок погашения.",
        "example": "ОФЗ часто используют как консервативную часть портфеля на горизонте от 1–3 лет.",
    },
    {
        "slug": "money-market-fund",
        "term": "Фонд денежного рынка",
        "category": "Инвестиции",
        "short_definition": "Биржевой фонд, который размещает средства в сверхкороткие надёжные инструменты (сделки РЕПО), давая доходность близкую к ключевой ставке с ежедневной ликвидностью.",
        "example": "Подходит для временного паркинга свободных денег на брокерском счёте.",
    },
    {
        "slug": "diversification",
        "term": "Диверсификация",
        "category": "Риски",
        "short_definition": "Распределение капитала между разными активами, банками и инструментами, чтобы падение одного не уничтожило весь результат.",
        "example": "Вместо одной акции или одного вклада капитал делят между резервом, облигациями и рынком акций.",
    },
    {
        "slug": "compound-interest",
        "term": "Сложный процент",
        "category": "База",
        "short_definition": "Эффект ускоренного роста капитала, когда прибыль прошлых периодов остаётся в работе и сама начинает приносить доход.",
        "example": "На горизонте 5–10 лет сложный процент даёт заметно большую долю итогового капитала, чем сами взносы.",
    },
    {
        "slug": "iis",
        "term": "ИИС (Индивидуальный инвестиционный счёт)",
        "category": "Инвестиции",
        "short_definition": "Специальный брокерский счёт с налоговыми льготами от государства при соблюдении минимального срока владения.",
        "example": "Позволяет получать налоговый вычет на взносы или освобождать доход от НДФЛ при долгосрочном инвестировании.",
    },
    {
        "slug": "inflation",
        "term": "Инфляция",
        "category": "Риски",
        "short_definition": "Постепенное снижение покупательной способности денег из-за роста цен на товары и услуги.",
        "example": "Если инфляция 8%, а деньги лежат под 0% на карте, за год их реальная покупательная способность падает.",
    },
]


def seed_initial_data(db: Session) -> None:
    """Populate demo deposits and glossary terms if tables are empty."""
    now = datetime.now(timezone.utc)

    existing_deposit = db.scalar(select(Deposit.id).limit(1))
    if existing_deposit is None:
        for item in SEED_DEPOSITS:
            db.add(Deposit(**item, is_active=True, updated_at=now))

    existing_term = db.scalar(select(GlossaryTerm.id).limit(1))
    if existing_term is None:
        for item in SEED_GLOSSARY:
            db.add(GlossaryTerm(**item))

    db.commit()
