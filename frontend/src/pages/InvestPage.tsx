import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  LayoutGrid,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  X,
} from 'lucide-react';
import {
  getCabinetOverviewApi,
  removeSavedDepositApi,
  saveDepositApi,
} from '../api/auth';
import { getDeposits, getInstruments } from '../api/client';
import { DepositCard } from '../components/DepositCard';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { Reveal } from '../components/Reveal';
import { SectionBadge } from '../components/SectionBadge';
import {
  StrategyWizard,
  type WizardFilterSuggestion,
} from '../components/StrategyWizard';
import { useAuth } from '../context/AuthContext';
import type { Deposit, InstrumentClass } from '../types/finance';
import { formatDateRu, formatRub } from '../utils/format';

export function InvestPage() {
  const catalogRef = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();
  const { user, accessToken } = useAuth();

  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [instruments, setInstruments] = useState<InstrumentClass[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);

  const [termMonths, setTermMonths] = useState<number | undefined>(undefined);
  const [maxMinAmount, setMaxMinAmount] = useState<number | undefined>(undefined);
  const [onlyCapitalization, setOnlyCapitalization] = useState(false);
  const [onlyReplenishment, setOnlyReplenishment] = useState(false);
  const [onlyWithdrawal, setOnlyWithdrawal] = useState(false);
  const [sortBy, setSortBy] = useState<'rate_desc' | 'min_amount_asc' | 'term_asc'>('rate_desc');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedDeposit, setSelectedDeposit] = useState<Deposit | null>(null);

  useEffect(() => {
    let active = true;
    getDeposits({
      term_months: termMonths,
      max_min_amount: maxMinAmount,
      capitalization: onlyCapitalization || undefined,
      replenishment: onlyReplenishment || undefined,
      partial_withdrawal: onlyWithdrawal || undefined,
      sort_by: sortBy,
    }).then((res) => {
      if (!active) return;
      setDeposits(res.data);
    });
    return () => {
      active = false;
    };
  }, [
    termMonths,
    maxMinAmount,
    onlyCapitalization,
    onlyReplenishment,
    onlyWithdrawal,
    sortBy,
  ]);

  useEffect(() => {
    let active = true;
    getInstruments().then((res) => {
      if (active) setInstruments(res.data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!accessToken) {
      setSavedIds([]);
      return;
    }
    getCabinetOverviewApi(accessToken)
      .then((res) => {
        if (active) {
          setSavedIds(res.saved_deposits.map((item) => item.deposit_id));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [accessToken]);

  const handleToggleSave = async (deposit: Deposit) => {
    if (!user || !accessToken) {
      navigate('/login');
      return;
    }
    const alreadySaved = savedIds.includes(deposit.id);
    if (alreadySaved) {
      await removeSavedDepositApi(accessToken, deposit.id);
      setSavedIds((prev) => prev.filter((id) => id !== deposit.id));
    } else {
      await saveDepositApi(accessToken, deposit.id);
      setSavedIds((prev) => [...prev, deposit.id]);
    }
  };

  const handleWizardFilter = (suggestion: WizardFilterSuggestion) => {
    setMaxMinAmount(suggestion.maxMinAmount);
    setTermMonths(suggestion.termMonths);
    setOnlyWithdrawal(suggestion.needsFlexibility);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetFilters = () => {
    setTermMonths(undefined);
    setMaxMinAmount(undefined);
    setOnlyCapitalization(false);
    setOnlyReplenishment(false);
    setOnlyWithdrawal(false);
    setSortBy('rate_desc');
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-14 px-3 pt-8 pb-10 sm:px-5 sm:pt-12 lg:px-6">
      <div className="animate-enter">
        <SectionBadge label="Подбор и сравнение" />
        <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-950 sm:text-5xl dark:text-white">
          Куда вложиться
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
          Протестируйте персональный подбор структуры портфеля, изучите конкретные предложения по
          банковским вкладам с датой обновления и сравните основные классы активов.
        </p>
      </div>

      <div className="animate-enter delay-1">
        <StrategyWizard onApplyFilter={handleWizardFilter} />
      </div>

      <Reveal>
        <section ref={catalogRef} className="scroll-mt-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <SectionBadge label="Актуальные вклады" />
              <h2 className="mt-3 font-display text-2xl font-bold text-slate-950 sm:text-3xl dark:text-white">
                Конкретные предложения банков
              </h2>
            </div>

            <div className="inline-flex self-start rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-[#0B1325]">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'cards'
                    ? 'bg-[#1D3CCA] text-white shadow-xs dark:bg-[#2563EB]'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Карточки</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'table'
                    ? 'bg-[#1D3CCA] text-white shadow-xs dark:bg-[#2563EB]'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Таблица</span>
              </button>
            </div>
          </div>

          <div className="surface-card mt-6 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-white/[0.08]">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#1D3CCA] dark:text-[#D4EE4F]" />
                <span>Фильтры каталога</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-slate-500 underline-offset-4 hover:text-[#1D3CCA] hover:underline dark:text-slate-400 dark:hover:text-white"
              >
                Сбросить фильтры
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Срок (мес.)
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    { label: 'Любой', value: undefined },
                    { label: '3 мес', value: 3 },
                    { label: '6 мес', value: 6 },
                    { label: '12 мес', value: 12 },
                    { label: '24 мес', value: 24 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setTermMonths(opt.value)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                        termMonths === opt.value
                          ? 'border-[#1D3CCA] bg-[#1D3CCA] text-white shadow-[0_4px_12px_rgba(29,60,202,0.28)] dark:border-[#3B82F6] dark:bg-[#2563EB]'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Порог входа (не более)
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    { label: 'Любой', value: undefined },
                    { label: 'до 10 000 ₽', value: 10000 },
                    { label: 'до 50 000 ₽', value: 50000 },
                    { label: 'до 100 000 ₽', value: 100000 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setMaxMinAmount(opt.value)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                        maxMinAmount === opt.value
                          ? 'border-[#1D3CCA] bg-[#1D3CCA] text-white shadow-[0_4px_12px_rgba(29,60,202,0.28)] dark:border-[#3B82F6] dark:bg-[#2563EB]'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Сортировка
                </label>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'rate_desc' | 'min_amount_asc' | 'term_asc')
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-[#1D3CCA] dark:border-white/15 dark:bg-[#09101E] dark:text-white dark:focus:border-[#3B82F6]"
                >
                  <option value="rate_desc">Сначала максимальная ставка</option>
                  <option value="min_amount_asc">Сначала минимальная сумма</option>
                  <option value="term_asc">Сначала короткий срок</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-100 pt-4 dark:border-white/[0.08]">
              {[
                {
                  label: 'С капитализацией',
                  checked: onlyCapitalization,
                  toggle: () => setOnlyCapitalization((v) => !v),
                },
                {
                  label: 'С пополнением',
                  checked: onlyReplenishment,
                  toggle: () => setOnlyReplenishment((v) => !v),
                },
                {
                  label: 'С частичным снятием',
                  checked: onlyWithdrawal,
                  toggle: () => setOnlyWithdrawal((v) => !v),
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    item.checked
                      ? 'border-[#9EC21A] bg-[#D4EE4F]/35 text-slate-950 dark:border-[#D4EE4F]/60 dark:bg-[#D4EE4F]/15 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      item.checked
                        ? 'border-[#1D3CCA] bg-[#1D3CCA] text-white dark:border-[#D4EE4F] dark:bg-[#D4EE4F] dark:text-[#09101E]'
                        : 'border-slate-300 dark:border-white/25'
                    }`}
                  >
                    {item.checked && <Check className="h-3 w-3" />}
                  </span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {deposits.length === 0 ? (
            <div className="surface-card mt-6 rounded-2xl p-10 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                По выбранным условиям вкладов не найдено. Попробуйте ослабить фильтры.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="btn-blue mt-4 rounded-xl px-5 py-2 text-xs font-semibold"
              >
                Показать все предложения
              </button>
            </div>
          ) : viewMode === 'cards' ? (
            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {deposits.map((deposit) => (
                <DepositCard
                  key={deposit.id}
                  deposit={deposit}
                  onSelect={setSelectedDeposit}
                  isSaved={savedIds.includes(deposit.id)}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          ) : (
            <div className="surface-card mt-6 overflow-x-auto rounded-2xl">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0D1629] dark:text-slate-400">
                    <th className="px-5 py-4">Банк и вклад</th>
                    <th className="px-4 py-4">Ставка</th>
                    <th className="px-4 py-4">Срок</th>
                    <th className="px-4 py-4">От суммы</th>
                    <th className="px-4 py-4">Опции</th>
                    <th className="px-4 py-4">Актуальность</th>
                    <th className="px-5 py-4 text-right">Детали</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {deposits.map((d) => (
                    <tr key={d.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                      <td className="px-5 py-4">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {d.bank_name}
                        </div>
                        <div className="mt-0.5 font-bold text-slate-950 dark:text-white">
                          {d.deposit_name}
                        </div>
                      </td>
                      <td className="px-4 py-4 font-display text-base font-extrabold text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
                        {d.rate_percent.toFixed(1)}%
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-700 tabular-nums dark:text-slate-300">
                        {d.term_min_months}–{d.term_max_months} мес.
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-700 tabular-nums dark:text-slate-300">
                        {formatRub(d.min_amount_rub)}
                      </td>
                      <td className="px-4 py-4 text-slate-600 dark:text-slate-400">
                        {[
                          d.capitalization && 'Капитал.',
                          d.replenishment && 'Пополн.',
                          d.partial_withdrawal && 'Снятие',
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Базовый'}
                      </td>
                      <td className="px-4 py-4 text-slate-400 tabular-nums dark:text-slate-500">
                        {formatDateRu(d.updated_at)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedDeposit(d)}
                          className="inline-flex items-center gap-1 font-semibold text-[#1D3CCA] hover:text-[#2563EB] dark:text-[#60A5FA] dark:hover:text-white"
                        >
                          <span>Открыть</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </Reveal>

      <Reveal>
        <section>
          <div>
            <SectionBadge label="Матрица инструментов" />
            <h2 className="mt-3 font-display text-2xl font-bold text-slate-950 sm:text-3xl dark:text-white">
              Сравнение способов вложения
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Быстрый ориентир по доходности, рискам, налогам и скорости доступа к деньгам.
            </p>
          </div>

          <div className="surface-card mt-6 overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0D1629] dark:text-slate-400">
                  <th className="px-5 py-4">Инструмент</th>
                  <th className="px-4 py-4">Доходность (ориентир)</th>
                  <th className="px-4 py-4">Риск</th>
                  <th className="px-4 py-4">Ликвидность</th>
                  <th className="px-4 py-4">Порог входа</th>
                  <th className="px-5 py-4">Для чего подходит</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {instruments.map((inst) => (
                  <tr key={inst.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-950 dark:text-white">{inst.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {inst.protection}
                      </div>
                    </td>
                    <td className="px-4 py-4 font-bold text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
                      {inst.expected_yield}
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-700 dark:text-slate-300">
                      {inst.risk_level}
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-700 dark:text-slate-300">
                      {inst.liquidity}
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-700 tabular-nums dark:text-slate-300">
                      {inst.entry_threshold}
                    </td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-400">{inst.best_for}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </Reveal>

      <DisclaimerBanner />

      {selectedDeposit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs dark:bg-black/75"
          onClick={() => setSelectedDeposit(null)}
        >
          <div
            className="surface-card w-full max-w-lg rounded-3xl p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#1D3CCA] dark:text-[#D4EE4F]">
                  {selectedDeposit.bank_name}
                </span>
                <h3 className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white">
                  {selectedDeposit.deposit_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDeposit(null)}
                className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:text-slate-950 dark:border-white/10 dark:text-slate-400 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#09101E]">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Ставка до</div>
                <div className="mt-0.5 font-display text-2xl font-extrabold text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
                  {selectedDeposit.rate_percent.toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Срок</div>
                <div className="mt-1 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                  {selectedDeposit.term_min_months}–{selectedDeposit.term_max_months} мес.
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Мин. сумма</div>
                <div className="mt-1 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatRub(selectedDeposit.min_amount_rub)}
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2 font-medium">
                <ShieldCheck className="h-4 w-4 text-[#1D3CCA] dark:text-[#60A5FA]" />
                <span>
                  {selectedDeposit.asv_insured
                    ? 'Вклад застрахован государством (АСВ до 1,4 млн ₽)'
                    : 'Без страховки АСВ'}
                </span>
              </div>
              <p className="leading-relaxed text-slate-600 dark:text-slate-400">
                {selectedDeposit.conditions_note}
              </p>
              <p className="text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                Последнее обновление записи: {formatDateRu(selectedDeposit.updated_at)}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedDeposit(null)}
                className="btn-navy-outline rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                Закрыть
              </button>
              {selectedDeposit.source_url && (
                <a
                  href={selectedDeposit.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold"
                >
                  <span>Перейти на сайт банка</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
