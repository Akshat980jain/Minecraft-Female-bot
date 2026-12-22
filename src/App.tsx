import { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import type {
  BuildSubTab,
  ModConfig,
  StudioSubTab,
  StudioTab,
  TopLevelTab,
} from './types/mod';
import type { GolemModConfig } from './types/golemMod';
import { DEFAULT_MOD_CONFIG, generateModFiles } from './utils/modGenerator';
import { countEnabledFeatures } from './utils/featureCatalog';
import { exportModZip } from './utils/zipExporter';
import { DEFAULT_GOLEM_MOD_CONFIG } from './utils/golemConfigDefaults';
import { buildGolemZipManifest, exportGolemModZip } from './utils/golemZipExporter';
import { exportBundleModZip } from './utils/bundleZipExporter';
import {
  DEFAULT_GITHUB_CI_PREFS,
  type GitHubCiPreferences,
} from './utils/githubCiGenerator';
import {
  BUILD_SUB_TABS,
  resolveStudioTarget,
  STUDIO_SUB_TABS,
  TOP_NAV_ITEMS,
} from './utils/navigation';
import { OverviewView } from './components/OverviewView';
import { InspectorView } from './components/InspectorView';
import { UvConverterView } from './components/UvConverterView';
import { FeaturesView } from './components/FeaturesView';
import { CodeStudioView } from './components/CodeStudioView';
import { SimulatorView } from './components/SimulatorView';
import { GolemModView } from './components/GolemModView';
import { ExportMenu } from './components/ExportMenu';
import { SubTabBar } from './components/SubTabBar';
import { BuildGuideModal } from './components/BuildGuideModal';
import { ZipPreviewDrawer } from './components/ZipPreviewDrawer';

const STORAGE_KEYS = {
  config: 'villager-gender-studio.config.v7',
  v6Config: 'villager-gender-studio.config.v6',
  v5Config: 'villager-gender-studio.config.v5',
  v4Config: 'villager-gender-studio.config.v4',
  v3Config: 'villager-gender-studio.config.v3',
  v2Config: 'villager-gender-studio.config.v2',
  legacyConfig: 'villager-gender-studio.config.v1',
  golemConfig: 'golem-family-studio.config.v1',
  githubCi: 'villager-gender-studio.github-ci.v1',
  steps: 'villager-gender-studio.steps.v1',
  theme: 'villager-gender-studio.theme.v1',
};

export default function App() {
  const [activeTopTab, setActiveTopTab] = useState<TopLevelTab>('overview');
  const [studioSubTab, setStudioSubTab] = useState<StudioSubTab>('inspector');
  const [buildSubTab, setBuildSubTab] = useState<BuildSubTab>('features');
  const [focusFileName, setFocusFileName] = useState<string | null>(null);
  const [customTextureUrl, setCustomTextureUrl] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingGolem, setIsExportingGolem] = useState(false);
  const [isExportingBundle, setIsExportingBundle] = useState(false);
  const [buildGuideOpen, setBuildGuideOpen] = useState(false);
  const [zipPreviewOpen, setZipPreviewOpen] = useState(false);
  const [golemZipPreviewOpen, setGolemZipPreviewOpen] = useState(false);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const [config, setConfig] = useState<ModConfig>(() => {
    try {
      const rawV7 = localStorage.getItem(STORAGE_KEYS.config);
      if (rawV7) {
        const parsed = JSON.parse(rawV7);
        return {
          ...DEFAULT_MOD_CONFIG,
          ...parsed,
          fabricApiVersion:
            parsed.fabricApiVersion === '0.155.3+26.2'
              ? DEFAULT_MOD_CONFIG.fabricApiVersion
              : (parsed.fabricApiVersion ?? DEFAULT_MOD_CONFIG.fabricApiVersion),
          skinPalette: { ...DEFAULT_MOD_CONFIG.skinPalette, ...parsed.skinPalette },
        };
      }
      const rawV6 = localStorage.getItem(STORAGE_KEYS.v6Config);
      if (rawV6) {
        const parsed = JSON.parse(rawV6);
        return {
          ...DEFAULT_MOD_CONFIG,
          ...parsed,
          fabricLoaderVersion:
            parsed.fabricLoaderVersion === '0.20.1' ? '0.19.5' : parsed.fabricLoaderVersion,
          skinPalette: { ...DEFAULT_MOD_CONFIG.skinPalette, ...parsed.skinPalette },
        };
      }
      const rawV5 = localStorage.getItem(STORAGE_KEYS.v5Config);
      if (rawV5) {
        const parsed = JSON.parse(rawV5);
        return {
          ...DEFAULT_MOD_CONFIG,
          ...parsed,
          fabricLoaderVersion:
            parsed.fabricLoaderVersion === '0.20.1' ? '0.19.5' : parsed.fabricLoaderVersion,
          skinPalette: { ...DEFAULT_MOD_CONFIG.skinPalette, ...parsed.skinPalette },
        };
      }
      const rawV4 = localStorage.getItem(STORAGE_KEYS.v4Config);
      if (rawV4) {
        const parsed = JSON.parse(rawV4);
        return {
          ...DEFAULT_MOD_CONFIG,
          ...parsed,
          enableBiomeTextureSwitching: true,
          enableCustomNames: true,
          enableFemaleVoicePitch: true,
          femaleVoicePitchScale: 1.18,
          enableGenderedBreeding: true,
          skinPalette: { ...DEFAULT_MOD_CONFIG.skinPalette, ...parsed.skinPalette },
        };
      }
      const rawV3 = localStorage.getItem(STORAGE_KEYS.v3Config);
      if (rawV3) {
        const parsed = JSON.parse(rawV3);
        return {
          ...DEFAULT_MOD_CONFIG,
          ...parsed,
          includeTestCommand: true,
          includeBiomeVariants: true,
          skinPalette: { ...DEFAULT_MOD_CONFIG.skinPalette, ...parsed.skinPalette },
        };
      }
      const rawV2 = localStorage.getItem(STORAGE_KEYS.v2Config);
      if (rawV2) {
        const parsed = JSON.parse(rawV2);
        return {
          ...DEFAULT_MOD_CONFIG,
          ...parsed,
          skinPalette: DEFAULT_MOD_CONFIG.skinPalette,
        };
      }
      const rawV1 = localStorage.getItem(STORAGE_KEYS.legacyConfig);
      if (rawV1) {
        const parsed = JSON.parse(rawV1);
        return {
          ...DEFAULT_MOD_CONFIG,
          ...parsed,
          renderStrategy: 'vanilla_converted',
          hideFemaleProfessionOverlays: true,
          skinPalette: DEFAULT_MOD_CONFIG.skinPalette,
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_MOD_CONFIG;
  });

  const [completedSteps, setCompletedSteps] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.steps);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.steps, JSON.stringify(completedSteps));
    } catch {
      // ignore
    }
  }, [completedSteps]);

  const showToast = (kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  };

  const handleUpdateConfig = (patch: Partial<ModConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleStep = (id: number) => {
    setCompletedSteps((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectTopTab = (tab: TopLevelTab) => {
    setActiveTopTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (tab: StudioTab, focusFile?: string) => {
    const resolved = resolveStudioTarget(tab);
    if (resolved.studioSubTab) setStudioSubTab(resolved.studioSubTab);
    if (resolved.buildSubTab) setBuildSubTab(resolved.buildSubTab);
    if (focusFile) setFocusFileName(focusFile);
    setActiveTopTab(resolved.topTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const featureCounts = useMemo(() => countEnabledFeatures(config), [config]);
  const generatedFileCount = useMemo(() => generateModFiles(config).length, [config]);

  const buildSubTabs = useMemo(
    () =>
      BUILD_SUB_TABS.map((tab) => ({
        ...tab,
        suffix:
          tab.id === 'features'
            ? `(${featureCounts.enabled}/${featureCounts.total})`
            : tab.id === 'code'
              ? `(${generatedFileCount})`
              : undefined,
      })),
    [featureCounts.enabled, featureCounts.total, generatedFileCount],
  );

  const strategyLabel =
    config.renderStrategy === 'humanoid'
      ? 'Humanoid rig'
      : config.renderStrategy === 'vanilla_converted'
        ? 'Villager UV'
        : 'Raw texture';

  const [golemConfig, setGolemConfig] = useState<GolemModConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.golemConfig);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_GOLEM_MOD_CONFIG,
          ...parsed,
          fabricApiVersion:
            parsed.fabricApiVersion === '0.155.3+26.2'
              ? DEFAULT_GOLEM_MOD_CONFIG.fabricApiVersion
              : (parsed.fabricApiVersion ?? DEFAULT_GOLEM_MOD_CONFIG.fabricApiVersion),
          pregnancyDurationTicks:
            parsed.pregnancyDurationTicks === 12000
              ? DEFAULT_GOLEM_MOD_CONFIG.pregnancyDurationTicks
              : (parsed.pregnancyDurationTicks ?? DEFAULT_GOLEM_MOD_CONFIG.pregnancyDurationTicks),
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_GOLEM_MOD_CONFIG;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.golemConfig, JSON.stringify(golemConfig));
    } catch {
      // ignore
    }
  }, [golemConfig]);

  const handleUpdateGolemConfig = (patch: Partial<GolemModConfig>) => {
    setGolemConfig((prev) => ({ ...prev, ...patch }));
  };

  const [ciPrefs, setCiPrefs] = useState<GitHubCiPreferences>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.githubCi);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_GITHUB_CI_PREFS,
          ...parsed,
          completedChecklistIds: Array.isArray(parsed.completedChecklistIds)
            ? parsed.completedChecklistIds
            : [],
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_GITHUB_CI_PREFS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.githubCi, JSON.stringify(ciPrefs));
    } catch {
      // ignore
    }
  }, [ciPrefs]);

  const handleUpdateCiPrefs = (patch: Partial<GitHubCiPreferences>) => {
    setCiPrefs((prev) => ({ ...prev, ...patch }));
  };

  const handleExportGolemZip = async () => {
    try {
      setIsExportingGolem(true);
      const { filename, fileCount } = await exportGolemModZip(golemConfig);
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Golem mod ZIP archive.',
      );
    } finally {
      setIsExportingGolem(false);
    }
  };

  const golemManifestLoader = useCallback(
    () => buildGolemZipManifest(golemConfig),
    [golemConfig],
  );

  const handleExportZip = async () => {
    try {
      setIsExporting(true);
      const { filename, fileCount } = await exportModZip(config, customTextureUrl);
      showToast('success', `Downloaded ${filename} (${fileCount} files including base.png).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build mod ZIP archive.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportBundleZip = async () => {
    try {
      setIsExportingBundle(true);
      const { filename, fileCount } = await exportBundleModZip(
        config,
        golemConfig,
        customTextureUrl,
        ciPrefs,
      );
      showToast(
        'success',
        `Downloaded ${filename} (${fileCount} files — two separate mod folders).`,
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build combined bundle ZIP archive.',
      );
    } finally {
      setIsExportingBundle(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTopTab('overview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            VillagerMod Studio
          </button>

          {/* Zone 2: 4 concise single-line text nav tabs */}
          <nav
            aria-label="Studio sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {TOP_NAV_ITEMS.map((item) => {
              const active = activeTopTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTopTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400 ${
                    active
                      ? 'text-pine-700 dark:text-emerald-400 border-pine-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Export dropdown menu */}
          <ExportMenu
            onExportVillager={handleExportZip}
            onExportGolem={handleExportGolemZip}
            onExportBundle={handleExportBundleZip}
            onPreviewVillager={() => setZipPreviewOpen(true)}
            onPreviewGolem={() => setGolemZipPreviewOpen(true)}
            onOpenCiGuide={() => setBuildGuideOpen(true)}
            isExportingVillager={isExporting}
            isExportingGolem={isExportingGolem}
            isExportingBundle={isExportingBundle}
          />
        </div>

        {/* Compact mobile navigation row */}
        <nav
          aria-label="Mobile sections"
          className="md:hidden flex items-center gap-1 px-4 pb-2 pt-1.5 overflow-x-auto border-t border-slate-100 dark:border-slate-900"
        >
          {TOP_NAV_ITEMS.map((item) => {
            const active = activeTopTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTopTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-pine-50 dark:bg-emerald-950/60 text-pine-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {activeTopTab === 'overview' && (
          <OverviewView
            config={config}
            completedSteps={completedSteps}
            onToggleStep={handleToggleStep}
            onNavigate={handleNavigate}
            customTextureUrl={customTextureUrl}
            darkMode={darkMode}
            onOpenBuildGuide={() => setBuildGuideOpen(true)}
          />
        )}

        {activeTopTab === 'studio' && (
          <div className="space-y-6">
            <SubTabBar
              ariaLabel="Studio tools"
              tabs={STUDIO_SUB_TABS}
              activeId={studioSubTab}
              onChange={setStudioSubTab}
              metadata={`MC ${config.minecraftVersion} · 64×64 PNG · ${strategyLabel}`}
            />
            {studioSubTab === 'inspector' && (
              <InspectorView
                config={config}
                onUpdateConfig={handleUpdateConfig}
                customTextureUrl={customTextureUrl}
                darkMode={darkMode}
              />
            )}
            {studioSubTab === 'uv' && (
              <UvConverterView
                config={config}
                onUpdateConfig={handleUpdateConfig}
                customTextureUrl={customTextureUrl}
                onCustomTextureChange={setCustomTextureUrl}
              />
            )}
          </div>
        )}

        {activeTopTab === 'build' && (
          <div className="space-y-6">
            <SubTabBar
              ariaLabel="Build and code tools"
              tabs={buildSubTabs}
              activeId={buildSubTab}
              onChange={setBuildSubTab}
              metadata={`MC ${config.minecraftVersion} · Loader ≥${config.fabricLoaderVersion} · Java ${config.javaTarget}`}
            />
            {buildSubTab === 'features' && (
              <FeaturesView
                config={config}
                onUpdateConfig={handleUpdateConfig}
                onOpenZipPreview={() => setZipPreviewOpen(true)}
              />
            )}
            {buildSubTab === 'code' && (
              <CodeStudioView
                config={config}
                onUpdateConfig={handleUpdateConfig}
                focusFileName={focusFileName}
                onExportZip={handleExportZip}
                isExporting={isExporting}
                onOpenBuildGuide={() => setBuildGuideOpen(true)}
              />
            )}
            {buildSubTab === 'simulator' && (
              <SimulatorView config={config} onUpdateConfig={handleUpdateConfig} />
            )}
          </div>
        )}

        {activeTopTab === 'golem' && (
          <GolemModView
            config={golemConfig}
            onUpdateConfig={handleUpdateGolemConfig}
            onOpenZipPreview={() => setGolemZipPreviewOpen(true)}
            onExportZip={handleExportGolemZip}
            isExporting={isExportingGolem}
            onExportBundle={handleExportBundleZip}
            isExportingBundle={isExportingBundle}
            darkMode={darkMode}
          />
        )}
      </main>

      <BuildGuideModal
        open={buildGuideOpen}
        onClose={() => setBuildGuideOpen(false)}
        config={config}
        golemConfig={golemConfig}
        ciPrefs={ciPrefs}
        onUpdateCiPrefs={handleUpdateCiPrefs}
        onExportZip={handleExportZip}
        isExporting={isExporting}
        onExportBundle={handleExportBundleZip}
        isExportingBundle={isExportingBundle}
      />

      <ZipPreviewDrawer
        open={zipPreviewOpen}
        onClose={() => setZipPreviewOpen(false)}
        config={config}
        customTextureUrl={customTextureUrl}
        onExportZip={handleExportZip}
        isExporting={isExporting}
      />

      <ZipPreviewDrawer
        open={golemZipPreviewOpen}
        onClose={() => setGolemZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportGolemZip}
        isExporting={isExportingGolem}
        title="Standalone Golem Mod ZIP Preview"
        footerNote="Completely separate ZIP from Villager Gender — bundles male.png, female.png, baby.png, icon.png, and .github/workflows/build.yml."
        defaultPngName="female.png"
        manifestLoader={golemManifestLoader}
      />

      {/* Clean Footer with Theme Switch */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Villager Gender Mod Studio · Target Minecraft {config.minecraftVersion} · Fabric Loader {config.fabricLoaderVersion}
          </span>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </footer>

      {/* Non-blocking status toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium shadow-md ${
            toast.kind === 'success'
              ? 'bg-white dark:bg-slate-900 border-pine-600 text-pine-800 dark:text-emerald-300'
              : 'bg-white dark:bg-slate-900 border-red-500 text-red-700 dark:text-red-300'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
