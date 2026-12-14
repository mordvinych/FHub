import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  Landmark,
  PieChart,
  Play,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { SectionBadge } from '../components/SectionBadge';
import { UPCOMING_LEARNING_MODULES } from '../data/fallbackData';
import type { LearningModulePreview } from '../types/finance';

const MODULE_VISUALS: Record<
  string,
  {
    icon: typeof Wallet;
    badgeClass: string;
    glowClass: string;
    sampleLessons: { title: string; duration: string }[];
  }
> = {
  budget: {
    icon: Wallet,
    badgeClass: 'bg-[#1D3CCA] text-white dark:bg-[#2563EB]',
    glowClass: 'group-hover:shadow-[0_12px_28px_-4px_rgba(29,60,202,0.5)]',
    sampleLessons: [
      { title: 'Урок 1. Куда утекают деньги и как вести учёт без таблиц', duration: '6 мин' },
      { title: 'Урок 2. Сколько отложить в подушку безопасности', duration: '5 мин' },
      { title: 'Урок 3. Где хранить резерв, чтобы он не сгорал от инфляции', duration: '7 мин' },
    ],
  },
  deposits: {
    icon: Landmark,
    badgeClass: 'bg-emerald-600 text-white',
    glowClass: 'group-hover:shadow-[0_12px_28px_-4px_rgba(5,150,105,0.5)]',
    sampleLessons: [
      { title: 'Урок 1. Вклад vs Накопительный счёт: что выбрать', duration: '5 мин' },
      { title: 'Урок 2. Капитализация и скрытые условия банков', duration: '8 мин' },
      { title: 'Урок 3. Лимит АСВ 1,4 млн ₽ и налог на проценты', duration: '6 мин' },
    ],
  },
  'bonds-funds': {
    icon: TrendingUp,
    badgeClass: 'bg-indigo-600 text-white',
    glowClass: 'group-hover:shadow-[0_12px_28px_-4px_rgba(79,70,229,0.5)]',
    sampleLessons: [
      { title: 'Урок 1. Как устроены ОФЗ и откуда берутся купоны', duration: '7 мин' },
      { title: 'Урок 2. Фонды денежного рынка: альтернатива счетам', duration: '6 мин' },
      { title: 'Урок 3. ИИС и налоговые вычеты для начинающих', duration: '9 мин' },
    ],
  },
  'stocks-portfolio': {
    icon: PieChart,
    badgeClass: 'bg-amber-500 text-white',
    glowClass: 'group-hover:shadow-[0_12px_28px_-4px_rgba(245,158,11,0.5)]',
    sampleLessons: [
      { title: 'Урок 1. Как работают акции и дивиденды', duration: '8 мин' },
      { title: 'Урок 2. Диверсификация и риск-профиль инвестора', duration: '7 мин' },
      { title: 'Урок 3. Ребалансировка портфеля без эмоций', duration: '6 мин' },
    ],
  },
};

export function LearnPage() {
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [activeModule, setActiveModule] = useState<LearningModulePreview | null>(null);

  const toggleVote = (id: string) => {
    setVotedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-12 px-3 pt-8 pb-12 sm:px-5 sm:pt-12 lg:px-6">
      <section className="animate-enter relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-[#F8FAFF] via-white to-[#F4FBE0]/50 p-7 shadow-sm sm:p-11 dark:border-white/10 dark:from-[#0E182D] dark:via-[#0B1324] dark:to-[#0E1B24]">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#1D3CCA]/10 blur-3xl dark:bg-[#2563EB]/25" />

        <div className="relative max-w-3xl">
          <SectionBadge label="Обучение готовится к запуску" />

          <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight text-slate-950 sm:text-5xl dark:text-white">
            Академия FHub —{' '}
            <span className="text-[#1D3CCA] dark:text-[#60A5FA]">
              практика вместо сухой теории
            </span>
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
            Короткие интерактивные уроки, разборы реальных ситуаций и калькуляторы прямо внутри
            заданий. Нажмите на любой модуль ниже, чтобы посмотреть план уроков.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/invest"
              className="btn-lime inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
            >
              <span>Подобрать вклад сейчас</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/glossary"
              className="btn-navy-outline inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
            >
              <BookOpen className="h-4 w-4 text-[#1D3CCA] dark:text-[#60A5FA]" />
              <span>Открыть глоссарий</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="animate-enter delay-2">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <SectionBadge label="Интерактивные модули" />
            <h2 className="mt-3 font-display text-2xl font-bold text-slate-950 sm:text-3xl dark:text-white">
              Выберите модуль, чтобы посмотреть программу
            </h2>
          </div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Нажмите на карточку для превью уроков и голосования
          </p>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          {UPCOMING_LEARNING_MODULES.map((mod) => {
            const isVoted = votedIds.includes(mod.id);
            const visual = MODULE_VISUALS[mod.id] ?? MODULE_VISUALS.budget;
            const IconComponent = visual.icon;

            return (
              <article
                key={mod.id}
                onClick={() => setActiveModule(mod)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveModule(mod);
                  }
                }}
                className="surface-card surface-card-hover group flex cursor-pointer flex-col justify-between rounded-2xl p-6 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#1D3CCA]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 ${visual.badgeClass} ${visual.glowClass}`}
                      >
                        <IconComponent className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#1D3CCA] tabular-nums dark:text-[#60A5FA]">
                            Модуль {mod.number}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-white/[0.06] dark:text-slate-300">
                            {mod.level}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-lg font-bold text-slate-950 transition-colors group-hover:text-[#1D3CCA] sm:text-xl dark:text-white dark:group-hover:text-[#60A5FA]">
                          {mod.title}
                        </h3>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full bg-[#D4EE4F] px-2.5 py-1 text-[11px] font-bold text-slate-950">
                      Скоро
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {mod.subtitle}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {mod.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors group-hover:border-[#1D3CCA]/25 group-hover:bg-[#1D3CCA]/5 dark:border-white/10 dark:bg-[#09101E] dark:text-slate-300"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-white/[0.08]">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <Play className="h-3.5 w-3.5 text-[#1D3CCA] dark:text-[#60A5FA]" />
                    <span>~{mod.estimatedLessons} уроков · Кейсы и тесты</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleVote(mod.id);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                        isVoted
                          ? 'border-[#9EC21A] bg-[#D4EE4F] text-slate-950 shadow-[0_6px_16px_-4px_rgba(212,238,79,0.7)]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#1D3CCA] hover:text-[#1D3CCA] dark:border-white/15 dark:bg-[#09101E] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-white'
                      }`}
                    >
                      {isVoted && <Check className="h-3.5 w-3.5" />}
                      <span>{isVoted ? 'Жду модуль' : 'Хочу пройти'}</span>
                    </button>

                    <span className="btn-blue inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold">
                      <span>Программа</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {activeModule && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs dark:bg-black/75"
          onClick={() => setActiveModule(null)}
        >
          <div
            className="surface-card w-full max-w-lg rounded-3xl p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {(() => {
                  const visual = MODULE_VISUALS[activeModule.id] ?? MODULE_VISUALS.budget;
                  const IconComponent = visual.icon;
                  return (
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${visual.badgeClass}`}
                    >
                      <IconComponent className="h-5 w-5" />
                    </div>
                  );
                })()}
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1D3CCA] dark:text-[#60A5FA]">
                    Модуль {activeModule.number} · {activeModule.level}
                  </span>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-slate-950 dark:text-white">
                    {activeModule.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveModule(null)}
                className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:text-slate-900 dark:border-white/10 dark:text-slate-400 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activeModule.subtitle}
            </p>

            <div className="mt-5 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                План уроков (скоро откроется)
              </div>
              {(MODULE_VISUALS[activeModule.id]?.sampleLessons ?? []).map((lesson) => (
                <div
                  key={lesson.title}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-[#09101E]"
                >
                  <div className="flex items-center gap-2.5 font-medium text-slate-800 dark:text-slate-200">
                    <Play className="h-3.5 w-3.5 shrink-0 text-[#1D3CCA] dark:text-[#60A5FA]" />
                    <span>{lesson.title}</span>
                  </div>
                  <span className="shrink-0 font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                    {lesson.duration}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveModule(null)}
                className="btn-navy-outline rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                Закрыть
              </button>
              <button
                type="button"
                onClick={() => toggleVote(activeModule.id)}
                className="btn-lime inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold"
              >
                {votedIds.includes(activeModule.id) && <Check className="h-3.5 w-3.5" />}
                <span>
                  {votedIds.includes(activeModule.id)
                    ? 'Вы отметили модуль'
                    : 'Хочу пройти первым'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
