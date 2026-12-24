import type { ReactNode } from 'react';
import type { TopLevelTab } from '../types/mod';

export function SpecialtyEmblem({
  variant,
  size = 'md',
}: {
  variant: TopLevelTab;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconCls = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  if (variant === 'overview') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path
          d="M3 10.5L12 3l9 7.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5.5 9.5V20h13V9.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="9.5" y="13" width="5" height="7" rx="0.5" fill="currentColor" opacity="0.3" />
      </svg>
    );
  }

  if (variant === 'studio') {
    // Villager Gender: Dual ♂ / ♀ intertwined specialty emblem
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <circle cx="9" cy="11" r="4" stroke="currentColor" strokeWidth="2" />
        <path d="M9 15v5M6.5 18h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="15.5" cy="12" r="3.5" stroke="#c2781a" strokeWidth="2" />
        <path d="M18 9.5l3-3m0 0h-3m3 0v3" stroke="#c2781a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (variant === 'golem') {
    // Golem Family: Iron crest with crimson poppy accent
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path
          d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="9" y="9" width="2" height="2" rx="0.4" fill="currentColor" />
        <rect x="13" y="9" width="2" height="2" rx="0.4" fill="currentColor" />
        <rect x="10.2" y="13.5" width="3.6" height="3.6" rx="0.5" fill="#dc3d3d" />
      </svg>
    );
  }

  // Builder Villager: Drafting hammer + blueprint square
  return (
    <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" opacity="0.45" />
      <path d="M4 11h16M11 4v16" stroke="currentColor" strokeWidth="1.4" opacity="0.3" />
      <path
        d="M9.5 17.5l5.5-5.5m-2.5-3l3-3 3 3-3 3-3-3z"
        stroke="#c2781a"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface ModSpaceHeaderProps {
  variant: Exclude<TopLevelTab, 'overview'>;
  title: string;
  subtitle: string;
  metadata: string;
  actions?: ReactNode;
}

const VARIANT_ACCENT: Record<Exclude<TopLevelTab, 'overview'>, string> = {
  studio:
    'bg-[#e9f4ec] dark:bg-[#192b21] border-[#b7dcc3] dark:border-[#2a543c] text-[#15803d] dark:text-[#34d399]',
  golem:
    'bg-[#f8ecea] dark:bg-[#2b1f22] border-[#e7c2bc] dark:border-[#5b3438] text-[#9b302b] dark:text-[#f08b84]',
  builder:
    'bg-[#f9f0e1] dark:bg-[#2d2417] border-[#e5c998] dark:border-[#5c4724] text-[#b46914] dark:text-[#f0b44e]',
};

export function ModSpaceHeader({
  variant,
  title,
  subtitle,
  metadata,
  actions,
}: ModSpaceHeaderProps) {
  return (
    <section className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-start gap-4 min-w-0">
        <div
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border flex items-center justify-center shrink-0 ${VARIANT_ACCENT[variant]}`}
        >
          <SpecialtyEmblem variant={variant} size="lg" />
        </div>
        <div className="space-y-1 min-w-0">
          <div className="text-xs font-mono text-morning-sub dark:text-dusk-sub">
            {metadata}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-morning-ink dark:text-dusk-ink">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-morning-sub dark:text-dusk-sub max-w-2xl">
            {subtitle}
          </p>
        </div>
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>
      )}
    </section>
  );
}
