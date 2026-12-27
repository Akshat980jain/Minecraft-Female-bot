import { useEffect, useRef, useState } from 'react';
import { Archive, ChevronDown, Download, GitBranch, Layers } from 'lucide-react';

interface ExportMenuProps {
  onExportVillager: () => void;
  onExportGolem: () => void;
  onExportBuilder: () => void;
  onExportArchitect: () => void;
  onExportWorkforce: () => void;
  onExportRelations: () => void;
  onExportCharter: () => void;
  onExportWorld: () => void;
  onExportWatch: () => void;
  onExportBuilderKit: () => void;
  onExportTrailKit: () => void;
  onExportBundle: () => void;
  onPreviewVillager: () => void;
  onPreviewGolem: () => void;
  onPreviewBuilder: () => void;
  onPreviewArchitect: () => void;
  onPreviewWorkforce: () => void;
  onPreviewRelations: () => void;
  onPreviewCharter: () => void;
  onPreviewWorld: () => void;
  onPreviewWatch: () => void;
  onPreviewBuilderKit: () => void;
  onPreviewTrailKit: () => void;
  onOpenCiGuide: () => void;
  isExportingVillager: boolean;
  isExportingGolem: boolean;
  isExportingBuilder: boolean;
  isExportingArchitect: boolean;
  isExportingWorkforce: boolean;
  isExportingRelations: boolean;
  isExportingCharter: boolean;
  isExportingWorld: boolean;
  isExportingWatch: boolean;
  isExportingBuilderKit: boolean;
  isExportingTrailKit: boolean;
  isExportingBundle: boolean;
}

export function ExportMenu({
  onExportVillager,
  onExportGolem,
  onExportBuilder,
  onExportArchitect,
  onExportWorkforce,
  onExportRelations,
  onExportCharter,
  onExportWorld,
  onExportWatch,
  onExportBuilderKit,
  onExportTrailKit,
  onExportBundle,
  onPreviewVillager,
  onPreviewGolem,
  onPreviewBuilder,
  onPreviewArchitect,
  onPreviewWorkforce,
  onPreviewRelations,
  onPreviewCharter,
  onPreviewWorld,
  onPreviewWatch,
  onPreviewBuilderKit,
  onPreviewTrailKit,
  onOpenCiGuide,
  isExportingVillager,
  isExportingGolem,
  isExportingBuilder,
  isExportingArchitect,
  isExportingWorkforce,
  isExportingRelations,
  isExportingCharter,
  isExportingWorld,
  isExportingWatch,
  isExportingBuilderKit,
  isExportingTrailKit,
  isExportingBundle,
}: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const busy =
    isExportingVillager ||
    isExportingGolem ||
    isExportingBuilder ||
    isExportingArchitect ||
    isExportingWorkforce ||
    isExportingRelations ||
    isExportingCharter ||
    isExportingWorld ||
    isExportingWatch ||
    isExportingBuilderKit ||
    isExportingTrailKit ||
    isExportingBundle;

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
    : busy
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
        className="inline-flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400"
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
          className="absolute right-0 mt-2 w-72 max-h-[80vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg py-1.5 z-50"
        >
          <div className="px-3 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Download standalone mod ZIP
          </div>

          {[
            { busy: isExportingVillager, title: 'Download Villager Mod (.zip)', sub: 'Standalone villagergender mod', fn: onExportVillager },
            { busy: isExportingGolem, title: 'Download Golem Mod (.zip)', sub: 'Standalone golemfamily mod', fn: onExportGolem },
            { busy: isExportingBuilder, title: 'Download Builder Mod (.zip)', sub: 'Standalone builder_villager mod', fn: onExportBuilder },
            { busy: isExportingArchitect, title: 'Download Grand Architect (.zip)', sub: 'Standalone grandarchitect mod', fn: onExportArchitect },
            { busy: isExportingWorkforce, title: 'Download Village Workforce (.zip)', sub: 'Standalone villageworkforce mod', fn: onExportWorkforce },
            { busy: isExportingRelations, title: 'Download Villager Relations (.zip)', sub: 'Standalone villagerrelations mod', fn: onExportRelations },
            { busy: isExportingCharter, title: 'Download Charter Mod (.zip)', sub: 'Standalone villagecharter mod', fn: onExportCharter },
            { busy: isExportingWorld, title: 'Download World Mod (.zip)', sub: 'Standalone villageworld mod', fn: onExportWorld },
            { busy: isExportingWatch, title: 'Download Watch Mod (.zip)', sub: 'Standalone villagewatch mod', fn: onExportWatch },
            { busy: isExportingBuilderKit, title: 'Download Field Kit (.zip)', sub: 'Standalone builderkit mod', fn: onExportBuilderKit },
            { busy: isExportingTrailKit, title: 'Download Trail Kit (.zip)', sub: 'Standalone trailkit mod', fn: onExportTrailKit },
          ].map((item) => (
            <button
              key={item.title}
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={() => handleAction(item.fn)}
              className="w-full px-3 py-2 flex items-start gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
            >
              <Download className="w-4 h-4 mt-0.5 text-pine-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-slate-900 dark:text-slate-100">
                  {item.busy ? 'Building ZIP…' : item.title}
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</span>
              </span>
            </button>
          ))}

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
                {isExportingBundle ? 'Bundling All 11 ZIPs…' : 'Download All 11 Mods (.zip)'}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Eleven separate folders in one archive
              </span>
            </span>
          </button>

          <div className="my-1.5 border-t border-slate-200 dark:border-slate-800" role="separator" />

          <div className="px-3 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Inspect archive contents
          </div>

          {[
            { label: 'Preview Villager ZIP', fn: onPreviewVillager },
            { label: 'Preview Golem ZIP', fn: onPreviewGolem },
            { label: 'Preview Builder ZIP', fn: onPreviewBuilder },
            { label: 'Preview Architect ZIP', fn: onPreviewArchitect },
            { label: 'Preview Workforce ZIP', fn: onPreviewWorkforce },
            { label: 'Preview Relations ZIP', fn: onPreviewRelations },
            { label: 'Preview Charter ZIP', fn: onPreviewCharter },
            { label: 'Preview World ZIP', fn: onPreviewWorld },
            { label: 'Preview Watch ZIP', fn: onPreviewWatch },
            { label: 'Preview Field Kit ZIP', fn: onPreviewBuilderKit },
            { label: 'Preview Trail Kit ZIP', fn: onPreviewTrailKit },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => handleAction(item.fn)}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
            >
              <Archive className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}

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
