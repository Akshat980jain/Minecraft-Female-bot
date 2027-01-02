import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Compass,
  Copy,
  Download,
  FileCode,
  Flame,
  Hammer,
  Layers,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Wand2,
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
import {
  computeGolemStats,
  getGolemOre,
  getGolemSize,
  GOLEM_ORES,
  GOLEM_SIZES,
  type GolemOreId,
  type GolemSizeId,
} from '../utils/golemVariants';
import {
  ALL_GOLEM_SPAWN_EGGS,
  createGolemSpawnEggCanvas,
  getGolemOrePower,
  getGolemSpawnEggId,
  getGolemSpawnEggLabel,
  GOLEM_EGG_TIERS,
  type GolemEggGender,
  type GolemEggTier,
} from '../utils/golemSpawnEggs';
import {
  GOLEM_ALLOYS,
  GOLEM_COMMAND_BATON_ID,
  GOLEM_JOB_ROLES,
} from '../utils/golemAlloysAndJobs';
import { GolemEggGalleryModal } from './GolemEggGalleryModal';
import { GolemSimulatorPanel } from './GolemSimulatorPanel';
import { GolemViewer3D } from './GolemViewer3D';
import { ModSpaceHeader } from './ModSpaceHeader';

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
  const [selectedSize, setSelectedSize] = useState<GolemSizeId>('regular');
  const [selectedOre, setSelectedOre] = useState<GolemOreId>('iron');
  const [cameraPreset, setCameraPreset] = useState<'threeQuarter' | 'front' | 'back' | 'closeup'>('threeQuarter');
  const [showNametags, setShowNametags] = useState(true);
  const [cmdCopied, setCmdCopied] = useState(false);
  const [copiedBuildCmd, setCopiedBuildCmd] = useState<string | null>(null);
  const [eggGender, setEggGender] = useState<GolemEggGender>('random');
  const [isEggGalleryOpen, setIsEggGalleryOpen] = useState(false);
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
  const activeSize = getGolemSize(selectedSize);
  const activeOre = getGolemOre(selectedOre);
  const activeOrePower = getGolemOrePower(selectedOre);
  const activeStats = computeGolemStats(selectedOre, selectedSize, 'ADULT', 'MALE');
  const spawnCmd = `/${modId} spawn ${activeOre.id} ${activeSize.id}`;
  const activeOreEggUrls = useMemo<Partial<Record<GolemEggTier, string>>>(() => {
    if (typeof document === 'undefined') return {};
    const map: Partial<Record<GolemEggTier, string>> = {};
    for (const tier of GOLEM_EGG_TIERS) {
      try {
        map[tier.id] = createGolemSpawnEggCanvas(selectedOre, tier.id, eggGender).toDataURL('image/png');
      } catch {
        // Ignore canvas errors in restricted contexts
      }
    }
    return map;
  }, [selectedOre, eggGender]);

  const handleCopySpawnCmd = async () => {
    try {
      await navigator.clipboard.writeText(spawnCmd);
      setCmdCopied(true);
      window.setTimeout(() => setCmdCopied(false), 1400);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const handleCopyBuildCmd = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedBuildCmd(cmd);
      window.setTimeout(() => setCopiedBuildCmd((prev) => (prev === cmd ? null : prev)), 1400);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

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
      {/* Standalone Golem Family Header matching top square specialty tile */}
      <ModSpaceHeader
        variant="golem"
        title={config.modName}
        subtitle="Standalone Fabric mod featuring Male, Female & Baby Iron Golems, poppy breeding, on-demand Golem Village, and smooth vanilla-UV textures — completely independent from Villager Gender."
        metadata={`${modId} · MC ${config.minecraftVersion} · Fabric ≥${config.fabricLoaderVersion} · Separate ZIP`}
        actions={
          <>
            <button
              type="button"
              onClick={onOpenZipPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              Preview Golem ZIP
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={onExportZip}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-pine-700 hover:bg-pine-800 disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Building Golem ZIP…' : 'Download Golem ZIP'}
            </button>
            {onExportBundle && (
              <button
                type="button"
                disabled={isExportingBundle}
                onClick={onExportBundle}
                title="Download Villager Gender, Golem Family, and Builder Villager together in one ZIP as three separate folders"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                {isExportingBundle ? 'Bundling All 3…' : 'Download All 3 ZIP'}
              </button>
            )}
          </>
        }
      />

      {/* Sub-tab bar */}
      <div className="flex items-center justify-between gap-4 border-b border-morning-border dark:border-dusk-border overflow-x-auto">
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
                className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-pine-700 dark:border-emerald-400 text-pine-700 dark:text-emerald-400'
                    : 'border-transparent text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
                }`}
              >
                {tab.label}
                {tab.id === 'features' ? ` (${counts.enabled}/${counts.total})` : ''}
                {tab.id === 'code' ? ` (${generatedFiles.length})` : ''}
              </button>
            );
          })}
        </div>
        <div className="hidden sm:block text-xs font-mono text-morning-sub dark:text-dusk-sub pb-2 shrink-0">
          MC {config.minecraftVersion} · Loader ≥{config.fabricLoaderVersion} · Java {config.javaTarget}
        </div>
      </div>

      {/* Sub-tab 1: Overview & Textures */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Interactive 3D Family Overview (matching Golden-Hour Studio) */}
          <section className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-morning-ink dark:text-dusk-ink">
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

            <div className="space-y-2.5 pt-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 w-12 shrink-0">
                  Size
                </span>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Golem size tier">
                  {GOLEM_SIZES.map((sz) => {
                    const active = selectedSize === sz.id;
                    return (
                      <button
                        key={sz.id}
                        type="button"
                        data-testid={`golem-size-${sz.id}`}
                        onClick={() => setSelectedSize(sz.id)}
                        className={`px-2.5 py-1 text-xs rounded-lg border font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-pine-700 dark:border-emerald-400 bg-pine-700 dark:bg-emerald-500 text-white dark:text-slate-950'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {sz.label} <span className="font-mono text-[10px] opacity-80">{sz.renderScale.toFixed(2)}× · {sz.oreBlocks} blk</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 w-12 pt-1.5 shrink-0">
                  Ore
                </span>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Golem ore material">
                  {GOLEM_ORES.map((ore) => {
                    const active = selectedOre === ore.id;
                    return (
                      <button
                        key={ore.id}
                        type="button"
                        data-testid={`golem-ore-${ore.id}`}
                        onClick={() => setSelectedOre(ore.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-pine-700 dark:border-emerald-400 bg-pine-50 dark:bg-emerald-950/50 text-pine-900 dark:text-emerald-200 ring-1 ring-pine-600/40 dark:ring-emerald-400/40'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] border border-black/25 shrink-0"
                          style={{ backgroundColor: ore.swatchHex }}
                        />
                        {ore.label}
                        {ore.isAlloy && (
                          <span className="text-[9px] font-semibold uppercase tracking-wide px-1 py-0.2 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-800/80">
                            Alloy
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <GolemViewer3D
              focusVariant={focusVariant}
              sizeVariant={selectedSize}
              oreVariant={selectedOre}
              cameraPreset={cameraPreset}
              showNametags={showNametags}
              darkMode={darkMode}
              heightClass="h-[380px] sm:h-[420px]"
            />

            {/* Build Pattern Grid + Live Stats Readout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 flex items-center gap-4">
                <div
                  className="shrink-0 flex flex-col gap-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  aria-label={`${activeSize.label} ${activeOre.label} build shape`}
                >
                  {activeSize.patternRows.map((row, ri) => (
                    <div key={ri} className="flex gap-1 justify-center">
                      {row.split('').map((cell, ci) => {
                        if (cell === 'P') {
                          return (
                            <div
                              key={ci}
                              title="Carved Pumpkin (place last)"
                              className="w-7 h-7 rounded-[4px] border-2 border-amber-700 bg-amber-500 flex items-center justify-center text-[10px] font-bold text-amber-950 shadow-inner"
                            >
                              P
                            </div>
                          );
                        }
                        if (cell === 'O') {
                          return (
                            <div
                              key={ci}
                              title={activeOre.blockLabel}
                              className="w-7 h-7 rounded-[4px] border border-black/30 shadow-inner flex items-center justify-center text-[9px] font-mono font-bold text-black/60"
                              style={{ backgroundColor: activeOre.swatchHex }}
                            />
                          );
                        }
                        return <div key={ci} className="w-7 h-7" />;
                      })}
                    </div>
                  ))}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {activeSize.label} {activeOre.label} Blueprint
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {activeSize.summary}
                  </p>
                  <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    Place Carved Pumpkin (P) last · {activeSize.oreBlocks}× {activeOre.blockLabel}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeSize.clearanceNote}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {activeOre.role}
                    </span>
                    {activeOre.fireImmune && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
                        <Flame className="w-3 h-3" />
                        Fireproof
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySpawnCmd}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {cmdCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    {spawnCmd}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  {[
                    ['Adult HP', String(activeStats.maxHealth)],
                    ['Attack', String(activeStats.attackDamage)],
                    ['Speed', activeStats.moveSpeed.toFixed(2)],
                    ['Armor', String(activeStats.armor)],
                    ['KB Resist', `${Math.round(activeStats.knockbackResist * 100)}%`],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-2"
                    >
                      <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {label}
                      </div>
                      <div className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                        {value}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                  <span>{activeOre.ability}</span>
                  <span className="font-mono text-pine-700 dark:text-emerald-400">
                    Repair: {activeOre.repairLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Baby 1-Block Ore Build + Permanent Golem Builds */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
              <div className="lg:col-span-5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex items-center gap-4">
                <div
                  className="shrink-0 flex flex-col gap-1 p-2.5 rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-white dark:bg-slate-900"
                  aria-label={`Baby ${activeOre.label} 1-block build shape`}
                >
                  <div className="flex gap-1 justify-center">
                    <div
                      title="Carved Pumpkin (place last)"
                      className="w-7 h-7 rounded-[4px] border-2 border-amber-700 bg-amber-500 flex items-center justify-center text-[10px] font-bold text-amber-950 shadow-inner"
                    >
                      P
                    </div>
                  </div>
                  <div className="flex gap-1 justify-center">
                    <div
                      title={`1× ${activeOre.blockLabel}`}
                      className="w-7 h-7 rounded-[4px] border border-black/30 shadow-inner flex items-center justify-center text-[9px] font-mono font-bold text-black/60"
                      style={{ backgroundColor: activeOre.swatchHex }}
                    >
                      O
                    </div>
                  </div>
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Baby {activeOre.label} Build (1 Block)
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Stack 1 Carved Pumpkin directly on top of 1× {activeOre.blockLabel} to summon a matching Baby {activeOre.label} Golem (<span className="font-mono">matchBaby</span>).
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyBuildCmd(`/${modId} spawn ${activeOre.id} ${activeSize.id} baby`)}
                    className="inline-flex items-center gap-1.5 mt-1 px-2 py-1 rounded-md border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-[10px] font-mono text-slate-800 dark:text-slate-200 hover:bg-amber-100/70 dark:hover:bg-amber-950/50 cursor-pointer"
                  >
                    {copiedBuildCmd === `/${modId} spawn ${activeOre.id} ${activeSize.id} baby` ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    /{modId} spawn {activeOre.id} {activeSize.id} baby
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Golem Builds (Statues, Summon Rigs &amp; Foundry Pads)
                  </span>
                  <span className="text-[10px] font-medium text-pine-700 dark:text-emerald-400">
                    Included in standalone &amp; combined suite ZIP
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    {
                      label: 'Regular Monument',
                      cmd: `/${modId} build statue ${activeOre.id} regular`,
                    },
                    {
                      label: 'Colossal Monument',
                      cmd: `/${modId} build statue ${activeOre.id} large`,
                    },
                    {
                      label: 'Baby Summon Rig',
                      cmd: `/${modId} build rig baby ${activeOre.id}`,
                    },
                    {
                      label: '9×9 Foundry Pad',
                      cmd: `/${modId} build pad ${activeOre.id}`,
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleCopyBuildCmd(item.cmd)}
                      className="flex flex-col items-start gap-0.5 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-pine-500/60 dark:hover:border-emerald-500/60 text-left cursor-pointer transition-colors"
                    >
                      <span className="flex w-full items-center justify-between gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                        {item.label}
                        {copiedBuildCmd === item.cmd ? (
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        ) : (
                          <Copy className="w-3 h-3 text-slate-400 shrink-0" />
                        )}
                      </span>
                      <span className="text-[10px] font-mono text-slate-900 dark:text-slate-100 truncate w-full">
                        {item.cmd}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  All 39 ore &amp; alloy variant textures (Male, Female &amp; Baby), the 1-block Baby build, and <span className="font-mono">GolemBuildPlacer</span> ship inside both the individual <span className="font-mono">{modId}</span> ZIP and the All-in-One Suite bundle.
                </p>
              </div>
            </div>

            {/* Spawn Eggs (210 Total: 70 Core + 70 Male + 70 Female · Survival Recipes & Ore Powers) */}
            <div
              data-testid="golem-spawn-eggs-card"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {activeOre.label} Golem Spawn Eggs ({ALL_GOLEM_SPAWN_EGGS.length} Total · Survival Craftable)
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                      <Sparkles className="w-3 h-3" />
                      {activeOrePower.title} · {activeOrePower.particles}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    70 Core eggs sit in <span className="font-semibold text-slate-800 dark:text-slate-200">Golem Family</span> &amp; <span className="font-semibold text-slate-800 dark:text-slate-200">Spawn Eggs</span> · 140 separate Male &amp; Female eggs live in <span className="font-semibold text-slate-800 dark:text-slate-200">Golem Family · M/F Eggs</span>. Craft Male (+ Blue Dye) or Female (+ Pink Dye) in Survival.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px]">
                    {(
                      [
                        ['random', 'Core'],
                        ['male', '♂ Male'],
                        ['female', '♀ Female'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        data-testid={`golem-egg-gender-${id}`}
                        onClick={() => setEggGender(id)}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                          eggGender === id
                            ? 'bg-pine-700 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    data-testid="open-egg-gallery-btn"
                    onClick={() => setIsEggGalleryOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-pine-600 dark:border-emerald-500 text-pine-800 dark:text-emerald-300 bg-white dark:bg-slate-900 hover:bg-pine-50 dark:hover:bg-emerald-950/40 cursor-pointer transition-colors"
                  >
                    <Search className="w-3 h-3" />
                    Browse All {ALL_GOLEM_SPAWN_EGGS.length} Eggs
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {GOLEM_EGG_TIERS.map((tier) => {
                  const eggId = getGolemSpawnEggId(selectedOre, tier.id, eggGender);
                  const eggLabel = getGolemSpawnEggLabel(activeOre.label, tier.id, eggGender);
                  const giveCmd = `/give @s ${modId}:${eggId}`;
                  const isCopied = copiedBuildCmd === giveCmd;
                  const isSelectedTier = !tier.isBaby && tier.sizeId === selectedSize;
                  const iconSrc = activeOreEggUrls[tier.id];
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      data-testid={`golem-egg-${tier.id}`}
                      onClick={() => handleCopyBuildCmd(giveCmd)}
                      title={`Copy ${giveCmd}`}
                      className={`group flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-center transition-colors cursor-pointer bg-white dark:bg-slate-900 ${
                        isSelectedTier
                          ? 'border-pine-700 dark:border-emerald-400 ring-1 ring-pine-600/30 dark:ring-emerald-400/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-pine-500/60 dark:hover:border-emerald-500/60'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-md border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:10px_10px] flex items-center justify-center p-1">
                        {iconSrc ? (
                          <img
                            src={iconSrc}
                            alt={eggLabel}
                            className="w-8 h-8 object-contain [image-rendering:pixelated]"
                          />
                        ) : (
                          <span className="text-[10px] font-mono text-slate-400">16×16</span>
                        )}
                      </div>
                      <div className="w-full min-w-0 space-y-0.5">
                        <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-tight">
                          {eggGender === 'male' ? '♂ ' : eggGender === 'female' ? '♀ ' : ''}
                          {tier.label}{' '}
                          <span className="font-mono text-[10px] font-normal text-slate-500 dark:text-slate-400">
                            {tier.scaleLabel}
                          </span>
                        </div>
                        <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-slate-600 dark:text-slate-400 group-hover:text-pine-700 dark:group-hover:text-emerald-400 truncate">
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">/give</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                <span className="truncate">
                  Example: /give @s {modId}:{getGolemSpawnEggId(selectedOre, selectedSize, eggGender)}
                </span>
                <span className="font-sans">
                  {activeOrePower.description}
                </span>
              </div>
            </div>
            {/* Mixed Alloys & Golem Command Baton */}
            <div
              data-testid="golem-alloys-card"
              className="rounded-xl border border-amber-200/90 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/15 p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Mixed Alloys &amp; Golem Command Baton
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Blend vanilla ores into 3 balanced alloys (ingots, blocks &amp; 45 alloy spawn eggs) and craft the Command Baton to direct worker golems.
                  </p>
                </div>
                <span className="text-[10px] font-mono text-amber-800 dark:text-amber-300 shrink-0">
                  10 extra Survival recipes
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {GOLEM_ALLOYS.map((alloy) => {
                  const giveCmd = `/give @s ${modId}:${alloy.ingotId} ${alloy.ingotCount}`;
                  const isCopied = copiedBuildCmd === giveCmd;
                  const spriteSrc = `/assets/recipes/golemfamily/${alloy.ingotId}.png`;
                  return (
                    <div
                      key={alloy.id}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:8px_8px] flex items-center justify-center shrink-0">
                          <img
                            src={spriteSrc}
                            alt={alloy.ingotLabel}
                            className="w-7 h-7 object-contain [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                            {alloy.label}{' '}
                            <span className="font-mono text-[10px] font-normal text-amber-700 dark:text-amber-300">
                              ×{alloy.ingotCount}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {alloy.mixSummary}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyBuildCmd(giveCmd)}
                        className="mt-auto inline-flex items-center justify-between gap-1.5 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-amber-500 text-[10px] font-mono text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                      >
                        <span className="truncate">{giveCmd}</span>
                        {isCopied ? (
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        ) : (
                          <Copy className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                        )}
                      </button>
                    </div>
                  );
                })}

                {/* Command Baton Card */}
                {(() => {
                  const batonCmd = `/give @s ${modId}:${GOLEM_COMMAND_BATON_ID}`;
                  const isCopied = copiedBuildCmd === batonCmd;
                  return (
                    <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:8px_8px] flex items-center justify-center shrink-0">
                          <img
                            src={`/assets/recipes/golemfamily/${GOLEM_COMMAND_BATON_ID}.png`}
                            alt="Golem Command Baton"
                            className="w-7 h-7 object-contain [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight flex items-center gap-1">
                            <Wand2 className="w-3 h-3 text-pine-700 dark:text-emerald-400 shrink-0" />
                            <span className="truncate">Command Baton</span>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            Gold Nugget + Copper + Stick
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyBuildCmd(batonCmd)}
                        className="mt-auto inline-flex items-center justify-between gap-1.5 px-2 py-1 rounded-md border border-emerald-300 dark:border-emerald-800 bg-pine-50/50 dark:bg-emerald-950/30 hover:border-pine-600 text-[10px] font-mono text-slate-800 dark:text-slate-100 cursor-pointer transition-colors"
                      >
                        <span className="truncate">{batonCmd}</span>
                        {isCopied ? (
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        ) : (
                          <Copy className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                        )}
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Worker Jobs Showcase Panel */}
            <div
              data-testid="golem-worker-jobs-card"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Golem Worker Jobs (Guardian · Hauler · Mason · Leveler)
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Right-click any golem with the Command Baton to cycle roles, or use commands below. Mason &amp; Leveler self-supply and visibly place 1 block per swing (~0.6s).
                  </p>
                </div>
                <span className="text-[10px] font-mono text-pine-700 dark:text-emerald-400 shrink-0">
                  Safe 16–32 blk radius protection
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {GOLEM_JOB_ROLES.map((job) => {
                  const cmd = job.command.replace('/golemfamily', `/${modId}`);
                  const isCopied = copiedBuildCmd === cmd;
                  const RoleIcon =
                    job.id === 'hauler'
                      ? Package
                      : job.id === 'mason'
                        ? Hammer
                        : job.id === 'leveler'
                          ? Compass
                          : ShieldCheck;
                  return (
                    <div
                      key={job.id}
                      data-testid={`golem-job-card-${job.id}`}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-7 h-7 rounded-md flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: job.badgeColor }}
                        >
                          <RoleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                            {job.label}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {job.enumName}
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                        {job.summary}
                      </p>
                      <div className="text-[10px] text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded px-2 py-1 leading-snug">
                        <span className="font-semibold">Baton:</span> {job.batonHint}
                      </div>
                      <ul className="space-y-0.5 text-[10px] text-slate-600 dark:text-slate-400 pl-3 list-disc">
                        {job.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => handleCopyBuildCmd(cmd)}
                        className="mt-auto inline-flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-pine-500 text-[10px] font-mono text-slate-800 dark:text-slate-100 cursor-pointer transition-colors"
                      >
                        <span className="truncate">{cmd}</span>
                        {isCopied ? (
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        ) : (
                          <Copy className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <GolemEggGalleryModal
              isOpen={isEggGalleryOpen}
              onClose={() => setIsEggGalleryOpen(false)}
              modId={modId}
              initialOre={selectedOre}
              initialGender={eggGender}
            />
          </section>

          {/* 3 Uploaded Golem Textures */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Bundled Golem Textures (Male, Female &amp; Baby + 39 Ore &amp; Alloy Variants)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Iron ships as the 3 core PNGs inside <span className="font-mono">assets/{modId}/textures/entity/iron_golem/</span>, and the 13 additional ores &amp; mixed alloys ship as 39 recolored PNGs inside <span className="font-mono">variants/</span> preserving vines, flowers, eyes, and blush.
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
