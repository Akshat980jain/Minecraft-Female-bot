import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import type { TopLevelTab } from '../types/mod';
import { NAV_GROUPS, TOP_NAV_ITEMS } from '../utils/navigation';
import { SpecialtyEmblem } from './ModSpaceHeader';

interface StudioHeaderNavProps {
  activeTopTab: TopLevelTab;
  onSelectTab: (tab: TopLevelTab) => void;
}

export function StudioHeaderNav({ activeTopTab, onSelectTab }: StudioHeaderNavProps) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openGroup && !mobileOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openGroup, mobileOpen]);

  const select = (tab: TopLevelTab) => {
    setOpenGroup(null);
    setMobileOpen(false);
    onSelectTab(tab);
  };

  const activeItem = TOP_NAV_ITEMS.find((i) => i.id === activeTopTab);

  return (
    <div ref={navRef} className="flex items-center">
      {/* Desktop: clean single-line text nav (Home + 3 grouped dropdowns) */}
      <nav aria-label="Mod workspaces" className="hidden md:flex items-center gap-6">
        <button
          type="button"
          onClick={() => select('overview')}
          aria-current={activeTopTab === 'overview' ? 'page' : undefined}
          className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400 ${
            activeTopTab === 'overview'
              ? 'text-morning-ink dark:text-dusk-ink'
              : 'text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
          }`}
        >
          Home
          {activeTopTab === 'overview' && (
            <span className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-pine-700 dark:bg-emerald-400" />
          )}
        </button>

        {NAV_GROUPS.map((group) => {
          const isGroupActive = group.items.some((i) => i.id === activeTopTab);
          const isOpen = openGroup === group.id;
          return (
            <div key={group.id} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                onClick={() => setOpenGroup((prev) => (prev === group.id ? null : group.id))}
                className={`relative inline-flex items-center gap-1 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400 ${
                  isGroupActive || isOpen
                    ? 'text-morning-ink dark:text-dusk-ink'
                    : 'text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
                }`}
              >
                <span>{group.label}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
                {isGroupActive && (
                  <span className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-pine-700 dark:bg-emerald-400" />
                )}
              </button>

              {isOpen && (
                <div
                  role="menu"
                  aria-label={`${group.label} mods`}
                  className="absolute left-1/2 -translate-x-1/2 mt-3 w-72 rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface shadow-lg py-1.5 z-50"
                >
                  {group.items.map((item) => {
                    const active = activeTopTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => select(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-morning-muted dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink'
                            : 'text-morning-ink dark:text-dusk-ink hover:bg-morning-muted/60 dark:hover:bg-dusk-muted/60'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas flex items-center justify-center shrink-0">
                          <SpecialtyEmblem variant={item.id} size="sm" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold leading-snug truncate">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-morning-sub dark:text-dusk-sub truncate">
                            {item.specialty}
                          </span>
                        </span>
                        {active && (
                          <span className="text-[11px] font-medium text-pine-700 dark:text-emerald-400 shrink-0">
                            Open
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Mobile: single compact menu trigger instead of a 3-row button grid */}
      <div className="md:hidden relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={mobileOpen}
          aria-label="Open mods navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-morning-ink dark:text-dusk-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          {mobileOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
          <span className="max-w-[72px] truncate">
            {activeTopTab === 'overview' ? 'Mods' : (activeItem?.shortLabel ?? 'Mods')}
          </span>
        </button>

        {mobileOpen && (
          <div
            role="menu"
            aria-label="All mod workspaces"
            className="fixed left-3 right-3 top-[70px] max-h-[75vh] overflow-y-auto rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface shadow-xl p-3 space-y-3 z-50"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => select('overview')}
              className={`w-full px-3 py-2.5 rounded-lg flex items-center gap-3 text-left text-sm font-medium transition-colors cursor-pointer ${
                activeTopTab === 'overview'
                  ? 'bg-morning-muted dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink'
                  : 'text-morning-ink dark:text-dusk-ink hover:bg-morning-muted/60 dark:hover:bg-dusk-muted/60'
              }`}
            >
              <SpecialtyEmblem variant="overview" size="sm" />
              <span>Home Overview</span>
            </button>

            {NAV_GROUPS.map((group) => (
              <div key={group.id} className="space-y-1 border-t border-morning-border/70 dark:border-dusk-border/70 pt-2.5">
                <div className="px-2 text-[11px] font-medium text-morning-sub dark:text-dusk-sub">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const active = activeTopTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => select(item.id)}
                      className={`w-full px-2.5 py-2 rounded-lg flex items-center gap-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-morning-muted dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink'
                          : 'text-morning-ink dark:text-dusk-ink hover:bg-morning-muted/60 dark:hover:bg-dusk-muted/60'
                      }`}
                    >
                      <span className="w-7 h-7 rounded-md border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas flex items-center justify-center shrink-0">
                        <SpecialtyEmblem variant={item.id} size="sm" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold truncate">{item.label}</span>
                        <span className="block text-[11px] text-morning-sub dark:text-dusk-sub truncate">
                          {item.specialty}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
