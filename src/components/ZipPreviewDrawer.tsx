import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  FileCode,
  FileText,
  Image as ImageIcon,
  Search,
  Settings2,
  X,
} from 'lucide-react';
import type { ModConfig } from '../types/mod';
import {
  buildModZipManifest,
  formatBytes,
  type ModZipManifest,
  type ZipEntryGroup,
  type ZipManifestEntry,
} from '../utils/zipExporter';

import type { BabyTextureOverrides } from '../utils/babyTextures';

interface ZipPreviewDrawerProps {
  open: boolean;
  onClose: () => void;
  config: ModConfig;
  customTextureUrl?: string | null;
  babyTextureOverrides?: BabyTextureOverrides | null;
  onExportZip: () => void;
  isExporting: boolean;
  title?: string;
  footerNote?: string;
  defaultPngName?: string;
  manifestLoader?: () => Promise<ModZipManifest>;
}

const GROUP_FILTERS: { id: 'all' | ZipEntryGroup; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'java', label: 'Java' },
  { id: 'texture', label: 'PNGs' },
  { id: 'config', label: 'Config' },
  { id: 'docs', label: 'Docs' },
];

function entryIcon(entry: ZipManifestEntry) {
  if (entry.kind === 'png') return ImageIcon;
  if (entry.group === 'java') return FileCode;
  if (entry.group === 'config') return Settings2;
  return FileText;
}

export function ZipPreviewDrawer({
  open,
  onClose,
  config,
  customTextureUrl,
  babyTextureOverrides,
  onExportZip,
  isExporting,
  title = 'Live ZIP Archive Preview',
  footerNote,
  defaultPngName = 'base.png',
  manifestLoader,
}: ZipPreviewDrawerProps) {
  const [manifest, setManifest] = useState<ModZipManifest | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [groupFilter, setGroupFilter] = useState<'all' | ZipEntryGroup>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const load = manifestLoader
      ? manifestLoader()
      : buildModZipManifest(config, customTextureUrl, babyTextureOverrides);

    load
      .then((next) => {
        if (cancelled) return;
        setManifest(next);
        setSelectedPath((prev) => {
          if (prev && next.entries.some((e) => e.path === prev)) return prev;
          return (
            next.entries.find((e) => e.name === defaultPngName)?.path ||
            next.entries.find((e) => e.kind === 'png')?.path ||
            next.entries[0]?.path ||
            null
          );
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to build ZIP preview.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, config, customTextureUrl, babyTextureOverrides, manifestLoader, defaultPngName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredEntries = useMemo(() => {
    if (!manifest) return [];
    const q = searchQuery.trim().toLowerCase();
    return manifest.entries.filter((entry) => {
      if (groupFilter !== 'all' && entry.group !== groupFilter) return false;
      if (!q) return true;
      return (
        entry.path.toLowerCase().includes(q) ||
        entry.name.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q)
      );
    });
  }, [manifest, groupFilter, searchQuery]);

  const activeEntry = useMemo(() => {
    if (!manifest) return null;
    return (
      filteredEntries.find((e) => e.path === selectedPath) ||
      manifest.entries.find((e) => e.path === selectedPath) ||
      filteredEntries[0] ||
      null
    );
  }, [manifest, filteredEntries, selectedPath]);

  const handleCopy = async () => {
    if (!activeEntry?.textContent) return;
    try {
      await navigator.clipboard.writeText(activeEntry.textContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zip-drawer-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close ZIP preview"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 cursor-pointer"
      />

      {/* Slide-over drawer panel */}
      <div className="relative z-10 w-full max-w-4xl h-full bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Archive className="w-4 h-4 text-pine-700 dark:text-emerald-400 shrink-0" />
              <h2
                id="zip-drawer-title"
                className="text-base font-bold text-slate-900 dark:text-slate-50 truncate"
              >
                {title}
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate font-mono">
              {manifest
                ? `${manifest.filename} · ${manifest.fileCount} files (${manifest.javaCount} Java, ${manifest.pngCount} PNG) · ${formatBytes(manifest.totalBytes)} uncompressed`
                : 'Building live archive preview…'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter toolbar */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 overflow-x-auto">
            {GROUP_FILTERS.map((tab) => {
              const active = groupFilter === tab.id;
              const count =
                manifest && tab.id === 'all'
                  ? manifest.fileCount
                  : manifest?.entries.filter((e) => e.group === tab.id).length ?? 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGroupFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter paths or files…"
              aria-label="Filter ZIP entries"
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {loading ? (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-slate-500 dark:text-slate-400">
              {manifestLoader
                ? 'Generating standalone Golem mod files and packaging textures…'
                : 'Generating live Gradle project files and 64×64 biome PNG sheets…'}
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center p-10">
              <div className="max-w-sm text-center space-y-2">
                <p className="text-sm font-medium text-red-700 dark:text-red-400">
                  Failed to generate preview
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{error}</p>
              </div>
            </div>
          ) : (
            <>
              {/* Entry list */}
              <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-2 space-y-0.5 max-h-56 md:max-h-none shrink-0">
                {filteredEntries.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No files match &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : (
                  filteredEntries.map((entry) => {
                    const Icon = entryIcon(entry);
                    const active = activeEntry?.path === entry.path;
                    return (
                      <button
                        key={entry.path}
                        type="button"
                        onClick={() => setSelectedPath(entry.path)}
                        className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-pine-50 dark:bg-emerald-950/50 text-pine-900 dark:text-emerald-200'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-75" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-medium truncate">
                              {entry.name}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                              {formatBytes(entry.sizeBytes)}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                            {entry.path}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Content inspector */}
              <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-slate-950 text-slate-100">
                {activeEntry ? (
                  <>
                    <div className="px-4 py-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between gap-3 shrink-0">
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-emerald-400 truncate">
                          {manifest?.rootName}/{activeEntry.path}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 truncate">
                          {activeEntry.description}
                        </div>
                      </div>
                      {activeEntry.kind === 'text' && (
                        <button
                          type="button"
                          onClick={handleCopy}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 shrink-0 cursor-pointer"
                        >
                          {copied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                      )}
                    </div>

                    {activeEntry.kind === 'png' && activeEntry.previewDataUrl ? (
                      <div className="flex-1 overflow-auto p-6 flex flex-col items-center justify-center gap-5 bg-slate-950">
                        <div
                          className="p-6 rounded-xl border border-slate-800 bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:20px_20px]"
                        >
                          <img
                            src={activeEntry.previewDataUrl}
                            alt={activeEntry.path}
                            className="w-64 h-64 object-contain [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="text-center space-y-1">
                          <div className="text-xs font-mono text-slate-300">
                            {activeEntry.dimensions} · {formatBytes(activeEntry.sizeBytes)} PNG
                          </div>
                          <div className="text-xs text-slate-400 max-w-md">
                            Crisp nearest-neighbor export ready for Fabric resources and Blockbench.
                          </div>
                        </div>

                        {manifest && (
                          <div className="w-full max-w-2xl pt-4 border-t border-slate-800 space-y-2">
                            <div className="text-xs font-medium text-slate-400 text-center">
                              Bundled PNG assets in this ZIP ({manifest.pngCount})
                            </div>
                            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 max-h-48 overflow-y-auto pr-1">
                              {manifest.entries
                                .filter((e) => e.kind === 'png' && e.previewDataUrl)
                                .map((sheet) => {
                                  const isCurr = sheet.path === activeEntry.path;
                                  return (
                                    <button
                                      key={sheet.path}
                                      type="button"
                                      onClick={() => setSelectedPath(sheet.path)}
                                      className={`p-1.5 rounded-lg border text-center cursor-pointer transition-colors ${
                                        isCurr
                                          ? 'border-emerald-500 bg-emerald-950/40'
                                          : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                                      }`}
                                    >
                                      <img
                                        src={sheet.previewDataUrl}
                                        alt={sheet.name}
                                        className="w-full aspect-square object-contain [image-rendering:pixelated]"
                                      />
                                      <div className="text-[10px] font-mono text-slate-300 mt-1 truncate">
                                        {sheet.name.replace('.png', '')}
                                      </div>
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <pre className="flex-1 p-4 overflow-auto text-xs leading-relaxed font-mono">
                        <code>{activeEntry.textContent}</code>
                      </pre>
                    )}
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-400">
                    Select any file on the left to inspect its exact exported contents.
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {footerNote || (
              <>
                Matches the downloaded ZIP byte-for-byte — including generated 64×64 PNGs and{' '}
                <span className="font-mono">.github/workflows/build.yml</span>.
              </>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isExporting || loading}
              onClick={onExportZip}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 disabled:opacity-60 text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Packaging…' : 'Download Mod ZIP'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
