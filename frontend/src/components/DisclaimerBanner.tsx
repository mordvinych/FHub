import { ShieldAlert } from 'lucide-react';

interface DisclaimerBannerProps {
  compact?: boolean;
}

export function DisclaimerBanner({ compact = false }: DisclaimerBannerProps) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-slate-50/90 dark:border-white/10 dark:bg-[#0D1629]/90 ${
        compact ? 'px-4 py-3' : 'p-5'
      } flex items-start gap-3.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400`}
    >
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#1D3CCA]/20 bg-[#1D3CCA]/10 text-[#1D3CCA] dark:border-[#D4EE4F]/35 dark:bg-[#D4EE4F]/12 dark:text-[#D4EE4F]">
        <ShieldAlert className="h-4 w-4" />
      </div>
      <div>
        <span className="font-semibold text-slate-900 dark:text-slate-100">
          Не является индивидуальной инвестиционной рекомендацией (ИИР).{' '}
        </span>
        Все ставки, расчёты и подборки на платформе FHub носят информационно-образовательный
        характер. Перед открытием вклада или покупкой активов проверяйте актуальные тарифы на
        официальных сайтах банков и брокеров.
      </div>
    </div>
  );
}
