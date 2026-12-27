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

  if (variant === 'charter') {
    // Village Charter & Life: Royal Town Hall roof & banner scroll
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path d="M4 10l8-5 8 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 10v9h12v-9" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M9.5 19v-5h5v5" stroke="#c2781a" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="12" cy="7" r="1.4" fill="#c2781a" />
      </svg>
    );
  }

  if (variant === 'world') {
    // Village World & Weather: Umbrella canopy & glowing lantern dot
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path d="M4 12a8 8 0 0 1 16 0H4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M12 12v6a2 2 0 0 1-4 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="18" cy="17.5" r="2" fill="#e6a23c" />
      </svg>
    );
  }

  if (variant === 'watch') {
    // Village Watch & Hearth: Guard shield with glowing hearth flame
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path
          d="M12 3l7 3v5.5c0 4.6-2.9 8-7 9.5-4.1-1.5-7-4.9-7-9.5V6l7-3z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M12 8.2c1.8 2 2.8 3.6 2.8 5.2a2.8 2.8 0 0 1-5.6 0c0-1.6 1-3.2 2.8-5.2z"
          fill="#e6a23c"
        />
      </svg>
    );
  }

  if (variant === 'builderkit') {
    // Builder's Field Kit: Set-square ruler + cyan guide star
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path
          d="M4 19V5l15 14H4z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M8 15v-3.5l3.5 3.5H8z" stroke="currentColor" strokeWidth="1.5" opacity="0.65" />
        <circle cx="17.5" cy="7.5" r="2.2" fill="#38bdf8" />
      </svg>
    );
  }

  if (variant === 'trailkit') {
    // Trail & Camp Kit: Camp tent triangle + warm lantern/ember spark
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path
          d="M3 19L12 5l9 14H3z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M9.5 19l2.5-5 2.5 5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="12" cy="4.5" r="1.4" fill="#e6a23c" />
      </svg>
    );
  }

  if (variant === 'architect') {
    // Grand Architect: Castle keep silhouette with brass compass keystone
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path
          d="M4 20V8h3V5h2v3h6V5h2v3h3v12H4z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M9.5 20v-5a2.5 2.5 0 0 1 5 0v5" stroke="#DFB252" strokeWidth="1.8" />
        <rect x="6" y="11" width="2" height="2" fill="currentColor" opacity="0.6" />
        <rect x="16" y="11" width="2" height="2" fill="currentColor" opacity="0.6" />
      </svg>
    );
  }

  if (variant === 'workforce') {
    // Village Workforce: Guild crest with crossed compass & wrench-gear motif
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <path
          d="M12 3l8 3.5v6c0 4.5-3.2 7.5-8 8.5-4.8-1-8-4-8-8.5v-6L12 3z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <rect x="7.5" y="9" width="3.5" height="3.5" rx="0.6" fill="#dfb252" />
        <rect x="13" y="9" width="3.5" height="3.5" rx="0.6" fill="currentColor" opacity="0.7" />
        <rect x="7.5" y="14" width="3.5" height="3.5" rx="0.6" fill="currentColor" opacity="0.7" />
        <rect x="13" y="14" width="3.5" height="3.5" rx="0.6" fill="#5aa878" />
      </svg>
    );
  }

  if (variant === 'relations') {
    // Villager Relations: Intertwined gold wedding rings with crimson heart
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconCls} aria-hidden="true">
        <circle cx="9.5" cy="14" r="4.5" stroke="#dfb252" strokeWidth="2" />
        <circle cx="14.5" cy="14" r="4.5" stroke="currentColor" strokeWidth="2" />
        <path
          d="M12 9.4s-3.3-2-3.3-4.1A1.9 1.9 0 0 1 12 4a1.9 1.9 0 0 1 3.3 1.3c0 2.1-3.3 4.1-3.3 4.1z"
          fill="#d94662"
        />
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
  architect:
    'bg-[#e8eff6] dark:bg-[#172838] border-[#b4cadf] dark:border-[#31516e] text-[#1f3f5b] dark:text-[#dfb252]',
  workforce:
    'bg-[#e9eff6] dark:bg-[#162538] border-[#a8bfd9] dark:border-[#2e4d70] text-[#1e3a5f] dark:text-[#dfb252]',
  relations:
    'bg-[#f9ecee] dark:bg-[#2f1a20] border-[#e6bcc6] dark:border-[#632f3d] text-[#9f3448] dark:text-[#f29cb0]',
  charter:
    'bg-[#ebf1f7] dark:bg-[#192432] border-[#b7cce0] dark:border-[#324a66] text-[#24527a] dark:text-[#86bce8]',
  world:
    'bg-[#eaf4f2] dark:bg-[#182927] border-[#b2d8d2] dark:border-[#2e524e] text-[#1f6f65] dark:text-[#6fd3c6]',
  watch:
    'bg-[#f7ebed] dark:bg-[#2b1a1f] border-[#e2bec5] dark:border-[#5e2f3a] text-[#7f2f3c] dark:text-[#e68e9c]',
  builderkit:
    'bg-[#e9f2f7] dark:bg-[#172630] border-[#b5d2e1] dark:border-[#2c4f63] text-[#2e6076] dark:text-[#7dc0de]',
  trailkit:
    'bg-[#eef4e7] dark:bg-[#1c2817] border-[#c4d8ae] dark:border-[#3c5627] text-[#4d692c] dark:text-[#b6d87e]',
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
