import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { saveCalculationApi } from '../api/auth';
import { CompoundChart } from '../components/CompoundChart';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { SectionBadge } from '../components/SectionBadge';
import { useAuth } from '../context/AuthContext';
import {
  calculateCompoundPreview,
  formatRub,
  type CapitalizationMode,
} from '../utils/format';

export function CalculatorPage() {
  const navigate = useNavigate();
  const { user, accessToken } = useAuth();
  const [initialAmount, setInitialAmount] = useState(200000);
  const [monthlyContribution, setMonthlyContribution] = useState(20000);
  const [annualRate, setAnnualRate] = useState(19.5);
  const [months, setMonths] = useState(24);
  const [mode, setMode] = useState<CapitalizationMode>('monthly');
  const [showSchedule, setShowSchedule] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const result = useMemo(
    () =>
      calculateCompoundPreview(
        initialAmount,
        monthlyContribution,
        annualRate,
        months,
        mode,
      ),
    [initialAmount, monthlyContribution, annualRate, months, mode],
  );

  const handleSaveCalculation = async () => {
    if (!user || !accessToken) {
      navigate('/login');
      return;
    }
    await saveCalculationApi(accessToken, {
      title: `Расчёт на ${months} мес. под ${annualRate.toFixed(1)}%`,
      initial_amount_rub: initialAmount,
      monthly_contribution_rub: monthlyContribution,
      annual_rate_percent: annualRate,
      term_months: months,
      capitalization_mode: mode,
      final_total_rub: result.finalTotal,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const applyPreset = (preset: 'cushion' | 'medium' | 'long') => {
    if (preset === 'cushion') {
      setInitialAmount(100000);
      setMonthlyContribution(15000);
      setAnnualRate(18.0);
      setMonths(12);
      setMode('monthly');
    } else if (preset === 'medium') {
      setInitialAmount(300000);
      setMonthlyContribution(25000);
      setAnnualRate(19.5);
      setMonths(36);
      setMode('monthly');
    } else {
      setInitialAmount(500000);
      setMonthlyContribution(30000);
      setAnnualRate(17.5);
      setMonths(60);
      setMode('monthly');
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-10 px-3 pt-8 pb-10 sm:px-5 sm:pt-12 lg:px-6">
      <div className="animate-enter flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <SectionBadge label="Интерактивный инструмент" />
          <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-950 sm:text-5xl dark:text-white">
            Калькулятор сложного процента
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Оцените, как регулярные пополнения и капитализация процентов ускоряют рост накоплений
            на дистанции.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset('cushion')}
            className="btn-navy-outline rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            Подушка на 1 год
          </button>
          <button
            type="button"
            onClick={() => applyPreset('medium')}
            className="btn-navy-outline rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            Накопление 3 года
          </button>
          <button
            type="button"
            onClick={() => applyPreset('long')}
            className="btn-navy-outline rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            Долгосрок 5 лет
          </button>
        </div>
      </div>

      <div className="animate-enter delay-1 grid gap-8 lg:grid-cols-12">
        <div className="surface-card space-y-6 rounded-3xl p-6 lg:col-span-5">
          <div>
            <div className="flex justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Начальная сумма
              </span>
              <span className="font-display text-base font-bold text-slate-950 tabular-nums dark:text-white">
                {formatRub(initialAmount)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={5000000}
              step={10000}
              value={initialAmount}
              onChange={(e) => setInitialAmount(Number(e.target.value))}
              className="fhub-range mt-3 w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Пополнение в месяц
              </span>
              <span className="font-display text-base font-bold text-slate-950 tabular-nums dark:text-white">
                {formatRub(monthlyContribution)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={300000}
              step={2500}
              value={monthlyContribution}
              onChange={(e) => setMonthlyContribution(Number(e.target.value))}
              className="fhub-range mt-3 w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Ставка (% годовых)
              </span>
              <span className="font-display text-base font-extrabold text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
                {annualRate.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={30}
              step={0.5}
              value={annualRate}
              onChange={(e) => setAnnualRate(Number(e.target.value))}
              className="fhub-range mt-3 w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Срок (месяцев)
              </span>
              <span className="font-display text-base font-bold text-slate-950 tabular-nums dark:text-white">
                {months} мес. ({(months / 12).toFixed(1)} г.)
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={120}
              step={1}
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="fhub-range mt-3 w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Капитализация процентов
            </label>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[
                { id: 'monthly', label: 'Ежемесячно' },
                { id: 'quarterly', label: 'Раз в квартал' },
                { id: 'end', label: 'В конце срока' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id as CapitalizationMode)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                    mode === opt.id
                      ? 'border-[#1D3CCA] bg-[#1D3CCA] text-white shadow-[0_4px_12px_rgba(29,60,202,0.28)] dark:border-[#3B82F6] dark:bg-[#2563EB]'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="surface-card rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Итоговая сумма
              </div>
              <div className="mt-1.5 font-display text-2xl font-extrabold text-slate-950 tabular-nums dark:text-white">
                {formatRub(result.finalTotal)}
              </div>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Вы вложили
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-slate-700 tabular-nums dark:text-slate-200">
                {formatRub(result.totalPrincipal)}
              </div>
            </div>
            <div className="surface-card rounded-2xl border-[#1D3CCA]/30 bg-[#F8FAFF] p-5 dark:border-[#D4EE4F]/35 dark:bg-[#0D1629]">
              <div className="text-xs font-bold text-[#1D3CCA] dark:text-[#D4EE4F]">
                Начислено процентов
              </div>
              <div className="mt-1.5 font-display text-2xl font-extrabold text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
                +{formatRub(result.totalInterest)}
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                Прирост к взносам: +{result.effectiveYieldPercent.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveCalculation}
              className="btn-navy-outline inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              {savedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Расчёт сохранён в кабинет</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5 text-[#1D3CCA] dark:text-[#D4EE4F]" />
                  <span>Сохранить расчёт</span>
                </>
              )}
            </button>
          </div>

          <CompoundChart points={result.points} />

          <div className="surface-card rounded-2xl">
            <button
              type="button"
              onClick={() => setShowSchedule((prev) => !prev)}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200"
            >
              <span>Помесячная детализация ({result.points.length} мес.)</span>
              {showSchedule ? (
                <ChevronUp className="h-4 w-4 text-[#1D3CCA] dark:text-[#D4EE4F]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#1D3CCA] dark:text-[#D4EE4F]" />
              )}
            </button>

            {showSchedule && (
              <div className="max-h-72 overflow-y-auto border-t border-slate-100 dark:border-white/[0.08]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-[#0D1629] dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Месяц</th>
                      <th className="px-4 py-3">Вложено</th>
                      <th className="px-4 py-3">Проценты</th>
                      <th className="px-5 py-3 text-right">Баланс</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-white/[0.06]">
                    {result.points.map((pt) => (
                      <tr key={pt.month} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                        <td className="px-5 py-2.5 text-slate-500 dark:text-slate-400">
                          {pt.month}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                          {formatRub(pt.principal)}
                        </td>
                        <td className="px-4 py-2.5 font-bold text-[#1D3CCA] dark:text-[#D4EE4F]">
                          +{formatRub(pt.interest)}
                        </td>
                        <td className="px-5 py-2.5 text-right font-bold text-slate-950 dark:text-white">
                          {formatRub(pt.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <DisclaimerBanner compact />
    </div>
  );
}
