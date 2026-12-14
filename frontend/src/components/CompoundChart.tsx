import { useState } from 'react';
import type { GrowthPoint } from '../utils/format';
import { formatRub } from '../utils/format';

interface CompoundChartProps {
  points: GrowthPoint[];
}

export function CompoundChart({ points }: CompoundChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return null;
  }

  const maxBars = 24;
  const step = Math.max(1, Math.ceil(points.length / maxBars));
  const displayed = points.filter(
    (_, idx) => idx % step === 0 || idx === points.length - 1,
  );

  const maxTotal = Math.max(...displayed.map((p) => p.total), 1);
  const activePoint =
    hoveredIdx !== null && displayed[hoveredIdx]
      ? displayed[hoveredIdx]
      : displayed[displayed.length - 1];

  return (
    <div className="surface-card rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-white/[0.08]">
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Месяц {activePoint.month} из {points[points.length - 1].month}
          </div>
          <div className="mt-0.5 font-display text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
            {formatRub(activePoint.total)}
          </div>
        </div>

        <div className="flex items-center gap-5 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1D3CCA] dark:bg-[#2563EB]" />
            <span className="text-slate-600 dark:text-slate-300">
              Вложено:{' '}
              <strong className="text-slate-950 tabular-nums dark:text-white">
                {formatRub(activePoint.principal)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#B5D624] dark:bg-[#D4EE4F]" />
            <span className="text-slate-600 dark:text-slate-300">
              Проценты:{' '}
              <strong className="text-[#1D3CCA] tabular-nums dark:text-[#D4EE4F]">
                {formatRub(activePoint.interest)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex h-56 items-end gap-1.5 sm:gap-2">
        {displayed.map((point, idx) => {
          const totalHeightPct = Math.max(4, (point.total / maxTotal) * 100);
          const interestRatio = point.total > 0 ? (point.interest / point.total) * 100 : 0;
          const principalRatio = 100 - interestRatio;
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={point.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group relative flex h-full flex-1 cursor-pointer flex-col justify-end"
            >
              <div
                style={{ height: `${totalHeightPct}%` }}
                className={`flex w-full flex-col overflow-hidden rounded-t-md transition-all duration-150 ${
                  isHovered
                    ? 'ring-2 ring-[#1D3CCA] shadow-[0_0_16px_rgba(29,60,202,0.35)] dark:ring-[#D4EE4F]'
                    : 'opacity-90 hover:opacity-100'
                }`}
              >
                <div
                  style={{ height: `${interestRatio}%` }}
                  className="w-full bg-[#D4EE4F]"
                />
                <div
                  style={{ height: `${principalRatio}%` }}
                  className="w-full bg-[#1D3CCA] dark:bg-[#2563EB]"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex justify-between text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
        <span>Месяц {displayed[0].month}</span>
        <span>Наведите на столбец для детализации</span>
        <span>Месяц {displayed[displayed.length - 1].month}</span>
      </div>
    </div>
  );
}
