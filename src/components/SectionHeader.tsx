import type { ReactNode } from 'react';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function SectionHeader({ eyebrow, title, subtitle, action }: SectionHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-neutral-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="font-mono-data text-xs font-semibold tracking-[0.2em] text-[#02808F] uppercase">
          {eyebrow}
        </div>
        <h2 className="font-serif-display mt-1 text-2xl font-bold tracking-tight text-[#1B1B2F] sm:text-3xl">
          {title}
        </h2>
        <p className="mt-1.5 text-sm italic text-[#6B7280]">{subtitle}</p>
      </div>
      {action ? <div className="no-print shrink-0">{action}</div> : null}
    </div>
  );
}
