import { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import type {
  BuilderSubTab,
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
  resolveStudioTarget,
  STUDIO_SUB_TABS,
  TOP_NAV_ITEMS,
} from './utils/navigation';
import { OverviewView } from './components/OverviewView';
import { VillagerOverviewTab } from './components/VillagerOverviewTab';
import { InspectorView } from './components/InspectorView';
import { UvConverterView } from './components/UvConverterView';
import { FeaturesView } from './components/FeaturesView';
import { CodeStudioView } from './components/CodeStudioView';
import { SimulatorView } from './components/SimulatorView';
import { GolemModView } from './components/GolemModView';
import { BuilderModWorkspace } from './builder/BuilderModWorkspace';
import { downloadModZip as downloadBuilderModZip } from './builder/modgen/projectBuilder';
import { DEFAULT_MOD_OPTIONS as DEFAULT_BUILDER_MOD_OPTIONS } from './builder/modgen/types';
import { ExportMenu } from './components/ExportMenu';
import { ModSpaceHeader, SpecialtyEmblem } from './components/ModSpaceHeader';
import { SubTabBar } from './components/SubTabBar';
import { BuildGuideModal } from './components/BuildGuideModal';
import { ZipPreviewDrawer } from './components/ZipPreviewDrawer';
import { Archive, Download } from 'lucide-react';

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
  const [studioSubTab, setStudioSubTab] = useState<StudioSubTab>('overview');
  const [builderSubTab, setBuilderSubTab] = useState<BuilderSubTab>('overview');
  const [builderBlueprintId, setBuilderBlueprintId] = useState<string>('builder:oak_cottage');
  const [builderZipMode, setBuilderZipMode] = useState<'preview' | 'build' | null>(null);
  const [focusFileName, setFocusFileName] = useState<string | null>(null);
  const [customTextureUrl, setCustomTextureUrl] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingGolem, setIsExportingGolem] = useState(false);
  const [isExportingBuilder, setIsExportingBuilder] = useState(false);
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
    if (resolved.builderSubTab) setBuilderSubTab(resolved.builderSubTab);
    if (focusFile) setFocusFileName(focusFile);
    setActiveTopTab(resolved.topTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBuilder = (
    subTab: BuilderSubTab = 'overview',
    options?: { blueprintId?: string; openZip?: 'preview' | 'build' },
  ) => {
    setBuilderSubTab(subTab);
    if (options?.blueprintId) setBuilderBlueprintId(options.blueprintId);
    setBuilderZipMode(options?.openZip ?? null);
    setActiveTopTab('builder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const featureCounts = useMemo(() => countEnabledFeatures(config), [config]);
  const generatedFileCount = useMemo(() => generateModFiles(config).length, [config]);

  const studioSubTabs = useMemo(
    () =>
      STUDIO_SUB_TABS.map((tab) => ({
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

  const handleExportBuilderZip = async () => {
    try {
      setIsExportingBuilder(true);
      const { filename, fileCount } = await downloadBuilderModZip({
        ...DEFAULT_BUILDER_MOD_OPTIONS,
        workbenchSkinUrl: localStorage.getItem('fd_workbench_skin_v1'),
        deskSkinUrl: localStorage.getItem('fd_desk_skin_v1'),
      });
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Builder mod ZIP archive.',
      );
    } finally {
      setIsExportingBuilder(false);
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
        {
          ...DEFAULT_BUILDER_MOD_OPTIONS,
          workbenchSkinUrl: localStorage.getItem('fd_workbench_skin_v1'),
          deskSkinUrl: localStorage.getItem('fd_desk_skin_v1'),
        },
      );
      showToast(
        'success',
        `Downloaded ${filename} (${fileCount} files — three separate mod folders).`,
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

  const tileTone = (id: TopLevelTab, active: boolean) => {
    if (active) {
      if (id === 'studio') {
        return 'bg-[#e9f4ec] dark:bg-[#192b21] border-[#15803d] dark:border-[#34d399] text-[#15803d] dark:text-[#34d399] shadow-xs';
      }
      if (id === 'golem') {
        return 'bg-[#f8ecea] dark:bg-[#2b1f22] border-[#b43c35] dark:border-[#f08b84] text-[#9b302b] dark:text-[#f08b84] shadow-xs';
      }
      if (id === 'builder') {
        return 'bg-[#f9f0e1] dark:bg-[#2d2417] border-[#c2781a] dark:border-[#e6a23c] text-[#a56110] dark:text-[#f0b44e] shadow-xs';
      }
      return 'bg-morning-muted dark:bg-dusk-muted border-morning-ink/40 dark:border-dusk-ink/40 text-morning-ink dark:text-dusk-ink shadow-xs';
    }
    return 'bg-morning-surface dark:bg-dusk-surface border-morning-border dark:border-dusk-border text-morning-sub dark:text-dusk-sub hover:border-amber-gold/60 dark:hover:border-lantern/60 hover:text-morning-ink dark:hover:text-dusk-ink';
  };

  return (
    <div className="min-h-screen flex flex-col bg-morning-canvas dark:bg-dusk-canvas text-morning-ink dark:text-dusk-ink">
      {/* Golden-hour Top Bar with Square Specialty Navigation Boxes */}
      <header className="sticky top-0 z-30 border-b border-morning-border dark:border-dusk-border bg-morning-surface/96 dark:bg-dusk-surface/96">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTopTab('overview')}
            className="font-display text-lg font-bold tracking-tight text-morning-ink dark:text-dusk-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            VillagerMod Studio
          </button>

          {/* Zone 2: 4 Compact Square Specialty Boxes */}
          <nav
            aria-label="Mod workspaces"
            className="hidden md:flex items-center gap-2.5"
          >
            {TOP_NAV_ITEMS.map((item) => {
              const active = activeTopTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTopTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={`${item.label} — ${item.specialty}`}
                  title={`${item.label} · ${item.specialty}`}
                  className={`w-[78px] h-[54px] rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400 ${tileTone(
                    item.id,
                    active,
                  )}`}
                >
                  <SpecialtyEmblem variant={item.id} size="sm" />
                  <span className="text-[10.5px] font-semibold leading-none tracking-tight whitespace-nowrap">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Export Dropdown */}
          <ExportMenu
            onExportVillager={handleExportZip}
            onExportGolem={handleExportGolemZip}
            onExportBuilder={handleExportBuilderZip}
            onExportBundle={handleExportBundleZip}
            onPreviewVillager={() => setZipPreviewOpen(true)}
            onPreviewGolem={() => setGolemZipPreviewOpen(true)}
            onPreviewBuilder={() => handleOpenBuilder('overview', { openZip: 'preview' })}
            onOpenCiGuide={() => setBuildGuideOpen(true)}
            isExportingVillager={isExporting}
            isExportingGolem={isExportingGolem}
            isExportingBuilder={isExportingBuilder}
            isExportingBundle={isExportingBundle}
          />
        </div>

        {/* Mobile Square Specialty Row (4 equal columns, zero overflow at 390px) */}
        <nav
          aria-label="Mobile mod workspaces"
          className="md:hidden grid grid-cols-4 gap-2 px-3 pb-2.5 pt-1.5 border-t border-morning-border/70 dark:border-dusk-border/70"
        >
          {TOP_NAV_ITEMS.map((item) => {
            const active = activeTopTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTopTab(item.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={`${item.label} — ${item.specialty}`}
                className={`h-[48px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${tileTone(
                  item.id,
                  active,
                )}`}
              >
                <SpecialtyEmblem variant={item.id} size="sm" />
                <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-8">
        {activeTopTab === 'overview' && (
          <OverviewView
            config={config}
            onNavigate={handleNavigate}
            onOpenBuilder={handleOpenBuilder}
            customTextureUrl={customTextureUrl}
            darkMode={darkMode}
          />
        )}

        {activeTopTab === 'studio' && (
          <div className="space-y-6">
            <ModSpaceHeader
              variant="studio"
              title="Villager Gender Mod"
              subtitle="Male and female villagers with persistent gender NBT, custom 64×64 vanilla-UV texture conversion, gendered names, voice pitch, and family-aware breeding."
              metadata={`villagergender · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · ${strategyLabel}`}
              actions={
                <>
                  <button
                    type="button"
                    onClick={() => setZipPreviewOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    Preview ZIP
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={handleExportZip}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-pine-700 hover:bg-pine-800 disabled:opacity-60 text-white transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isExporting ? 'Building ZIP…' : 'Download Villager ZIP'}
                  </button>
                </>
              }
            />
            <SubTabBar
              ariaLabel="Villager Gender tools"
              tabs={studioSubTabs}
              activeId={studioSubTab}
              onChange={setStudioSubTab}
              metadata={`MC ${config.minecraftVersion} · Loader ≥${config.fabricLoaderVersion} · Java ${config.javaTarget}`}
            />
            {studioSubTab === 'overview' && (
              <VillagerOverviewTab
                config={config}
                completedSteps={completedSteps}
                onToggleStep={handleToggleStep}
                onNavigate={handleNavigate}
                customTextureUrl={customTextureUrl}
                onOpenBuildGuide={() => setBuildGuideOpen(true)}
              />
            )}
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
            {studioSubTab === 'features' && (
              <FeaturesView
                config={config}
                onUpdateConfig={handleUpdateConfig}
                onOpenZipPreview={() => setZipPreviewOpen(true)}
              />
            )}
            {studioSubTab === 'code' && (
              <CodeStudioView
                config={config}
                onUpdateConfig={handleUpdateConfig}
                focusFileName={focusFileName}
                onExportZip={handleExportZip}
                isExporting={isExporting}
                onOpenBuildGuide={() => setBuildGuideOpen(true)}
              />
            )}
            {studioSubTab === 'simulator' && (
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

        {activeTopTab === 'builder' && (
          <BuilderModWorkspace
            activeSubTab={builderSubTab}
            onChangeSubTab={setBuilderSubTab}
            selectedBlueprintId={builderBlueprintId}
            onSelectBlueprintId={setBuilderBlueprintId}
            zipModalMode={builderZipMode}
            onChangeZipModalMode={setBuilderZipMode}
            onShowToast={showToast}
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

      {/* Clean Footer with Golden Morning / Lantern Dusk Theme Switch */}
      <footer className="border-t border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-morning-sub dark:text-dusk-sub">
          <span>
            VillagerMod Studio · Target Minecraft {config.minecraftVersion} · Fabric Loader {config.fabricLoaderVersion}
          </span>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 text-lantern" /> : <Moon className="w-3.5 h-3.5 text-amber-gold" />}
            {darkMode ? 'Golden Morning' : 'Lantern Dusk'}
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
