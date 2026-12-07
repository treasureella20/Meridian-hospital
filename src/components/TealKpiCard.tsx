import type { ReactNode } from 'react';

interface TealKpiCardProps {
  variant: 'dark' | 'light'; // dark = #02808F, light = #00A795
  icon: ReactNode;
  title: string;
  value: string;
  subtitle: string;
  onClick?: () => void;
}

export function TealKpiCard({
  variant,
  icon,
  title,
  value,
  subtitle,
  onClick,
}: TealKpiCardProps) {
  const bgClass = variant === 'dark' ? 'bg-[#02808F]' : 'bg-[#00A795]';

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`${bgClass} rounded-md p-6 text-white transition-transform duration-150 print-break-avoid ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A2E36] text-white">
          {icon}
        </div>
      </div>
      <h3 className="text-sm font-semibold tracking-wide text-white/95">{title}</h3>
      <div className="font-mono-data mt-2 text-2xl font-semibold tracking-tight text-white">
        {value}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-white/90">{subtitle}</p>
    </div>
  );
}
