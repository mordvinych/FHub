import type { KeyboardEvent } from 'react';
import { Bookmark, Check, ShieldCheck } from 'lucide-react';
import type { Deposit } from '../types/finance';
import { formatDateRu, formatRub } from '../utils/format';

interface DepositCardProps {
  deposit: Deposit;
  onSelect?: (deposit: Deposit) => void;
  isSaved?: boolean;
  onToggleSave?: (deposit: Deposit) => void;
}

export function DepositCard({
  deposit,
  onSelect,
  isSaved = false,
  onToggleSave,
}: DepositCardProps) {
  const handleCardActivate = () => {
    if (onSelect) {
      onSelect(deposit);
    } else if (deposit.source_url && /^https:\/\//i.test(deposit.source_url)) {
      window.open(deposit.source_url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardActivate();
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={handleCardActivate}
      onKeyDown={handleKeyDown}
      className="surface-card surface-card-hover flex cursor-pointer flex-col justify-between rounded-2xl p-5 outline-none focus-visible:ring-2 focus-visible:ring-[#1D3CCA] dark:focus-visible:ring-[#3B82F6]"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-[#8492A8]">
              {deposit.bank_name}
            </span>
            <h3 className="mt-1 font-display text-base font-bold text-slate-950 dark:text-white">
              {deposit.deposit_name}
            </h3>
          </div>
          {deposit.highlight_tag && (
            <span className="shrink-0 rounded-full bg-[#D4EE4F] px-2.5 py-1 text-[11px] font-bold text-slate-950">
              {deposit.highlight_tag}
            </span>
          )}
        </div>

        {/* Rate & Key numbers */}
        <div className="mt-5 flex items-end justify-between border-y border-slate-100 py-4 dark:border-white/[0.08]">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-400">
              Ставка до
            </div>
            <div className="mt-0.5 font-display text-3xl font-extrabold text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
              {deposit.rate_percent.toFixed(1)}%
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-400">
              Срок
            </div>
            <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
              {deposit.term_min_months}–{deposit.term_max_months} мес.
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-400">
              От суммы
            </div>
            <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
              {formatRub(deposit.min_amount_rub)}
            </div>
          </div>
        </div>

        {/* Option badges */}
        <div className="mt-4 flex flex-wrap gap-2">
          {deposit.asv_insured && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
              <ShieldCheck className="h-3 w-3 text-[#1D3CCA] dark:text-[#60A5FA]" />
              АСВ 1.4 млн
            </span>
          )}
          {deposit.capitalization && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
              <Check className="h-3 w-3 text-emerald-600 dark:text-[#D4EE4F]" />
              Капитализация
            </span>
          )}
          {deposit.replenishment && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
              <Check className="h-3 w-3 text-emerald-600 dark:text-[#D4EE4F]" />
              Пополнение
            </span>
          )}
          {deposit.partial_withdrawal && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
              <Check className="h-3 w-3 text-emerald-600 dark:text-[#D4EE4F]" />
              Снятие
            </span>
          )}
        </div>
      </div>

      {/* Footer meta */}
      <div className="mt-5 flex items-center justify-between pt-2 text-xs">
        <span className="text-slate-400 tabular-nums dark:text-slate-500">
          Обновлено: {formatDateRu(deposit.updated_at)}
        </span>
        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(deposit);
            }}
            title={isSaved ? 'Убрать из избранного' : 'Сохранить в кабинет'}
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-all ${
              isSaved
                ? 'border-[#9EC21A] bg-[#D4EE4F] text-slate-950'
                : 'border-slate-200 bg-white text-slate-500 hover:border-[#1D3CCA] hover:text-[#1D3CCA] dark:border-white/10 dark:bg-[#09101E] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>
    </article>
  );
}
