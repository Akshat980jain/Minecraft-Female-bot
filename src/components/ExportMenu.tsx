import { useEffect, useRef, useState } from 'react';
import { Archive, ChevronDown, Download, GitBranch, Layers } from 'lucide-react';

interface ExportMenuProps {
  onExportVillager: () => void;
  onExportGolem: () => void;
  onExportBuilder: () => void;
  onExportBundle: () => void;
  onPreviewVillager: () => void;
  onPreviewGolem: () => void;
  onPreviewBuilder: () => void;
  onOpenCiGuide: () => void;
  isExportingVillager: boolean;
  isExportingGolem: boolean;
  isExportingBuilder: boolean;
  isExportingBundle: boolean;
}

export function ExportMenu({
  onExportVillager,
  onExportGolem,
  onExportBuilder,
  onExportBundle,
  onPreviewVillager,
  onPreviewGolem,
  onPreviewBuilder,
  onOpenCiGuide,
  isExportingVillager,
  isExportingGolem,
  isExportingBuilder,
  isExportingBundle,
}: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const busy = isExportingVillager || isExportingGolem || isExportingBuilder || isExportingBundle;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleAction = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  const triggerLabel = isExportingBundle
    ? 'Bundling…'
    : isExportingVillager || isExportingGolem || isExportingBuilder
      ? 'Building ZIP…'
      : 'Export';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{triggerLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Export and preview options"
          className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg py-1.5 z-50"
        >
          <div className="px-3 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Download standalone mod ZIP
          </div>

          <button
            type="button"
            role="menuitem"
            disabled={busy}
            onClick={() => handleAction(onExportVillager)}
            className="w-full px-3 py-2 flex items-start gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
          >
            <Download className="w-4 h-4 mt-0.5 text-pine-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-medium text-slate-900 dark:text-slate-100">
                {isExportingVillager ? 'Building Villager ZIP…' : 'Download Villager Mod (.zip)'}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Standalone villagergender mod
              </span>
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={busy}
            onClick={() => handleAction(onExportGolem)}
            className="w-full px-3 py-2 flex items-start gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
          >
            <Download className="w-4 h-4 mt-0.5 text-pine-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-medium text-slate-900 dark:text-slate-100">
                {isExportingGolem ? 'Building Golem ZIP…' : 'Download Golem Mod (.zip)'}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Standalone golemfamily mod
              </span>
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={busy}
            onClick={() => handleAction(onExportBuilder)}
            className="w-full px-3 py-2 flex items-start gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
          >
            <Download className="w-4 h-4 mt-0.5 text-pine-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-medium text-slate-900 dark:text-slate-100">
                {isExportingBuilder ? 'Building Builder ZIP…' : 'Download Builder Mod (.zip)'}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Standalone builder_villager mod
              </span>
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={busy}
            onClick={() => handleAction(onExportBundle)}
            className="w-full px-3 py-2 flex items-start gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
          >
            <Layers className="w-4 h-4 mt-0.5 text-pine-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-medium text-slate-900 dark:text-slate-100">
                {isExportingBundle ? 'Bundling All 3 ZIPs…' : 'Download All 3 Mods (.zip)'}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Three separate folders in one archive
              </span>
            </span>
          </button>

          <div className="my-1.5 border-t border-slate-200 dark:border-slate-800" role="separator" />

          <div className="px-3 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Inspect archive contents
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(onPreviewVillager)}
            className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
          >
            <Archive className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span>Preview Villager ZIP</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(onPreviewGolem)}
            className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
          >
            <Archive className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span>Preview Golem ZIP</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(onPreviewBuilder)}
            className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
          >
            <Archive className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span>Preview Builder ZIP</span>
          </button>

          <div className="my-1.5 border-t border-slate-200 dark:border-slate-800" role="separator" />

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(onOpenCiGuide)}
            className="w-full px-3 py-2 flex items-start gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
          >
            <GitBranch className="w-4 h-4 mt-0.5 text-pine-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-medium text-slate-900 dark:text-slate-100">
                GitHub CI &amp; Release Guide
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Push commands &amp; workflow YAML
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
