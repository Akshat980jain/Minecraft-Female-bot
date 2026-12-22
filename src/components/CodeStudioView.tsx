import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode, FolderOpen, Terminal } from 'lucide-react';
import type { GeneratedFile, JavaTarget, ModConfig, NametagMode, RenderStrategy } from '../types/mod';
import { generateModFiles, MC26_MIGRATION_DIFFS, sanitizeModId } from '../utils/modGenerator';

interface CodeStudioViewProps {
  config: ModConfig;
  onUpdateConfig: (patch: Partial<ModConfig>) => void;
  focusFileName?: string | null;
  onExportZip: () => void;
  isExporting: boolean;
  onOpenBuildGuide: () => void;
}

const CATEGORY_ORDER: { key: GeneratedFile['category']; label: string }[] = [
  { key: 'build', label: 'Gradle & Build' },
  { key: 'config', label: 'Fabric & Mixins Config' },
  { key: 'common', label: 'Common Java' },
  { key: 'mixin', label: 'Mixins (26.2)' },
  { key: 'client', label: 'Client Renderer' },
  { key: 'data', label: 'Data, Names & Lang' },
  { key: 'docs', label: 'Documentation' },
];

export function CodeStudioView({
  config,
  onUpdateConfig,
  focusFileName,
  onExportZip,
  isExporting,
  onOpenBuildGuide,
}: CodeStudioViewProps) {
  const files = useMemo(() => generateModFiles(config), [config]);
  const safeModId = sanitizeModId(config.modId);
  const [selectedName, setSelectedName] = useState<string>(focusFileName || 'VillagerMixin.java');
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'files' | 'migration'>('files');

  useEffect(() => {
    if (focusFileName) {
      setSelectedName(focusFileName);
      setViewMode('files');
    }
  }, [focusFileName]);

  const activeFile = useMemo(() => {
    return (
      files.find((f) => f.name === selectedName) ||
      files.find((f) => f.name === 'VillagerMixin.java') ||
      files[0]
    );
  }, [files, selectedName]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadFile = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Code &amp; Mixin Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Live Minecraft {config.minecraftVersion} Fabric source generator. Edit settings below and export a complete Gradle project ZIP.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={onOpenBuildGuide}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
            Build .JAR Guide
          </button>
          <div className="flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('files')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'files'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Generated Files ({files.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('migration')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'migration'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              26.2 API Migration
            </button>
          </div>
        </div>
      </div>

      {/* Mod Config Form */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">Mod ID</span>
          <input
            type="text"
            value={config.modId}
            onChange={(e) => onUpdateConfig({ modId: e.target.value })}
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          />
        </label>

        <label className="space-y-1 text-xs lg:col-span-2">
          <span className="font-medium text-slate-600 dark:text-slate-400">Java Package</span>
          <input
            type="text"
            value={config.packageName}
            onChange={(e) => onUpdateConfig({ packageName: e.target.value })}
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">Java Target</span>
          <select
            value={config.javaTarget}
            onChange={(e) => onUpdateConfig({ javaTarget: e.target.value as JavaTarget })}
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          >
            <option value="25">Java 25 (MC 26.2 Official)</option>
            <option value="21">Java 21 (Legacy Note)</option>
          </select>
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">Nametag Mode</span>
          <select
            value={config.nametagMode}
            onChange={(e) => onUpdateConfig({ nametagMode: e.target.value as NametagMode })}
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          >
            <option value="hover">On Hover</option>
            <option value="always">Always Visible</option>
            <option value="hidden">Hidden</option>
          </select>
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">Model Strategy</span>
          <select
            value={config.renderStrategy}
            onChange={(e) => onUpdateConfig({ renderStrategy: e.target.value as RenderStrategy })}
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          >
            <option value="humanoid">Humanoid Rig</option>
            <option value="vanilla_converted">Converted Villager</option>
            <option value="vanilla_asis">Vanilla As-Is</option>
          </select>
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">NBT Key</span>
          <input
            type="text"
            value={config.nbtKey}
            onChange={(e) => onUpdateConfig({ nbtKey: e.target.value })}
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">Male Symbol</span>
          <input
            type="text"
            maxLength={4}
            value={config.maleSymbol}
            onChange={(e) => onUpdateConfig({ maleSymbol: e.target.value })}
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">Female Symbol</span>
          <input
            type="text"
            maxLength={4}
            value={config.femaleSymbol}
            onChange={(e) => onUpdateConfig({ femaleSymbol: e.target.value })}
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400">Fabric Loader</span>
          <input
            type="text"
            value={config.fabricLoaderVersion}
            onChange={(e) =>
              onUpdateConfig({ fabricLoaderVersion: e.target.value.trim() || '0.19.5' })
            }
            placeholder="0.19.5"
            className="w-full px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400 flex justify-between">
            <span>Female Weight</span>
            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {config.femaleChance}%
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={config.femaleChance}
            onChange={(e) => onUpdateConfig({ femaleChance: Number(e.target.value) })}
            className="w-full accent-pine-700 mt-2 cursor-pointer"
          />
        </label>

        <div className="flex flex-col justify-end gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={onExportZip}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-pine-700 hover:bg-pine-800 disabled:opacity-60 text-white whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? 'Packaging...' : 'Export ZIP'}
          </button>
        </div>

        <div className="sm:col-span-2 lg:col-span-6 flex flex-col sm:flex-row flex-wrap gap-x-6 gap-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.hideFemaleProfessionOverlays}
              onChange={(e) =>
                onUpdateConfig({ hideFemaleProfessionOverlays: e.target.checked })
              }
              className="rounded border-slate-300 accent-pine-700 cursor-pointer"
            />
            <span>
              Hide profession overlays on females (
              <code className="font-mono text-pine-700 dark:text-emerald-400">
                VillagerProfessionLayerMixin
              </code>
              )
            </span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.includeTestCommand}
              onChange={(e) => onUpdateConfig({ includeTestCommand: e.target.checked })}
              className="rounded border-slate-300 accent-pine-700 cursor-pointer"
            />
            <span>
              Include <code className="font-mono text-pine-700 dark:text-emerald-400">/{safeModId}</code> test command
            </span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.includeBiomeVariants}
              onChange={(e) => onUpdateConfig({ includeBiomeVariants: e.target.checked })}
              className="rounded border-slate-300 accent-pine-700 cursor-pointer"
            />
            <span>Bundle 7 matching biome robe PNGs in ZIP</span>
          </label>

          <label
            className={`flex items-center gap-2 ${
              config.includeBiomeVariants ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
            }`}
          >
            <input
              type="checkbox"
              disabled={!config.includeBiomeVariants}
              checked={config.includeBiomeVariants && config.enableBiomeTextureSwitching}
              onChange={(e) => onUpdateConfig({ enableBiomeTextureSwitching: e.target.checked })}
              className="rounded border-slate-300 accent-pine-700 cursor-pointer disabled:cursor-not-allowed"
            />
            <span>Auto-switch robe by village biome in-game</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.enableCustomNames}
              onChange={(e) => onUpdateConfig({ enableCustomNames: e.target.checked })}
              className="rounded border-slate-300 accent-pine-700 cursor-pointer"
            />
            <span>
              Realistic first names (
              <code className="font-mono text-pine-700 dark:text-emerald-400">
                VillagerGenderNames
              </code>
              )
            </span>
          </label>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableFemaleVoicePitch}
                onChange={(e) => onUpdateConfig({ enableFemaleVoicePitch: e.target.checked })}
                className="rounded border-slate-300 accent-pine-700 cursor-pointer"
              />
              <span>Higher female voice pitch</span>
            </label>
            {config.enableFemaleVoicePitch && (
              <select
                aria-label="Female voice pitch multiplier"
                value={String(config.femaleVoicePitchScale)}
                onChange={(e) =>
                  onUpdateConfig({ femaleVoicePitchScale: Number(e.target.value) })
                }
                className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px] text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <option value="1.12">1.12× subtle</option>
                <option value="1.18">1.18× natural</option>
                <option value="1.25">1.25× bright</option>
              </select>
            )}
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.enableGenderedBreeding}
              onChange={(e) => onUpdateConfig({ enableGenderedBreeding: e.target.checked })}
              className="rounded border-slate-300 accent-pine-700 cursor-pointer"
            />
            <span>
              Male + female breeding check (
              <code className="font-mono text-pine-700 dark:text-emerald-400">
                VillagerBreedingMixin
              </code>
              )
            </span>
          </label>
        </div>
      </div>

      {viewMode === 'files' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* File Tree */}
          <aside className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-4">
            {CATEGORY_ORDER.map((cat) => {
              const catFiles = files.filter((f) => f.category === cat.key);
              if (catFiles.length === 0) return null;
              return (
                <div key={cat.key} className="space-y-1">
                  <div className="flex items-center gap-1.5 px-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </div>
                  <div className="space-y-0.5">
                    {catFiles.map((file) => {
                      const active = file.path === activeFile.path;
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => setSelectedName(file.name)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-md text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-pine-50 dark:bg-emerald-950/50 text-pine-800 dark:text-emerald-300 font-medium'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <FileCode className="w-3.5 h-3.5 shrink-0 opacity-70" />
                          <span className="truncate font-mono">{file.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </aside>

          {/* Code Viewer */}
          <div className="lg:col-span-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-900">
              <div className="min-w-0">
                <div className="text-xs font-mono text-emerald-400 truncate">
                  {activeFile.path}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">{activeFile.description}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Save File
                </button>
              </div>
            </div>

            <pre className="p-4 overflow-x-auto text-xs leading-relaxed font-mono max-h-[600px] overflow-y-auto">
              <code>
                {activeFile.content.split('\n').map((line, idx) => {
                  const trimmed = line.trimStart();
                  let lineClass = 'text-slate-200';
                  if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('#')) {
                    lineClass = 'text-slate-500';
                  } else if (trimmed.startsWith('@')) {
                    lineClass = 'text-amber-300';
                  } else if (trimmed.startsWith('package ') || trimmed.startsWith('import ')) {
                    lineClass = 'text-sky-300';
                  } else if (trimmed.startsWith('public ') || trimmed.startsWith('private ') || trimmed.startsWith('protected ')) {
                    lineClass = 'text-emerald-200';
                  }
                  return (
                    <div key={idx} className="table-row">
                      <span className="table-cell select-none pr-4 text-right text-slate-600 tabular-nums w-8">
                        {idx + 1}
                      </span>
                      <span className={`table-cell whitespace-pre ${lineClass}`}>{line || ' '}</span>
                    </div>
                  );
                })}
              </code>
            </pre>
          </div>
        </div>
      ) : (
        /* MC 26.2 Migration Diff Table */
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Step / Area</th>
                <th className="py-3 px-4">Legacy / Yarn (Pre-26.x)</th>
                <th className="py-3 px-4">Minecraft 26.2 Official</th>
                <th className="py-3 px-4">Why It Changed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MC26_MIGRATION_DIFFS.map((diff) => (
                <tr key={diff.step} className="align-top">
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {diff.step}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-red-700 dark:text-red-400">
                    {diff.legacy}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-pine-700 dark:text-emerald-400">
                    {diff.modern}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs">
                    {diff.reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
