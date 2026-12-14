import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Compass,
  Landmark,
  PieChart,
  Rocket,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { getDeposits } from '../api/client';
import { DepositCard } from '../components/DepositCard';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { HeroShowcase3D } from '../components/HeroShowcase3D';
import { Reveal } from '../components/Reveal';
import { SectionBadge } from '../components/SectionBadge';
import { UPCOMING_LEARNING_MODULES } from '../data/fallbackData';
import type { Deposit } from '../types/finance';

const MODULE_ICONS: Record<
  string,
  { icon: typeof Wallet; bg: string; glow: string }
> = {
  budget: {
    icon: Wallet,
    bg: 'bg-[#1D3CCA] text-white dark:bg-[#2563EB]',
    glow: 'group-hover:shadow-[0_10px_24px_-4px_rgba(29,60,202,0.5)]',
  },
  deposits: {
    icon: Landmark,
    bg: 'bg-emerald-600 text-white',
    glow: 'group-hover:shadow-[0_10px_24px_-4px_rgba(5,150,105,0.5)]',
  },
  'bonds-funds': {
    icon: TrendingUp,
    bg: 'bg-indigo-600 text-white',
    glow: 'group-hover:shadow-[0_10px_24px_-4px_rgba(79,70,229,0.5)]',
  },
  'stocks-portfolio': {
    icon: PieChart,
    bg: 'bg-amber-500 text-white',
    glow: 'group-hover:shadow-[0_10px_24px_-4px_rgba(245,158,11,0.5)]',
  },
};

export function HomePage() {
  const [deposits, setDeposits] = useState<Deposit[]>([]);

  useEffect(() => {
    let active = true;
    getDeposits({ sort_by: 'rate_desc' }).then((res) => {
      if (!active) return;
      setDeposits(res.data.slice(0, 3));
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="mx-auto max-w-[1380px] px-3 pt-10 pb-14 sm:px-5 sm:pt-14 sm:pb-20 lg:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <div className="animate-enter">
              <SectionBadge label="Инвестиции и вклады с нуля" />
            </div>

            <h1 className="animate-enter delay-1 mt-5 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-slate-950 sm:text-[54px] dark:text-white">
              Инвестируй уверенно
              <br />
              вместе с <span className="text-[#1D3CCA] dark:text-[#60A5FA]">FHub</span>
            </h1>

            <p className="animate-enter delay-2 mt-5 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Интерактивная платформа для обучения финансовой грамотности, подбора вкладов и
              управления капиталом. Сравнивайте реальные условия банков, считайте доходность и
              формируйте свой первый портфель.
            </p>

            <div className="animate-enter delay-3 mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/invest"
                className="btn-blue inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
              >
                <span>Подобрать вклад</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/calculator"
                className="btn-navy-outline inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
              >
                <span>Открыть калькулятор</span>
              </Link>
            </div>

            <div className="animate-enter delay-4 mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#D4EE4F] text-[#0F172A]">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                <span>Без регистрации</span>
              </span>
              <span className="text-slate-300 dark:text-white/20">•</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#D4EE4F] text-[#0F172A]">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                <span>Актуальные вклады банков</span>
              </span>
              <span className="text-slate-300 dark:text-white/20">•</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#D4EE4F] text-[#0F172A]">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                <span>Обучение скоро</span>
              </span>
            </div>
          </div>

          {/* Right 3D Parallax Showcase Cards */}
          <HeroShowcase3D />
        </div>
      </section>

      {/* 4-item Feature Bar */}
      <section className="border-y border-slate-200 bg-slate-50/80 transition-colors dark:border-white/[0.08] dark:bg-[#0D1629]/75">
        <div className="mx-auto grid max-w-[1380px] divide-y divide-slate-200 px-3 sm:grid-cols-2 sm:divide-y-0 sm:px-5 lg:grid-cols-4 lg:divide-x lg:px-6 dark:divide-white/[0.08]">
          <Link
            to="/learn"
            className="group flex items-center justify-center gap-3 py-5 text-sm font-semibold text-slate-700 transition-colors hover:text-[#1D3CCA] dark:text-slate-200 dark:hover:text-[#D4EE4F]"
          >
            <BookOpen className="h-4 w-4 text-[#1D3CCA] transition-transform group-hover:scale-110 dark:text-[#60A5FA]" />
            <span>Обучение (скоро)</span>
          </Link>
          <Link
            to="/invest"
            className="group flex items-center justify-center gap-3 py-5 text-sm font-semibold text-slate-700 transition-colors hover:text-[#1D3CCA] dark:text-slate-200 dark:hover:text-[#D4EE4F]"
          >
            <Compass className="h-4 w-4 text-[#1D3CCA] transition-transform group-hover:scale-110 dark:text-[#60A5FA]" />
            <span>Подбор стратегии</span>
          </Link>
          <Link
            to="/invest"
            className="group flex items-center justify-center gap-3 py-5 text-sm font-semibold text-slate-700 transition-colors hover:text-[#1D3CCA] dark:text-slate-200 dark:hover:text-[#D4EE4F]"
          >
            <Rocket className="h-4 w-4 text-[#1D3CCA] transition-transform group-hover:scale-110 dark:text-[#60A5FA]" />
            <span>Актуальные вклады</span>
          </Link>
          <Link
            to="/calculator"
            className="group flex items-center justify-center gap-3 py-5 text-sm font-semibold text-slate-700 transition-colors hover:text-[#1D3CCA] dark:text-slate-200 dark:hover:text-[#D4EE4F]"
          >
            <Clock className="h-4 w-4 text-[#1D3CCA] transition-transform group-hover:scale-110 dark:text-[#60A5FA]" />
            <span>Доступ 24/7</span>
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-[1380px] space-y-16 px-3 pt-14 pb-8 sm:px-5 lg:px-6">
        {/* Clickable Lesson Cards Preview */}
        <Reveal>
          <section>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <SectionBadge label="Программа обучения" />
                <h2 className="mt-3 font-display text-2xl font-bold text-slate-950 sm:text-3xl dark:text-white">
                  Модули, которые скоро откроются
                </h2>
              </div>
              <Link
                to="/learn"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D3CCA] transition-colors hover:text-[#2563EB] dark:text-[#60A5FA] dark:hover:text-white"
              >
                <span>Открыть все уроки</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {UPCOMING_LEARNING_MODULES.map((mod) => {
                const iconMeta = MODULE_ICONS[mod.id] ?? MODULE_ICONS.budget;
                const IconComponent = iconMeta.icon;
                return (
                  <Link
                    key={mod.id}
                    to="/learn"
                    className="surface-card surface-card-hover group flex flex-col justify-between rounded-2xl p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-110 ${iconMeta.bg} ${iconMeta.glow}`}
                        >
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-[#D4EE4F] px-2.5 py-1 text-[11px] font-bold text-slate-950">
                          Скоро
                        </span>
                      </div>

                      <h3 className="mt-4 font-display text-base font-bold text-slate-950 transition-colors group-hover:text-[#1D3CCA] dark:text-white dark:group-hover:text-[#60A5FA]">
                        {mod.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 line-clamp-2 dark:text-slate-400">
                        {mod.subtitle}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs font-semibold text-[#1D3CCA] dark:border-white/[0.08] dark:text-[#60A5FA]">
                      <span>~{mod.estimatedLessons} уроков</span>
                      <span className="inline-flex items-center gap-1 transition-transform group-hover:translate-x-1">
                        <span>Открыть</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </Reveal>

        {/* Top Deposit Offers */}
        <Reveal delayMs={60}>
          <section>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <SectionBadge label="Актуальная витрина" />
                <h2 className="mt-3 font-display text-2xl font-bold text-slate-950 sm:text-3xl dark:text-white">
                  Топ предложений по вкладам
                </h2>
              </div>

              <Link
                to="/invest"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D3CCA] transition-colors hover:text-[#2563EB] dark:text-[#60A5FA] dark:hover:text-white"
              >
                <span>Все вклады и подбор стратегии</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {deposits.map((deposit) => (
                <DepositCard key={deposit.id} deposit={deposit} />
              ))}
            </div>
          </section>
        </Reveal>

        <Reveal delayMs={80}>
          <DisclaimerBanner />
        </Reveal>
      </div>
    </div>
  );
}
