import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Check, CheckCircle2, RotateCcw, ArrowRight } from 'lucide-react';
import { saveStrategyApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { SectionBadge } from './SectionBadge';
import { formatRub } from '../utils/format';

export interface WizardFilterSuggestion {
  maxMinAmount: number;
  termMonths: number;
  needsFlexibility: boolean;
}

interface StrategyWizardProps {
  onApplyFilter?: (filter: WizardFilterSuggestion) => void;
}

type GoalOption = 'preserve' | 'target' | 'income';
type HorizonOption = 'short' | 'medium' | 'long';
type LiquidityOption = 'anytime' | 'partial' | 'locked';
type RiskOption = 'conservative' | 'balanced' | 'dynamic';

interface AllocationSlice {
  label: string;
  percent: number;
  color: string;
  hint: string;
}

interface StrategyResult {
  profileName: string;
  summary: string;
  slices: AllocationSlice[];
  rationale: string[];
}

function buildStrategy(
  goal: GoalOption,
  horizon: HorizonOption,
  liquidity: LiquidityOption,
  risk: RiskOption,
): StrategyResult {
  if (liquidity === 'anytime' || (horizon === 'short' && risk === 'conservative')) {
    return {
      profileName: 'Консервативный (Фокус на надёжность и ликвидность)',
      summary: 'Приоритет — защита капитала от инфляции и быстрый доступ к средствам без риска просадок.',
      slices: [
        { label: 'Накопительные счета', percent: 45, color: '#2563EB', hint: 'Доступ 24/7' },
        { label: 'Банковские вклады (3–6 мес.)', percent: 40, color: '#B8DB25', hint: 'Фиксация ставки' },
        { label: 'Фонды денежного рынка', percent: 15, color: '#64748B', hint: 'Гибкий кэш' },
      ],
      rationale: [
        'Основная часть защищена АСВ (до 1,4 млн ₽ в одном банке).',
        'При коротком горизонте волатильные акции не используются.',
        'Накопительный счёт закрывает потребность в быстром снятии.',
      ],
    };
  }

  if (risk === 'dynamic' && horizon === 'long') {
    return {
      profileName: 'Динамический (Рост капитала на длинном горизонте)',
      summary: 'Ориентация на обгон инфляции за счёт акций и облигаций при сохранении защитной подушки.',
      slices: [
        { label: 'Акции крупных компаний', percent: 45, color: '#2563EB', hint: 'Потенциал роста' },
        { label: 'ОФЗ и облигации', percent: 30, color: '#B8DB25', hint: 'Стабильные купоны' },
        { label: 'Вклады и фонды ликвидности', percent: 25, color: '#64748B', hint: 'Защитный буфер' },
      ],
      rationale: [
        'Горизонт от 3 лет позволяет пережидать рыночные колебания.',
        '25% в защитных инструментах снижают общий риск портфеля.',
        'Рекомендуется диверсификация и поэтапное пополнение.',
      ],
    };
  }

  const goalText =
    goal === 'income'
      ? 'регулярный процентный/купонный поток'
      : goal === 'target'
        ? 'плановое накопление к выбранному сроку'
        : 'сохранение покупательной способности';

  return {
    profileName: 'Сбалансированный (Оптимум доходности и спокойствия)',
    summary: `Комбинация фиксированных ставок по вкладам и надёжных облигаций под ${goalText}.`,
    slices: [
      { label: 'Банковские вклады', percent: 50, color: '#2563EB', hint: 'Высокая ставка + АСВ' },
      { label: 'ОФЗ (Гособлигации)', percent: 25, color: '#B8DB25', hint: 'Фиксация на 1–3 года' },
      { label: 'Фонды денежного рынка', percent: 15, color: '#64748B', hint: 'Быстрая ликвидность' },
      { label: 'Акции (широкий рынок)', percent: 10, color: '#94A3B8', hint: 'Потенциал роста' },
    ],
    rationale: [
      'Ядро портфеля (50%) зафиксировано во вкладах с понятной доходностью.',
      'ОФЗ и фонды ликвидности добавляют гибкость и купонный доход.',
      'Небольшая доля акций работает на долгосрочный прирост без перегруза риском.',
    ],
  };
}

export function StrategyWizard({ onApplyFilter }: StrategyWizardProps) {
  const navigate = useNavigate();
  const { user, accessToken } = useAuth();
  const [goal, setGoal] = useState<GoalOption>('preserve');
  const [amount, setAmount] = useState<number>(300000);
  const [horizon, setHorizon] = useState<HorizonOption>('medium');
  const [liquidity, setLiquidity] = useState<LiquidityOption>('partial');
  const [risk, setRisk] = useState<RiskOption>('balanced');
  const [savedNotice, setSavedNotice] = useState(false);

  const result = useMemo(
    () => buildStrategy(goal, horizon, liquidity, risk),
    [goal, horizon, liquidity, risk],
  );

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const handleApplyToCatalog = () => {
    if (!onApplyFilter) return;
    const termMonths = horizon === 'short' ? 3 : horizon === 'medium' ? 12 : 24;
    onApplyFilter({
      maxMinAmount: amount,
      termMonths,
      needsFlexibility: liquidity === 'anytime',
    });
  };

  const handleSaveStrategy = async () => {
    if (!user || !accessToken) {
      navigate('/login');
      return;
    }
    const horizonMonths = horizon === 'short' ? 6 : horizon === 'medium' ? 24 : 48;
    await saveStrategyApi(accessToken, {
      goal,
      amount_rub: amount,
      horizon_months: horizonMonths,
      liquidity,
      risk_attitude: risk,
      profile_name: result.profileName,
      allocation_json: result.slices,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const resetDefaults = () => {
    setGoal('preserve');
    setAmount(300000);
    setHorizon('medium');
    setLiquidity('partial');
    setRisk('balanced');
  };

  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center dark:border-white/[0.08]">
        <div>
          <SectionBadge label="Подбор стратегии" />
          <h2 className="mt-3 font-display text-2xl font-bold text-slate-950 dark:text-white">
            Персональный подбор структуры
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Укажите параметры — интерфейс сразу покажет ориентир распределения капитала.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          className="btn-navy-outline inline-flex items-center gap-1.5 self-start rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Сбросить</span>
        </button>
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Главная цель
            </label>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
              {[
                { id: 'preserve', title: 'Сохранить', desc: 'От инфляции' },
                { id: 'target', title: 'Накопить', desc: 'На крупную цель' },
                { id: 'income', title: 'Доход', desc: 'Проценты и купоны' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGoal(opt.id as GoalOption)}
                  className={`rounded-xl border p-3.5 text-left transition-all ${
                    goal === opt.id
                      ? 'border-[#1D3CCA] bg-[#1D3CCA]/6 text-slate-950 shadow-[0_6px_18px_-6px_rgba(29,60,202,0.28)] dark:border-[#3B82F6] dark:bg-[#2563EB]/20 dark:text-white'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-[#0B1325]/70 dark:text-slate-300 dark:hover:border-white/25 dark:hover:text-white'
                  }`}
                >
                  <div className="text-sm font-bold">{opt.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Сумма вложений
              </label>
              <span className="font-display text-lg font-extrabold text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
                {formatRub(amount)}
              </span>
            </div>
            <input
              type="range"
              min={10000}
              max={3000000}
              step={10000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="fhub-range mt-3 w-full"
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[50000, 300000, 1000000, 2000000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold tabular-nums transition-all ${
                    amount === preset
                      ? 'border-[#1D3CCA] bg-[#1D3CCA] text-white shadow-[0_4px_12px_rgba(29,60,202,0.3)] dark:border-[#D4EE4F] dark:bg-[#D4EE4F] dark:text-[#09101E]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {formatRub(preset)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                3. Срок вложений
              </label>
              <div className="mt-2.5 flex flex-col gap-2">
                {[
                  { id: 'short', label: 'До 1 года' },
                  { id: 'medium', label: '1 – 3 года' },
                  { id: 'long', label: 'От 3 лет и дольше' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHorizon(opt.id as HorizonOption)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-all ${
                      horizon === opt.id
                        ? 'border-[#1D3CCA] bg-[#1D3CCA]/6 text-[#1D3CCA] shadow-[0_4px_14px_-4px_rgba(29,60,202,0.22)] dark:border-[#3B82F6] dark:bg-[#2563EB]/20 dark:text-white'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-[#0B1325]/70 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                4. Доступ к деньгам
              </label>
              <div className="mt-2.5 flex flex-col gap-2">
                {[
                  { id: 'anytime', label: 'Нужен в любой момент' },
                  { id: 'partial', label: 'Частичный доступ' },
                  { id: 'locked', label: 'Готов зафиксировать' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLiquidity(opt.id as LiquidityOption)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-all ${
                      liquidity === opt.id
                        ? 'border-[#1D3CCA] bg-[#1D3CCA]/6 text-[#1D3CCA] shadow-[0_4px_14px_-4px_rgba(29,60,202,0.22)] dark:border-[#3B82F6] dark:bg-[#2563EB]/20 dark:text-white'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-[#0B1325]/70 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              5. Отношение к риску и колебаниям
            </label>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
              {[
                { id: 'conservative', title: 'Минимальный', desc: 'Без просадок' },
                { id: 'balanced', title: 'Умеренный', desc: 'Баланс роста и защиты' },
                { id: 'dynamic', title: 'Высокий', desc: 'Максимум на долгосрок' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRisk(opt.id as RiskOption)}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    risk === opt.id
                      ? 'border-[#1D3CCA] bg-[#1D3CCA]/6 text-slate-950 shadow-[0_6px_18px_-6px_rgba(29,60,202,0.28)] dark:border-[#3B82F6] dark:bg-[#2563EB]/20 dark:text-white'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-[#0B1325]/70 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <div className="text-sm font-bold">{opt.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/90 p-6 lg:col-span-5 dark:border-white/10 dark:bg-[#09101E]">
          <div>
            <SectionBadge label="Рекомендуемый профиль" />
            <h3 className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
              {result.profileName}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {result.summary}
            </p>

            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="transparent"
                    className="stroke-slate-200 dark:stroke-white/10"
                    strokeWidth="16"
                  />
                  {result.slices.map((slice) => {
                    const strokeLength = (slice.percent / 100) * circumference;
                    const dashArray = `${strokeLength} ${circumference}`;
                    const dashOffset = -cumulativeOffset;
                    cumulativeOffset += strokeLength;

                    return (
                      <circle
                        key={slice.label}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="16"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    Сумма
                  </span>
                  <span className="font-display text-xs font-bold text-slate-950 tabular-nums dark:text-white">
                    {formatRub(amount)}
                  </span>
                </div>
              </div>

              <div className="w-full space-y-2.5">
                {result.slices.map((slice) => (
                  <div
                    key={slice.label}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {slice.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {slice.hint}
                        </div>
                      </div>
                    </div>
                    <span className="font-display font-bold text-slate-950 tabular-nums dark:text-white">
                      {slice.percent}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-slate-200 pt-5 dark:border-white/[0.08]">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Почему такое распределение:
              </div>
              {result.rationale.map((line) => (
                <div key={line} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D3CCA] dark:text-[#D4EE4F]" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            {onApplyFilter && (
              <button
                type="button"
                onClick={handleApplyToCatalog}
                className="btn-blue inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
              >
                <span>Подобрать вклады под эти параметры</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveStrategy}
              className="btn-navy-outline inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              {savedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Сохранено в кабинет</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5 text-[#1D3CCA] dark:text-[#D4EE4F]" />
                  <span>Сохранить в кабинет</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
