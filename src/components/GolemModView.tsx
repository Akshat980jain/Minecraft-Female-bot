import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  FileCode,
  Layers,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type {
  GolemFeatureCategoryId,
  GolemFemaleResolution,
  GolemModConfig,
  GolemSubTab,
} from '../types/golemMod';
import type { TargetMcVersion } from '../types/mod';
import {
  countEnabledGolemFeatures,
  GOLEM_FEATURE_CATALOG,
  GOLEM_FEATURE_CATEGORIES,
  GOLEM_TEXTURE_META,
  GOLEM_TEXTURE_URLS,
  KNOWN_FLAWS_AND_FIXES,
  RECOMMENDED_BUILD_ORDER,
} from '../utils/golemConfigDefaults';
import { MC_VERSION_PROFILES } from '../utils/modConfigDefaults';
import { generateGolemModFiles, sanitizeGolemModId } from '../utils/golemModGenerator';
import {
  buildConvertedBabyGolemCanvas,
  buildConvertedFemaleGolemCanvas,
  resolveFemaleScale,
} from '../utils/golemUvConverter';
import { GolemSimulatorPanel } from './GolemSimulatorPanel';
import { GolemViewer3D } from './GolemViewer3D';

interface GolemModViewProps {
  config: GolemModConfig;
  onUpdateConfig: (patch: Partial<GolemModConfig>) => void;
  onOpenZipPreview: () => void;
  onExportZip: () => void;
  isExporting: boolean;
  onExportBundle?: () => void;
  isExportingBundle?: boolean;
  darkMode: boolean;
}

const SUB_TABS: { id: GolemSubTab; label: string }[] = [
  { id: 'overview', label: 'Overview & Textures' },
  { id: 'features', label: 'Features' },
  { id: 'code', label: 'Code & Files' },
  { id: 'simulator', label: 'Simulator' },
];

const RESOLUTION_OPTIONS: { value: GolemFemaleResolution; label: string }[] = [
  { value: '256', label: '256×256 (Recommended · Vanilla UV Fixed)' },
  { value: '512', label: '512×512 (Sharp Vanilla UV)' },
  { value: 'original', label: '512×512 Max (Auto-Converted Vanilla UV)' },
  { value: '128', label: '128×128 (Compact Vanilla UV)' },
];

export function GolemModView({
  config,
  onUpdateConfig,
  onOpenZipPreview,
  onExportZip,
  isExporting,
  onExportBundle,
  isExportingBundle = false,
  darkMode,
}: GolemModViewProps) {
  const [subTab, setSubTab] = useState<GolemSubTab>('overview');
  const [featureFilter, setFeatureFilter] = useState<'all' | GolemFeatureCategoryId>('all');
  const [featureQuery, setFeatureQuery] = useState('');
  const [selectedFilePath, setSelectedFilePath] = useState<string>('build.gradle');
  const [copied, setCopied] = useState(false);
  const [focusVariant, setFocusVariant] = useState<'all' | 'male' | 'female' | 'baby'>('all');
  const [cameraPreset, setCameraPreset] = useState<'threeQuarter' | 'front' | 'back' | 'closeup'>('threeQuarter');
  const [showNametags, setShowNametags] = useState(true);
  const [convertedUrls, setConvertedUrls] = useState<{ female?: string; baby?: string }>({});

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      buildConvertedFemaleGolemCanvas(GOLEM_TEXTURE_URLS.female, config.femaleTextureExportSize),
      buildConvertedBabyGolemCanvas(GOLEM_TEXTURE_URLS.baby, 1),
    ])
      .then(([femaleRes, babyRes]) => {
        if (!cancelled) {
          setConvertedUrls({ female: femaleRes.dataUrl, baby: babyRes.dataUrl });
        }
      })
      .catch(() => {
        // Fallback to raw source URLs if conversion fails in restricted canvas environments
      });
    return () => {
      cancelled = true;
    };
  }, [config.femaleTextureExportSize]);

  const counts = useMemo(() => countEnabledGolemFeatures(config), [config]);
  const generatedFiles = useMemo(() => generateGolemModFiles(config), [config]);
  const modId = sanitizeGolemModId(config.modId);
  const femaleOutPx = 128 * resolveFemaleScale(config.femaleTextureExportSize);

  const filteredFeatures = useMemo(() => {
    const q = featureQuery.trim().toLowerCase();
    return GOLEM_FEATURE_CATALOG.filter((item) => {
      if (featureFilter !== 'all' && item.category !== featureFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.outputHint.toLowerCase().includes(q)
      );
    });
  }, [featureFilter, featureQuery]);

  const activeFile =
    generatedFiles.find((f) => f.path === selectedFilePath) ?? generatedFiles[0];

  const handleSelectMcVersion = (version: TargetMcVersion) => {
    const profile = MC_VERSION_PROFILES[version];
    onUpdateConfig({
      targetMcVersion: version,
      minecraftVersion: profile.minecraftVersion,
      fabricLoaderVersion: profile.fabricLoaderVersion,
      fabricApiVersion: profile.fabricApiVersion,
      loomVersion: profile.loomVersion,
      javaTarget: profile.javaTarget,
    });
  };

  const handleCopyCode = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  return (
    <div className="space-y-6">
      {/* Standalone Golem Mod Header Banner */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {config.modName}
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-mono rounded border border-pine-600/40 bg-pine-50 dark:bg-emerald-950/50 text-pine-800 dark:text-emerald-300">
              Separate ZIP · {modId}-fabric-{config.minecraftVersion}.zip
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Standalone Fabric mod featuring Male, Female &amp; Baby Iron Golems, poppy breeding, on-demand Golem Village, and Builder Villagers — completely independent from Villager Gender.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onOpenZipPreview}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5" />
            Preview Golem ZIP
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={onExportZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 disabled:opacity-60 text-white transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? 'Building Golem ZIP…' : 'Download Golem ZIP'}
          </button>
          {onExportBundle && (
            <button
              type="button"
              disabled={isExportingBundle}
              onClick={onExportBundle}
              title="Download Villager Gender and Golem Family together in one ZIP as two separate folders"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-pine-600/40 dark:border-emerald-700/60 bg-pine-50 dark:bg-emerald-950/40 text-pine-800 dark:text-emerald-300 hover:bg-pine-100 dark:hover:bg-emerald-950/70 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              {isExportingBundle ? 'Bundling Both…' : 'Download Both ZIP'}
            </button>
          )}
        </div>
      </section>

      {/* Sub-tab bar */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        <div className="flex items-center gap-1" role="tablist" aria-label="Golem mod sections">
          {SUB_TABS.map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-pine-700 dark:border-emerald-400 text-pine-700 dark:text-emerald-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
                {tab.id === 'features' ? ` (${counts.enabled}/${counts.total})` : ''}
                {tab.id === 'code' ? ` (${generatedFiles.length})` : ''}
              </button>
            );
          })}
        </div>
        <div className="hidden sm:block text-xs font-mono text-slate-500 dark:text-slate-400 pb-2 shrink-0">
          MC {config.minecraftVersion} · Loader ≥{config.fabricLoaderVersion} · Java {config.javaTarget}
        </div>
      </div>

      {/* Sub-tab 1: Overview & Textures */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Interactive 3D Family Overview (matching Villager Gender Overview) */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  3D Family Overview — Male, Female &amp; Baby Iron Golems
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Live 1:1 Three.js preview mapped to exact vanilla Iron Golem UV — Male stays 128×128, while Female &amp; Baby are auto-converted to 100% opaque vanilla UV with prominent flower crown, ruby eyes, lashes, blush, and blossom vines.
                </p>
              </div>
              <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 text-xs shrink-0">
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5">
                  {(
                    [
                      ['all', 'All Trio'],
                      ['male', 'Male'],
                      ['female', 'Female'],
                      ['baby', 'Baby'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFocusVariant(id)}
                      className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                        focusVariant === id
                          ? 'bg-pine-700 text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5">
                  {(
                    [
                      ['threeQuarter', '3/4'],
                      ['front', 'Front'],
                      ['back', 'Back'],
                      ['closeup', 'Close'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCameraPreset(id)}
                      className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                        cameraPreset === id
                          ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer pl-1">
                  <input
                    type="checkbox"
                    checked={showNametags}
                    onChange={(e) => setShowNametags(e.target.checked)}
                    className="accent-pine-700"
                  />
                  Tags
                </label>
              </div>
            </div>

            <GolemViewer3D
              focusVariant={focusVariant}
              cameraPreset={cameraPreset}
              showNametags={showNametags}
              darkMode={darkMode}
              heightClass="h-[380px] sm:h-[420px]"
            />
          </section>

          {/* 3 Uploaded Golem Textures */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Bundled Golem Textures (Male, Female &amp; Baby)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Male ships at exact 128×128, while Female &amp; Baby are auto-converted to 100% opaque vanilla Iron Golem UV inside <span className="font-mono">assets/{modId}/textures/entity/iron_golem/</span> — fixing scrambled legs and missing head tops in-game.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 shrink-0">
                <span>Female export:</span>
                <select
                  value={config.femaleTextureExportSize}
                  onChange={(e) =>
                    onUpdateConfig({
                      femaleTextureExportSize: e.target.value as GolemFemaleResolution,
                    })
                  }
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {RESOLUTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['male', 'female', 'baby'] as const).map((variant) => {
                const meta = GOLEM_TEXTURE_META[variant];
                const previewSrc =
                  variant === 'female'
                    ? convertedUrls.female ?? GOLEM_TEXTURE_URLS.female
                    : variant === 'baby'
                      ? convertedUrls.baby ?? GOLEM_TEXTURE_URLS.baby
                      : GOLEM_TEXTURE_URLS.male;
                const displayDims =
                  variant === 'female'
                    ? `${femaleOutPx}×${femaleOutPx} px (auto-converted)`
                    : meta.dimensions;
                return (
                  <div
                    key={variant}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3"
                  >
                    <div className="aspect-square rounded-lg border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:16px_16px] flex items-center justify-center p-4">
                      <img
                        src={previewSrc}
                        alt={meta.label}
                        className="w-full h-full object-contain [image-rendering:pixelated]"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {meta.label}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {displayDims}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{meta.note}</p>
                      <div className="text-[11px] font-mono text-pine-700 dark:text-emerald-400 truncate">
                        {meta.targetPath}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Standalone Project Settings & Tuning */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Standalone Project Metadata &amp; Fabric Target
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Mod ID</span>
                  <input
                    type="text"
                    value={config.modId}
                    onChange={(e) => onUpdateConfig({ modId: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Mod Name</span>
                  <input
                    type="text"
                    value={config.modName}
                    onChange={(e) => onUpdateConfig({ modName: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Java Package</span>
                  <input
                    type="text"
                    value={config.packageName}
                    onChange={(e) => onUpdateConfig({ packageName: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Minecraft Version</span>
                  <select
                    value={config.targetMcVersion}
                    onChange={(e) => handleSelectMcVersion(e.target.value as TargetMcVersion)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {(['26.2', '1.21.5', '1.21.4'] as TargetMcVersion[]).map((v) => (
                      <option key={v} value={v}>
                        {MC_VERSION_PROFILES[v].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Fabric Loader</span>
                  <input
                    type="text"
                    value={config.fabricLoaderVersion}
                    onChange={(e) => onUpdateConfig({ fabricLoaderVersion: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Defaults to Fabric Loader <span className="font-mono">0.19.5</span> so it launches cleanly on your installed Minecraft 26.2 launcher (editable to <span className="font-mono">0.20.1</span> if you upgrade).
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Gameplay &amp; Economy Tuning
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-300">Female Spawn Chance</span>
                    <span className="font-mono">{config.femaleChance}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={config.femaleChance}
                    onChange={(e) => onUpdateConfig({ femaleChance: Number(e.target.value) })}
                    className="w-full accent-pine-700"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-300">Iron Cost per Birth</span>
                    <span className="font-mono">{config.ironCostPerBirth}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={64}
                    value={config.ironCostPerBirth}
                    onChange={(e) => onUpdateConfig({ ironCostPerBirth: Number(e.target.value) })}
                    className="w-full accent-pine-700"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-300">Max Builder Range</span>
                    <span className="font-mono">{config.maxBuildRange} blk</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={64}
                    value={config.maxBuildRange}
                    onChange={(e) => onUpdateConfig({ maxBuildRange: Number(e.target.value) })}
                    className="w-full accent-pine-700"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-300">Golem Village Threshold</span>
                    <span className="font-mono">{config.golemVillageThreshold}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={20}
                    value={config.golemVillageThreshold}
                    onChange={(e) => onUpdateConfig({ golemVillageThreshold: Number(e.target.value) })}
                    className="w-full accent-pine-700"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-300">Pregnancy Ticks</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {Math.round(config.pregnancyDurationTicks / 20)}s (
                      {(config.pregnancyDurationTicks / 1200).toFixed(
                        config.pregnancyDurationTicks % 1200 === 0 ? 0 : 1,
                      )}{' '}
                      min)
                    </span>
                  </div>
                  <input
                    type="number"
                    min={200}
                    step={200}
                    value={config.pregnancyDurationTicks}
                    onChange={(e) =>
                      onUpdateConfig({ pregnancyDurationTicks: Math.max(200, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-1.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-700 dark:text-slate-300">Builder Blocks / Tick</span>
                  <input
                    type="number"
                    min={1}
                    max={32}
                    value={config.blocksPerTick}
                    onChange={(e) =>
                      onUpdateConfig({ blocksPerTick: Math.max(1, Math.min(32, Number(e.target.value))) })
                    }
                    className="w-full px-3 py-1.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* 8 Known Flaws & Fixes + 11-Step Build Order */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-pine-700 dark:text-emerald-400" />
                8 Known Flaws &amp; Fixes (Built Into Generated Code)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">#</th>
                      <th className="py-2 pr-3 font-medium">Flaw Identified</th>
                      <th className="py-2 font-medium">Fix Adopted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {KNOWN_FLAWS_AND_FIXES.map((item) => (
                      <tr key={item.number}>
                        <td className="py-2 pr-3 font-mono text-slate-500">{item.number}</td>
                        <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">{item.flaw}</td>
                        <td className="py-2 text-pine-800 dark:text-emerald-300">{item.fix}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recommended Build Order
              </h2>
              <ol className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {RECOMMENDED_BUILD_ORDER.map((step, idx) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="font-mono text-slate-400 w-5 shrink-0">{idx + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      )}

      {/* Sub-tab 2: Features */}
      {subTab === 'features' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setFeatureFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                  featureFilter === 'all'
                    ? 'bg-pine-700 text-white border-pine-700'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                All ({GOLEM_FEATURE_CATALOG.length})
              </button>
              {GOLEM_FEATURE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFeatureFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                    featureFilter === cat.id
                      ? 'bg-pine-700 text-white border-pine-700'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-60 shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={featureQuery}
                onChange={(e) => setFeatureQuery(e.target.value)}
                placeholder="Search golem features…"
                aria-label="Search golem mod features"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredFeatures.map((item) => {
              const enabled = config[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onUpdateConfig({ [item.key]: !enabled })}
                  className={`text-left rounded-xl border p-4 space-y-2 transition-colors cursor-pointer ${
                    enabled
                      ? 'border-pine-600/50 dark:border-emerald-500/40 bg-white dark:bg-slate-900'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                      {item.deferredV2 && (
                        <span className="ml-1.5 text-[10px] font-mono text-amber-700 dark:text-amber-400">
                          v2
                        </span>
                      )}
                    </span>
                    <span
                      className={`text-[11px] font-mono shrink-0 ${
                        enabled ? 'text-pine-700 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {enabled ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{item.description}</p>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {item.outputHint}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-tab 3: Code & Files */}
      {subTab === 'code' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col lg:flex-row min-h-[540px]">
          <div className="w-full lg:w-80 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-y-auto max-h-64 lg:max-h-[600px] p-2 space-y-0.5 shrink-0">
            {generatedFiles.map((file) => {
              const active = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedFilePath(file.path)}
                  className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg text-left cursor-pointer ${
                    active
                      ? 'bg-pine-50 dark:bg-emerald-950/50 text-pine-900 dark:text-emerald-200'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-70" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-mono font-medium truncate">{file.name}</div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {file.path}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-w-0 flex flex-col bg-slate-950 text-slate-100">
            {activeFile && (
              <>
                <div className="px-4 py-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-emerald-400 truncate">
                      {activeFile.path}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{activeFile.description}</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 shrink-0 cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="flex-1 p-4 overflow-auto text-xs leading-relaxed font-mono max-h-[540px]">
                  <code>{activeFile.content}</code>
                </pre>
              </>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 4: Interactive Simulator */}
      {subTab === 'simulator' && <GolemSimulatorPanel config={config} />}
    </div>
  );
}
