import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Crown, Flame, ShieldCheck, Sparkles } from 'lucide-react';
import { SectionBadge } from '../components/SectionBadge';
import { useAuth } from '../context/AuthContext';

interface Plan {
  id: 'basic' | 'pro' | 'premium';
  name: string;
  tagline: string;
  oldPriceRub: string;
  priceRub: string;
  discountBadge: string;
  featured?: boolean;
  badge?: string;
  features: string[];
  buttonLabel: string;
}

const PLANS: Plan[] = [
  {
    id: 'basic',
    name: 'Basic',
    tagline: 'Для старта и базового контроля сбережений',
    oldPriceRub: '790 ₽',
    priceRub: '499 ₽',
    discountBadge: '-37%',
    features: [
      'Доступ к каталогу вкладов и фильтрам',
      'Калькулятор сложного процента',
      'До 3 финансовых целей в кабинете',
      'Полный доступ к базе знаний',
    ],
    buttonLabel: 'Выбрать Basic',
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Оптимальный набор инструментов для роста капитала',
    oldPriceRub: '2 490 ₽',
    priceRub: '1 499 ₽',
    discountBadge: '-40%',
    featured: true,
    badge: 'Рекомендуемый',
    features: [
      'Всё из тарифа Basic',
      'Безлимитное сохранение вкладов и расчётов',
      'Персональный мастер подбора стратегий',
      'Доступ ко всем будущим модулям обучения',
      'Уведомления о смене ставок банков',
    ],
    buttonLabel: 'Выбрать Pro',
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Максимум аналитики и приоритетные возможности',
    oldPriceRub: '4 990 ₽',
    priceRub: '3 499 ₽',
    discountBadge: '-30%',
    features: [
      'Всё из тарифа Pro',
      'Расширенное сравнение сценариев портфеля',
      'Экспорт расчётов и личной аналитики',
      'Приоритетная поддержка команды',
      'Закрытые практические разборы кейсов',
    ],
    buttonLabel: 'Выбрать Premium',
  },
];

export function PricingPage() {
  const { user } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  return (
    <div className="mx-auto max-w-[1380px] space-y-10 px-3 pt-8 pb-16 sm:px-5 sm:pt-12 lg:px-6">
      <div className="animate-enter mx-auto max-w-2xl text-center">
        <SectionBadge label="Тарифы и подписки" />
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
          Выберите свой тариф FHub
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
          Специальные цены со скидкой на все планы. Подберите формат под ваши финансовые цели.
        </p>
      </div>

      <div className="animate-enter delay-1 grid items-stretch gap-6 lg:grid-cols-3 lg:items-center">
        {PLANS.map((plan) => {
          const isFeatured = Boolean(plan.featured);
          const isSelected = selectedPlan?.id === plan.id;

          return (
            <div
              key={plan.id}
              className={`surface-card surface-card-hover relative flex flex-col justify-between overflow-hidden rounded-[28px] p-6 sm:p-8 ${
                isFeatured
                  ? '!border-[#1D3CCA] ring-2 ring-[#1D3CCA]/25 shadow-2xl shadow-[#1D3CCA]/15 lg:-my-3 lg:py-10 dark:!border-[#D4EE4F]/80 dark:ring-[#D4EE4F]/25 dark:shadow-[#D4EE4F]/10'
                  : isSelected
                    ? '!border-[#1D3CCA] ring-2 ring-[#1D3CCA]/20 dark:!border-[#3B82F6] dark:ring-[#3B82F6]/30'
                    : ''
              }`}
            >
              {isFeatured && (
                <>
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#1D3CCA] via-[#3B82F6] to-[#D4EE4F]" />
                  <div className="pointer-events-none absolute -top-20 -right-16 h-48 w-48 rounded-full bg-[#D4EE4F]/25 blur-3xl dark:bg-[#D4EE4F]/15" />
                  <div className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-[#1D3CCA]/15 blur-3xl dark:bg-[#2563EB]/25" />
                </>
              )}

              <div className="relative">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {plan.id === 'basic' ? (
                      <ShieldCheck className="h-5 w-5 text-[#1D3CCA] dark:text-[#60A5FA]" />
                    ) : plan.id === 'pro' ? (
                      <Flame className="h-5 w-5 text-[#1D3CCA] dark:text-[#D4EE4F]" />
                    ) : (
                      <Crown className="h-5 w-5 text-[#1D3CCA] dark:text-[#60A5FA]" />
                    )}
                    <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                      {plan.name}
                    </h2>
                  </div>

                  {plan.badge ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#D4EE4F] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-950 shadow-sm">
                      <Sparkles className="h-3 w-3" />
                      <span>{plan.badge}</span>
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#1D3CCA]/10 px-2.5 py-1 text-[11px] font-bold text-[#1D3CCA] tabular-nums dark:bg-[#2563EB]/20 dark:text-[#93C5FD]">
                      Скидка {plan.discountBadge}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {plan.tagline}
                </p>

                {/* Price block with discount */}
                <div className="mt-6 border-y border-slate-100 py-5 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-400 line-through tabular-nums dark:text-slate-500">
                      {plan.oldPriceRub}
                    </span>
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 tabular-nums dark:bg-[#D4EE4F]/15 dark:text-[#D4EE4F]">
                      {plan.discountBadge}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span
                      className={`font-display text-4xl font-extrabold tracking-tight tabular-nums ${
                        isFeatured
                          ? 'text-[#1D3CCA] dark:text-[#D4EE4F]'
                          : 'text-slate-950 dark:text-white'
                      }`}
                    >
                      {plan.priceRub}
                    </span>
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      / месяц
                    </span>
                  </div>
                </div>

                {/* Features */}
                <ul className="mt-6 space-y-3">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200"
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          isFeatured
                            ? 'bg-[#D4EE4F]/45 text-slate-950 dark:bg-[#D4EE4F]/20 dark:text-[#D4EE4F]'
                            : 'bg-[#1D3CCA]/10 text-[#1D3CCA] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative mt-8">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(plan)}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold ${
                    isFeatured
                      ? 'btn-lime'
                      : plan.id === 'premium'
                        ? 'btn-blue'
                        : 'btn-navy-outline'
                  }`}
                >
                  <span>{isSelected ? `Выбран тариф ${plan.name}` : plan.buttonLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {selectedPlan && (
        <div className="animate-enter surface-card mx-auto flex max-w-3xl flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
          <div>
            <div className="font-display text-base font-bold text-slate-950 dark:text-white">
              Выбран тариф {selectedPlan.name} — {selectedPlan.priceRub} / месяц
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {user
                ? 'Вы можете продолжить работу с инструментами в личном кабинете.'
                : 'Войдите или зарегистрируйтесь, чтобы привязать выбранный план к аккаунту.'}
            </p>
          </div>
          <Link
            to={user ? '/cabinet' : '/login'}
            className="btn-blue inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <span>{user ? 'В личный кабинет' : 'Войти в аккаунт'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
