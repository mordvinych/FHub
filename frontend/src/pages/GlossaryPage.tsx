import { useEffect, useState } from 'react';
import { AlertTriangle, BookText, Search, ShieldCheck } from 'lucide-react';
import { getGlossary } from '../api/client';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { SectionBadge } from '../components/SectionBadge';
import { SECURITY_PITFALLS } from '../data/fallbackData';
import type { GlossaryTerm } from '../types/finance';

const CATEGORIES = ['Все', 'База', 'Вклады', 'Инвестиции', 'Риски'];

export function GlossaryPage() {
  const [activeTab, setActiveTab] = useState<'glossary' | 'security'>('glossary');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Все');
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);

  useEffect(() => {
    let active = true;
    getGlossary({ q: search, category }).then((res) => {
      if (!active) return;
      setTerms(res.data);
    });
    return () => {
      active = false;
    };
  }, [search, category]);

  return (
    <div className="mx-auto max-w-[1380px] space-y-10 px-3 pt-8 pb-10 sm:px-5 sm:pt-12 lg:px-6">
      <div className="animate-enter flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <SectionBadge label="База знаний" />
          <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-950 sm:text-5xl dark:text-white">
            Термины и безопасность
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Простые объяснения финансовых понятий и чек-лист частых ошибок, которые стоит избегать
            при работе со сбережениями.
          </p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-[#0B1325]">
          <button
            type="button"
            onClick={() => setActiveTab('glossary')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === 'glossary'
                ? 'bg-[#1D3CCA] text-white shadow-xs dark:bg-[#2563EB]'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <BookText className="h-3.5 w-3.5" />
            <span>Глоссарий</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === 'security'
                ? 'bg-[#1D3CCA] text-white shadow-xs dark:bg-[#2563EB]'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Ошибки и защита</span>
          </button>
        </div>
      </div>

      {activeTab === 'glossary' ? (
        <section className="animate-enter delay-1 space-y-6">
          <div className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск термина (например: АСВ, ОФЗ, капитализация)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-950 placeholder-slate-400 outline-none focus:border-[#1D3CCA] focus:bg-white dark:border-white/10 dark:bg-[#09101E] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#3B82F6] dark:focus:bg-[#09101E]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all ${
                    category === cat
                      ? 'border-[#1D3CCA] bg-[#1D3CCA] text-white shadow-[0_4px_12px_rgba(29,60,202,0.28)] dark:border-[#3B82F6] dark:bg-[#2563EB]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-white/10 dark:bg-[#0B1325] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Найдено терминов: {terms.length}</span>
            <span>Простые объяснения и примеры</span>
          </div>

          {terms.length === 0 ? (
            <div className="surface-card rounded-2xl p-10 text-center text-sm text-slate-600 dark:text-slate-300">
              Ничего не найдено по вашему запросу.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {terms.map((item) => (
                <article
                  key={item.id}
                  className="surface-card surface-card-hover rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                      {item.term}
                    </h2>
                    <span className="rounded-md border border-[#1D3CCA]/20 bg-[#1D3CCA]/8 px-2.5 py-0.5 text-[11px] font-bold text-[#1D3CCA] dark:border-[#3B82F6]/35 dark:bg-[#2563EB]/15 dark:text-[#93C5FD]">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.short_definition}
                  </p>
                  {item.example && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-white/10 dark:bg-[#09101E] dark:text-slate-300">
                      <span className="font-bold text-slate-900 dark:text-white">Пример: </span>
                      {item.example}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="animate-enter delay-1 grid gap-5 md:grid-cols-2">
          {SECURITY_PITFALLS.map((pitfall) => (
            <article
              key={pitfall.id}
              className="surface-card surface-card-hover flex flex-col justify-between rounded-2xl p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4EE4F] text-slate-950">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-[#D4EE4F]/45 px-2.5 py-1 text-[11px] font-bold text-slate-950 dark:bg-[#D4EE4F] dark:text-slate-950">
                    {pitfall.severity}
                  </span>
                </div>

                <h2 className="mt-4 font-display text-xl font-bold text-slate-950 dark:text-white">
                  {pitfall.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {pitfall.summary}
                </p>
              </div>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-[#09101E] dark:text-slate-300">
                <span className="font-bold text-[#1D3CCA] dark:text-[#D4EE4F]">
                  Как защититься:{' '}
                </span>
                {pitfall.howToAvoid}
              </div>
            </article>
          ))}
        </section>
      )}

      <DisclaimerBanner compact />
    </div>
  );
}
