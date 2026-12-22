import { useMemo, useState } from 'react';
import { CheckCircle2, Info, Search, Sliders, Sparkles } from 'lucide-react';
import type { ModConfig, NameCulture, NameDisplayFormat, TargetMcVersion } from '../types/mod';
import {
  countEnabledFeatures,
  FEATURE_CATALOG,
  FEATURE_CATEGORIES,
  FEATURE_PRESETS,
  type FeatureCategoryId,
} from '../utils/featureCatalog';
import { MC_VERSION_PROFILES } from '../utils/modConfigDefaults';

interface FeaturesViewProps {
  config: ModConfig;
  onUpdateConfig: (patch: Partial<ModConfig>) => void;
  onOpenZipPreview: () => void;
}

const CULTURE_OPTIONS: { value: NameCulture; label: string }[] = [
  { value: 'english', label: 'English' },
  { value: 'nordic', label: 'Nordic' },
  { value: 'japanese', label: 'Japanese' },
  { value: 'fantasy', label: 'Fantasy' },
  { value: 'mixed', label: 'Mixed (All Cultures)' },
];

const DISPLAY_FORMAT_OPTIONS: { value: NameDisplayFormat; label: string }[] = [
  { value: 'first_last_symbol', label: 'Clara Baker ♀' },
  { value: 'first_profession_symbol', label: 'Clara — Farmer ♀' },
  { value: 'first_symbol', label: 'Clara ♀' },
  { value: 'profession_only', label: 'Farmer ♀ (Vanilla + Symbol)' },
];

export function FeaturesView({ config, onUpdateConfig, onOpenZipPreview }: FeaturesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | FeatureCategoryId>('all');

  const counts = useMemo(() => countEnabledFeatures(config), [config]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FEATURE_CATALOG.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.outputHint.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCategory]);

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Mod Feature Suite
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Configure all 37 mod capabilities — skins, family trees, audio hooks, items, commands, and multi-version Fabric targets.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap sm:flex-nowrap">
          <div className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
            {counts.enabled} / {counts.total} features active
          </div>
          <button
            type="button"
            onClick={onOpenZipPreview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 text-white whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Inspect Exported Files
          </button>
        </div>
      </div>

      {/* Presets & Minecraft Version Target */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <Sliders className="w-3.5 h-3.5" />
            One-Click Feature Presets
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {FEATURE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateConfig(preset.apply())}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-pine-600 dark:hover:border-emerald-500 bg-slate-50 dark:bg-slate-950 text-left transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {preset.label}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {preset.summary}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Target Minecraft Version
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(['26.2', '1.21.5', '1.21.4'] as TargetMcVersion[]).map((ver) => {
              const active = config.targetMcVersion === ver;
              const profile = MC_VERSION_PROFILES[ver];
              return (
                <button
                  key={ver}
                  type="button"
                  onClick={() => handleSelectMcVersion(ver)}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-pine-600 dark:border-emerald-500 bg-pine-50 dark:bg-emerald-950/40'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold font-mono text-slate-900 dark:text-slate-100">
                    {ver}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Java {profile.javaTarget}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {MC_VERSION_PROFILES[config.targetMcVersion].note}
          </p>
        </div>
      </div>

      {/* Inline Identity, Nametag & Family Parameters */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <label className="space-y-1.5 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400 block">Name Culture</span>
          <select
            value={config.nameCulture}
            onChange={(e) => onUpdateConfig({ nameCulture: e.target.value as NameCulture })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
          >
            {CULTURE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400 block">
            Display Format
          </span>
          <select
            value={config.nameDisplayFormat}
            onChange={(e) =>
              onUpdateConfig({ nameDisplayFormat: e.target.value as NameDisplayFormat })
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
          >
            {DISPLAY_FORMAT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400 block">
            Male Tag Color
          </span>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={config.maleNametagColor}
              onChange={(e) => onUpdateConfig({ maleNametagColor: e.target.value })}
              className="w-9 h-9 rounded border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
            />
            <span className="font-mono text-xs text-slate-700 dark:text-slate-300 uppercase">
              {config.maleNametagColor}
            </span>
          </div>
        </label>

        <label className="space-y-1.5 text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-400 block">
            Female Tag Color
          </span>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={config.femaleNametagColor}
              onChange={(e) => onUpdateConfig({ femaleNametagColor: e.target.value })}
              className="w-9 h-9 rounded border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
            />
            <span className="font-mono text-xs text-slate-700 dark:text-slate-300 uppercase">
              {config.femaleNametagColor}
            </span>
          </div>
        </label>

        <label className="space-y-1.5 text-xs">
          <span className="flex items-center justify-between font-medium text-slate-600 dark:text-slate-400">
            <span>Twin Chance</span>
            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {config.twinChancePct}%
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={40}
            value={config.twinChancePct}
            onChange={(e) => onUpdateConfig({ twinChancePct: Number(e.target.value) })}
            className="w-full accent-pine-700 cursor-pointer mt-2"
          />
        </label>
      </div>

      {/* Category Filter & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/80 dark:bg-slate-800 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            All ({counts.enabled}/{counts.total})
          </button>
          {FEATURE_CATEGORIES.map((cat) => {
            const c = counts.byCategory[cat.id];
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {cat.title.replace(/^\d+\.\s*/, '').split(' ')[0].replace(/,+$/, '')} ({c.enabled}/{c.total})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search features or files…"
            aria-label="Search mod features"
            className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pine-600"
          />
        </div>
      </div>

      {/* Category Feature Groups */}
      <div className="space-y-6">
        {FEATURE_CATEGORIES.filter((cat) =>
          filteredItems.some((item) => item.category === cat.id),
        ).map((cat) => {
          const catItems = filteredItems.filter((i) => i.category === cat.id);
          const stat = counts.byCategory[cat.id];
          return (
            <section
              key={cat.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {cat.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{cat.subtitle}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-pine-700 dark:text-emerald-400 shrink-0">
                  {stat.enabled} / {stat.total} enabled
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-slate-100 dark:bg-slate-800/70">
                {catItems.map((item) => {
                  const enabled = Boolean(config[item.key]);
                  return (
                    <label
                      key={item.key}
                      className="p-4 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40 flex items-start gap-3 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) => onUpdateConfig({ [item.key]: e.target.checked })}
                        className="mt-1 rounded border-slate-300 accent-pine-700 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </span>
                          {item.statusTag === 'template' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-400 shrink-0">
                              <Info className="w-3 h-3" />
                              Template
                            </span>
                          ) : enabled ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-pine-700 dark:text-emerald-400 shrink-0" />
                          ) : null}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {item.description}
                        </p>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-500">
                          {item.outputHint}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-1">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No features match &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clear your search filter or switch back to All categories.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
