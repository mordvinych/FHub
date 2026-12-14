interface SectionBadgeProps {
  label: string;
}

export function SectionBadge({ label }: SectionBadgeProps) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors dark:border-white/15 dark:bg-[#101A30] dark:text-slate-200">
      <span className="h-2 w-2 rounded-full bg-[#1D3CCA] dark:bg-[#D4EE4F]" />
      <span>{label}</span>
    </div>
  );
}
