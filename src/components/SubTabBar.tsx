import type { ReactNode } from 'react';

export interface SubTabItem<T extends string> {
  id: T;
  label: string;
  suffix?: string;
}

interface SubTabBarProps<T extends string> {
  ariaLabel: string;
  tabs: SubTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  metadata?: ReactNode;
}

export function SubTabBar<T extends string>({
  ariaLabel,
  tabs,
  activeId,
  onChange,
  metadata,
}: SubTabBarProps<T>) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
      <div className="flex items-center gap-1" role="tablist" aria-label={ariaLabel}>
        {tabs.map((tab) => {
          const active = activeId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400 ${
                active
                  ? 'border-pine-700 dark:border-emerald-400 text-pine-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
              {tab.suffix ? <span className="tabular-nums"> {tab.suffix}</span> : null}
            </button>
          );
        })}
      </div>
      {metadata && (
        <div className="hidden sm:block text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 pb-2 whitespace-nowrap shrink-0">
          {metadata}
        </div>
      )}
    </div>
  );
}
