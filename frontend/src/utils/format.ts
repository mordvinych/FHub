export function formatRub(value: number): string {
  return `${Math.round(value).toLocaleString('ru-RU')} ₽`;
}

export function formatDateRu(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '02.12.2026';
  }
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export type CapitalizationMode = 'monthly' | 'quarterly' | 'end';

export interface GrowthPoint {
  month: number;
  principal: number;
  interest: number;
  total: number;
}

export interface CompoundResult {
  finalTotal: number;
  totalPrincipal: number;
  totalInterest: number;
  effectiveYieldPercent: number;
  points: GrowthPoint[];
}

export function calculateCompoundPreview(
  initialAmount: number,
  monthlyContribution: number,
  annualRatePercent: number,
  months: number,
  mode: CapitalizationMode,
): CompoundResult {
  const safeInitial = Math.max(0, initialAmount);
  const safeMonthly = Math.max(0, monthlyContribution);
  const safeRate = Math.max(0, annualRatePercent) / 100;
  const safeMonths = Math.max(1, Math.min(360, Math.round(months)));

  const points: GrowthPoint[] = [];
  let balance = safeInitial;
  let principal = safeInitial;
  let accruedUncompounded = 0;

  for (let m = 1; m <= safeMonths; m += 1) {
    if (m > 1) {
      balance += safeMonthly;
      principal += safeMonthly;
    }

    const monthlyInterest = balance * (safeRate / 12);

    if (mode === 'monthly') {
      balance += monthlyInterest;
    } else if (mode === 'quarterly') {
      accruedUncompounded += monthlyInterest;
      if (m % 3 === 0 || m === safeMonths) {
        balance += accruedUncompounded;
        accruedUncompounded = 0;
      }
    } else {
      accruedUncompounded += monthlyInterest;
      if (m === safeMonths) {
        balance += accruedUncompounded;
        accruedUncompounded = 0;
      }
    }

    const currentTotal = balance + accruedUncompounded;
    points.push({
      month: m,
      principal: Math.round(principal),
      interest: Math.max(0, Math.round(currentTotal - principal)),
      total: Math.round(currentTotal),
    });
  }

  const last = points[points.length - 1] ?? {
    principal: safeInitial,
    interest: 0,
    total: safeInitial,
  };

  const effectiveYieldPercent =
    last.principal > 0 ? (last.interest / last.principal) * 100 : 0;

  return {
    finalTotal: last.total,
    totalPrincipal: last.principal,
    totalInterest: last.interest,
    effectiveYieldPercent,
    points,
  };
}
