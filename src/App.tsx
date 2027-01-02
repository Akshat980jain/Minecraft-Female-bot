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
import type { GuideChapterId } from './types/modGuide';
import {
  DEFAULT_CHARTER_MOD_CONFIG,
  DEFAULT_WATCH_MOD_CONFIG,
  DEFAULT_WORLD_MOD_CONFIG,
  type CharterModConfig,
  type WatchModConfig,
  type WorldModConfig,
} from './types/expansionMods';
import { DEFAULT_MOD_CONFIG, generateModFiles } from './utils/modGenerator';
import { countEnabledFeatures } from './utils/featureCatalog';
import { exportModZip } from './utils/zipExporter';
import { DEFAULT_GOLEM_MOD_CONFIG } from './utils/golemConfigDefaults';
import { buildGolemZipManifest, exportGolemModZip } from './utils/golemZipExporter';
import {
  DEFAULT_BUILDER_KIT_CONFIG,
  DEFAULT_TRAIL_KIT_CONFIG,
  type BuilderKitConfig,
  type TrailKitConfig,
} from './types/toolkitMods';
import {
  buildCharterZipManifest,
  buildWatchZipManifest,
  buildWorldZipManifest,
  exportCharterModZip,
  exportWatchModZip,
  exportWorldModZip,
} from './utils/expansionZipExporter';
import {
  buildBuilderKitZipManifest,
  buildTrailKitZipManifest,
  exportBuilderKitZip,
  exportTrailKitZip,
} from './utils/toolkitZipExporter';
import {
  DEFAULT_GRAND_ARCHITECT_CONFIG,
  type GrandArchitectConfig,
} from './types/grandArchitect';
import {
  buildGrandArchitectZipManifest,
  exportGrandArchitectZip,
} from './utils/grandArchitectZipExporter';
import {
  DEFAULT_WORKFORCE_MOD_CONFIG,
  type WorkforceModConfig,
} from './types/workforceMod';
import {
  buildWorkforceZipManifest,
  exportWorkforceModZip,
} from './utils/workforceZipExporter';
import {
  DEFAULT_RELATIONS_MOD_CONFIG,
  type RelationsModConfig,
} from './types/relationsMod';
import {
  buildRelationsZipManifest,
  exportRelationsModZip,
} from './utils/relationsZipExporter';
import { exportBundleModZip } from './utils/bundleZipExporter';
import {
  DEFAULT_GITHUB_CI_PREFS,
  type GitHubCiPreferences,
} from './utils/githubCiGenerator';
import {
  resolveStudioTarget,
  STUDIO_SUB_TABS,
} from './utils/navigation';
import { OverviewView } from './components/OverviewView';
import { VillagerOverviewTab } from './components/VillagerOverviewTab';
import { InspectorView } from './components/InspectorView';
import { UvConverterView } from './components/UvConverterView';
import { FeaturesView } from './components/FeaturesView';
import { CodeStudioView } from './components/CodeStudioView';
import { SimulatorView } from './components/SimulatorView';
import { GolemModView } from './components/GolemModView';
import { CharterModView, WatchModView, WorldModView } from './components/ExpansionModView';
import { BuilderKitModView, TrailKitModView } from './components/ToolkitModView';
import { GrandArchitectView } from './components/GrandArchitectView';
import { WorkforceModView } from './components/WorkforceModView';
import { RelationsModView } from './components/RelationsModView';
import { BuilderModWorkspace } from './builder/BuilderModWorkspace';
import { downloadModZip as downloadBuilderModZip } from './builder/modgen/projectBuilder';
import { DEFAULT_MOD_OPTIONS as DEFAULT_BUILDER_MOD_OPTIONS } from './builder/modgen/types';
import { ExportMenu } from './components/ExportMenu';
import { StudioHeaderNav } from './components/StudioHeaderNav';
import { ModSpaceHeader } from './components/ModSpaceHeader';
import { SubTabBar } from './components/SubTabBar';
import { BuildGuideModal } from './components/BuildGuideModal';
import { ModGuideBookView } from './components/ModGuideBookView';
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
  charterConfig: 'village-charter-studio.config.v1',
  worldConfig: 'village-world-studio.config.v1',
  watchConfig: 'village-watch-studio.config.v1',
  builderKitConfig: 'builder-field-kit.config.v1',
  trailKitConfig: 'trail-camp-kit.config.v1',
  architectConfig: 'grand-architect.config.v1',
  workforceConfig: 'village-workforce.config.v1',
  relationsConfig: 'villager-relations.config.v1',
  githubCi: 'villager-gender-studio.github-ci.v1',
  steps: 'villager-gender-studio.steps.v1',
  theme: 'villager-gender-studio.theme.v1',
  babyMale: 'villager-gender-studio.baby-male.v1',
  babyFemale: 'villager-gender-studio.baby-female.v1',
  charterHeraldSkin: 'village-charter-studio.herald-skin.v1',
  barnkeeperSkin: 'village-world-studio.barnkeeper-skin.v1',
  watchCaptainSkin: 'village-watch-studio.captain-skin.v1',
  watchInnkeeperSkin: 'village-watch-studio.innkeeper-skin.v1',
};

export default function App() {
  const [activeTopTab, setActiveTopTab] = useState<TopLevelTab>('overview');
  const [studioSubTab, setStudioSubTab] = useState<StudioSubTab>('overview');
  const [builderSubTab, setBuilderSubTab] = useState<BuilderSubTab>('overview');
  const [builderBlueprintId, setBuilderBlueprintId] = useState<string>('builder:oak_cottage');
  const [builderZipMode, setBuilderZipMode] = useState<'preview' | 'build' | null>(null);
  const [focusFileName, setFocusFileName] = useState<string | null>(null);
  const [customTextureUrl, setCustomTextureUrl] = useState<string | null>(null);
  const [customBabyMaleUrl, setCustomBabyMaleUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.babyMale);
    } catch {
      return null;
    }
  });
  const [customBabyFemaleUrl, setCustomBabyFemaleUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.babyFemale);
    } catch {
      return null;
    }
  });
  const [customHeraldSkinUrl, setCustomHeraldSkinUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.charterHeraldSkin);
    } catch {
      return null;
    }
  });
  const [customBarnkeeperSkinUrl, setCustomBarnkeeperSkinUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.barnkeeperSkin);
    } catch {
      return null;
    }
  });
  const [customCaptainSkinUrl, setCustomCaptainSkinUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.watchCaptainSkin);
    } catch {
      return null;
    }
  });
  const [customInnkeeperSkinUrl, setCustomInnkeeperSkinUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.watchInnkeeperSkin);
    } catch {
      return null;
    }
  });
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingGolem, setIsExportingGolem] = useState(false);
  const [isExportingBuilder, setIsExportingBuilder] = useState(false);
  const [isExportingCharter, setIsExportingCharter] = useState(false);
  const [isExportingWorld, setIsExportingWorld] = useState(false);
  const [isExportingWatch, setIsExportingWatch] = useState(false);
  const [isExportingBuilderKit, setIsExportingBuilderKit] = useState(false);
  const [isExportingTrailKit, setIsExportingTrailKit] = useState(false);
  const [isExportingArchitect, setIsExportingArchitect] = useState(false);
  const [isExportingBundle, setIsExportingBundle] = useState(false);
  const [buildGuideOpen, setBuildGuideOpen] = useState(false);
  const [guideBookOpen, setGuideBookOpen] = useState(false);
  const [guideBookChapter, setGuideBookChapter] = useState<GuideChapterId | undefined>(undefined);
  const [zipPreviewOpen, setZipPreviewOpen] = useState(false);
  const [golemZipPreviewOpen, setGolemZipPreviewOpen] = useState(false);
  const [charterZipPreviewOpen, setCharterZipPreviewOpen] = useState(false);
  const [worldZipPreviewOpen, setWorldZipPreviewOpen] = useState(false);
  const [watchZipPreviewOpen, setWatchZipPreviewOpen] = useState(false);
  const [builderKitZipPreviewOpen, setBuilderKitZipPreviewOpen] = useState(false);
  const [trailKitZipPreviewOpen, setTrailKitZipPreviewOpen] = useState(false);
  const [architectZipPreviewOpen, setArchitectZipPreviewOpen] = useState(false);
  const [workforceZipPreviewOpen, setWorkforceZipPreviewOpen] = useState(false);
  const [isExportingWorkforce, setIsExportingWorkforce] = useState(false);
  const [relationsZipPreviewOpen, setRelationsZipPreviewOpen] = useState(false);
  const [isExportingRelations, setIsExportingRelations] = useState(false);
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

  useEffect(() => {
    try {
      if (customBabyMaleUrl) localStorage.setItem(STORAGE_KEYS.babyMale, customBabyMaleUrl);
      else localStorage.removeItem(STORAGE_KEYS.babyMale);
    } catch {
      // ignore storage quota errors
    }
  }, [customBabyMaleUrl]);

  useEffect(() => {
    try {
      if (customBabyFemaleUrl) localStorage.setItem(STORAGE_KEYS.babyFemale, customBabyFemaleUrl);
      else localStorage.removeItem(STORAGE_KEYS.babyFemale);
    } catch {
      // ignore storage quota errors
    }
  }, [customBabyFemaleUrl]);

  useEffect(() => {
    try {
      if (customHeraldSkinUrl) localStorage.setItem(STORAGE_KEYS.charterHeraldSkin, customHeraldSkinUrl);
      else localStorage.removeItem(STORAGE_KEYS.charterHeraldSkin);
    } catch {
      // ignore storage quota errors
    }
  }, [customHeraldSkinUrl]);

  useEffect(() => {
    try {
      if (customBarnkeeperSkinUrl) localStorage.setItem(STORAGE_KEYS.barnkeeperSkin, customBarnkeeperSkinUrl);
      else localStorage.removeItem(STORAGE_KEYS.barnkeeperSkin);
    } catch {
      // ignore storage quota errors
    }
  }, [customBarnkeeperSkinUrl]);

  useEffect(() => {
    try {
      if (customCaptainSkinUrl) localStorage.setItem(STORAGE_KEYS.watchCaptainSkin, customCaptainSkinUrl);
      else localStorage.removeItem(STORAGE_KEYS.watchCaptainSkin);
    } catch {
      // ignore storage quota errors
    }
  }, [customCaptainSkinUrl]);

  useEffect(() => {
    try {
      if (customInnkeeperSkinUrl) localStorage.setItem(STORAGE_KEYS.watchInnkeeperSkin, customInnkeeperSkinUrl);
      else localStorage.removeItem(STORAGE_KEYS.watchInnkeeperSkin);
    } catch {
      // ignore storage quota errors
    }
  }, [customInnkeeperSkinUrl]);

  const babyTextureOverrides = useMemo(
    () => ({ male: customBabyMaleUrl, female: customBabyFemaleUrl }),
    [customBabyMaleUrl, customBabyFemaleUrl],
  );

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

  const [charterConfig, setCharterConfig] = useState<CharterModConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.charterConfig);
      if (raw) {
        return { ...DEFAULT_CHARTER_MOD_CONFIG, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CHARTER_MOD_CONFIG;
  });

  const [worldConfig, setWorldConfig] = useState<WorldModConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.worldConfig);
      if (raw) {
        return { ...DEFAULT_WORLD_MOD_CONFIG, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_WORLD_MOD_CONFIG;
  });

  const [watchConfig, setWatchConfig] = useState<WatchModConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.watchConfig);
      if (raw) {
        return { ...DEFAULT_WATCH_MOD_CONFIG, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_WATCH_MOD_CONFIG;
  });

  const [builderKitConfig, setBuilderKitConfig] = useState<BuilderKitConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.builderKitConfig);
      if (raw) {
        return { ...DEFAULT_BUILDER_KIT_CONFIG, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_BUILDER_KIT_CONFIG;
  });

  const [trailKitConfig, setTrailKitConfig] = useState<TrailKitConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.trailKitConfig);
      if (raw) {
        return { ...DEFAULT_TRAIL_KIT_CONFIG, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_TRAIL_KIT_CONFIG;
  });

  const [architectConfig, setArchitectConfig] = useState<GrandArchitectConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.architectConfig);
      if (raw) {
        return { ...DEFAULT_GRAND_ARCHITECT_CONFIG, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_GRAND_ARCHITECT_CONFIG;
  });

  const [workforceConfig, setWorkforceConfig] = useState<WorkforceModConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.workforceConfig);
      if (raw) {
        return { ...DEFAULT_WORKFORCE_MOD_CONFIG, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_WORKFORCE_MOD_CONFIG;
  });

  const [relationsConfig, setRelationsConfig] = useState<RelationsModConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.relationsConfig);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_RELATIONS_MOD_CONFIG,
          ...parsed,
          fabricLoaderVersion:
            parsed.fabricLoaderVersion === '0.20.1' ? '0.19.5' : (parsed.fabricLoaderVersion ?? DEFAULT_RELATIONS_MOD_CONFIG.fabricLoaderVersion),
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_RELATIONS_MOD_CONFIG;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.charterConfig, JSON.stringify(charterConfig));
    } catch {
      // ignore
    }
  }, [charterConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.worldConfig, JSON.stringify(worldConfig));
    } catch {
      // ignore
    }
  }, [worldConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.watchConfig, JSON.stringify(watchConfig));
    } catch {
      // ignore
    }
  }, [watchConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.builderKitConfig, JSON.stringify(builderKitConfig));
    } catch {
      // ignore
    }
  }, [builderKitConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.trailKitConfig, JSON.stringify(trailKitConfig));
    } catch {
      // ignore
    }
  }, [trailKitConfig]);

  const handleUpdateCharterConfig = (patch: Partial<CharterModConfig>) => {
    setCharterConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateWorldConfig = (patch: Partial<WorldModConfig>) => {
    setWorldConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateWatchConfig = (patch: Partial<WatchModConfig>) => {
    setWatchConfig((prev) => ({ ...prev, ...patch }));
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

  const charterManifestLoader = useCallback(
    () => buildCharterZipManifest(charterConfig, customHeraldSkinUrl),
    [charterConfig, customHeraldSkinUrl],
  );

  const worldManifestLoader = useCallback(
    () => buildWorldZipManifest(worldConfig, customBarnkeeperSkinUrl),
    [worldConfig, customBarnkeeperSkinUrl],
  );

  const watchManifestLoader = useCallback(
    () => buildWatchZipManifest(watchConfig, customCaptainSkinUrl, customInnkeeperSkinUrl),
    [watchConfig, customCaptainSkinUrl, customInnkeeperSkinUrl],
  );

  const builderKitManifestLoader = useCallback(
    () => buildBuilderKitZipManifest(builderKitConfig),
    [builderKitConfig],
  );

  const trailKitManifestLoader = useCallback(
    () => buildTrailKitZipManifest(trailKitConfig),
    [trailKitConfig],
  );

  const architectManifestLoader = useCallback(
    () => buildGrandArchitectZipManifest(architectConfig),
    [architectConfig],
  );

  const workforceManifestLoader = useCallback(
    () => buildWorkforceZipManifest(workforceConfig),
    [workforceConfig],
  );

  const relationsManifestLoader = useCallback(
    () => buildRelationsZipManifest(relationsConfig),
    [relationsConfig],
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.architectConfig, JSON.stringify(architectConfig));
    } catch {
      // ignore
    }
  }, [architectConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.workforceConfig, JSON.stringify(workforceConfig));
    } catch {
      // ignore
    }
  }, [workforceConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.relationsConfig, JSON.stringify(relationsConfig));
    } catch {
      // ignore
    }
  }, [relationsConfig]);

  const handleExportCharterZip = async () => {
    try {
      setIsExportingCharter(true);
      const { filename, fileCount } = await exportCharterModZip(charterConfig, customHeraldSkinUrl);
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Village Charter mod ZIP archive.',
      );
    } finally {
      setIsExportingCharter(false);
    }
  };

  const handleExportWorldZip = async () => {
    try {
      setIsExportingWorld(true);
      const { filename, fileCount } = await exportWorldModZip(worldConfig, customBarnkeeperSkinUrl);
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Village World mod ZIP archive.',
      );
    } finally {
      setIsExportingWorld(false);
    }
  };

  const handleExportWatchZip = async () => {
    try {
      setIsExportingWatch(true);
      const { filename, fileCount } = await exportWatchModZip(
        watchConfig,
        customCaptainSkinUrl,
        customInnkeeperSkinUrl,
      );
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Village Watch mod ZIP archive.',
      );
    } finally {
      setIsExportingWatch(false);
    }
  };

  const handleExportBuilderKitZip = async () => {
    try {
      setIsExportingBuilderKit(true);
      const { filename, fileCount } = await exportBuilderKitZip(builderKitConfig);
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : "Failed to build Builder's Field Kit ZIP archive.",
      );
    } finally {
      setIsExportingBuilderKit(false);
    }
  };

  const handleExportTrailKitZip = async () => {
    try {
      setIsExportingTrailKit(true);
      const { filename, fileCount } = await exportTrailKitZip(trailKitConfig);
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Trail & Camp Kit ZIP archive.',
      );
    } finally {
      setIsExportingTrailKit(false);
    }
  };

  const handleExportArchitectZip = async () => {
    try {
      setIsExportingArchitect(true);
      const { filename, fileCount } = await exportGrandArchitectZip(architectConfig);
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Grand Architect ZIP archive.',
      );
    } finally {
      setIsExportingArchitect(false);
    }
  };

  const handleExportWorkforceZip = async () => {
    try {
      setIsExportingWorkforce(true);
      const { filename, fileCount } = await exportWorkforceModZip(workforceConfig);
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Village Workforce ZIP archive.',
      );
    } finally {
      setIsExportingWorkforce(false);
    }
  };

  const handleExportRelationsZip = async () => {
    try {
      setIsExportingRelations(true);
      const { filename, fileCount } = await exportRelationsModZip(relationsConfig);
      showToast('success', `Downloaded separate ${filename} (${fileCount} files).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Villager Relations ZIP archive.',
      );
    } finally {
      setIsExportingRelations(false);
    }
  };

  const handleExportZip = async () => {
    try {
      setIsExporting(true);
      const { filename, fileCount } = await exportModZip(
        config,
        customTextureUrl,
        babyTextureOverrides,
      );
      showToast(
        'success',
        `Downloaded ${filename} (${fileCount} files including base.png & baby skins).`,
      );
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
        babyTextureOverrides,
        charterConfig,
        worldConfig,
        customHeraldSkinUrl,
        customBarnkeeperSkinUrl,
        watchConfig,
        customCaptainSkinUrl,
        customInnkeeperSkinUrl,
        builderKitConfig,
        trailKitConfig,
        architectConfig,
        workforceConfig,
        relationsConfig,
      );
      showToast(
        'success',
        `Downloaded ${filename} (${fileCount} files — eleven separate mod folders).`,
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
    <div className="min-h-screen flex flex-col overflow-x-clip bg-morning-canvas dark:bg-dusk-canvas text-morning-ink dark:text-dusk-ink">
      {/* Compact 3-zone Top Bar: Brand · Grouped Nav Dropdowns · Single Export Menu */}
      <header className="sticky top-0 z-30 border-b border-morning-border dark:border-dusk-border bg-morning-surface/96 dark:bg-dusk-surface/96">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTopTab('overview')}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-morning-ink dark:text-dusk-ink whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400"
          >
            VillagerMod Studio
          </button>

          {/* Zone 2: Clean grouped navigation (Home + 3 dropdown menus on desktop, single Mods button on mobile) */}
          <StudioHeaderNav
            activeTopTab={activeTopTab}
            onSelectTab={handleSelectTopTab}
          />

          {/* Zone 3: Single Export Dropdown */}
          <ExportMenu
            onExportVillager={handleExportZip}
            onExportGolem={handleExportGolemZip}
            onExportBuilder={handleExportBuilderZip}
            onExportArchitect={handleExportArchitectZip}
            onExportWorkforce={handleExportWorkforceZip}
            onExportRelations={handleExportRelationsZip}
            onExportCharter={handleExportCharterZip}
            onExportWorld={handleExportWorldZip}
            onExportWatch={handleExportWatchZip}
            onExportBuilderKit={handleExportBuilderKitZip}
            onExportTrailKit={handleExportTrailKitZip}
            onExportBundle={handleExportBundleZip}
            onPreviewVillager={() => setZipPreviewOpen(true)}
            onPreviewGolem={() => setGolemZipPreviewOpen(true)}
            onPreviewBuilder={() => handleOpenBuilder('overview', { openZip: 'preview' })}
            onPreviewArchitect={() => setArchitectZipPreviewOpen(true)}
            onPreviewWorkforce={() => setWorkforceZipPreviewOpen(true)}
            onPreviewRelations={() => setRelationsZipPreviewOpen(true)}
            onPreviewCharter={() => setCharterZipPreviewOpen(true)}
            onPreviewWorld={() => setWorldZipPreviewOpen(true)}
            onPreviewWatch={() => setWatchZipPreviewOpen(true)}
            onPreviewBuilderKit={() => setBuilderKitZipPreviewOpen(true)}
            onPreviewTrailKit={() => setTrailKitZipPreviewOpen(true)}
            onOpenCiGuide={() => setBuildGuideOpen(true)}
            isExportingVillager={isExporting}
            isExportingGolem={isExportingGolem}
            isExportingBuilder={isExportingBuilder}
            isExportingArchitect={isExportingArchitect}
            isExportingWorkforce={isExportingWorkforce}
            isExportingRelations={isExportingRelations}
            isExportingCharter={isExportingCharter}
            isExportingWorld={isExportingWorld}
            isExportingWatch={isExportingWatch}
            isExportingBuilderKit={isExportingBuilderKit}
            isExportingTrailKit={isExportingTrailKit}
            isExportingBundle={isExportingBundle}
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-8">
        {activeTopTab === 'overview' && (
          <OverviewView
            config={config}
            onNavigate={handleNavigate}
            onOpenBuilder={handleOpenBuilder}
            onOpenGuideBook={(chapterId) => {
              setGuideBookChapter(chapterId);
              setGuideBookOpen(true);
            }}
            customTextureUrl={customTextureUrl}
            customBabyMaleUrl={customBabyMaleUrl}
            customBabyFemaleUrl={customBabyFemaleUrl}
            customHeraldSkinUrl={customHeraldSkinUrl}
            customBarnkeeperSkinUrl={customBarnkeeperSkinUrl}
            customCaptainSkinUrl={customCaptainSkinUrl}
            customInnkeeperSkinUrl={customInnkeeperSkinUrl}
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
                customBabyMaleUrl={customBabyMaleUrl}
                customBabyFemaleUrl={customBabyFemaleUrl}
                darkMode={darkMode}
              />
            )}
            {studioSubTab === 'uv' && (
              <UvConverterView
                config={config}
                onUpdateConfig={handleUpdateConfig}
                customTextureUrl={customTextureUrl}
                onCustomTextureChange={setCustomTextureUrl}
                customBabyMaleUrl={customBabyMaleUrl}
                customBabyFemaleUrl={customBabyFemaleUrl}
                onCustomBabyMaleChange={setCustomBabyMaleUrl}
                onCustomBabyFemaleChange={setCustomBabyFemaleUrl}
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

        {activeTopTab === 'architect' && (
          <GrandArchitectView
            config={architectConfig}
            onChange={setArchitectConfig}
            onOpenZipPreview={() => setArchitectZipPreviewOpen(true)}
            onExportZip={handleExportArchitectZip}
            isExporting={isExportingArchitect}
          />
        )}

        {activeTopTab === 'workforce' && (
          <WorkforceModView
            config={workforceConfig}
            onChange={setWorkforceConfig}
            onOpenZipPreview={() => setWorkforceZipPreviewOpen(true)}
            onExportZip={handleExportWorkforceZip}
            isExporting={isExportingWorkforce}
          />
        )}

        {activeTopTab === 'relations' && (
          <RelationsModView
            config={relationsConfig}
            onChange={setRelationsConfig}
            onOpenZipPreview={() => setRelationsZipPreviewOpen(true)}
            onExportZip={handleExportRelationsZip}
            isExporting={isExportingRelations}
            onNavigate={(tab) => {
              setActiveTopTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTopTab === 'charter' && (
          <CharterModView
            config={charterConfig}
            onUpdateConfig={handleUpdateCharterConfig}
            onOpenZipPreview={() => setCharterZipPreviewOpen(true)}
            onExportZip={handleExportCharterZip}
            isExporting={isExportingCharter}
            customSkinUrl={customHeraldSkinUrl}
            onCustomSkinChange={setCustomHeraldSkinUrl}
            darkMode={darkMode}
          />
        )}

        {activeTopTab === 'world' && (
          <WorldModView
            config={worldConfig}
            onUpdateConfig={handleUpdateWorldConfig}
            onOpenZipPreview={() => setWorldZipPreviewOpen(true)}
            onExportZip={handleExportWorldZip}
            isExporting={isExportingWorld}
            customSkinUrl={customBarnkeeperSkinUrl}
            onCustomSkinChange={setCustomBarnkeeperSkinUrl}
            darkMode={darkMode}
          />
        )}

        {activeTopTab === 'watch' && (
          <WatchModView
            config={watchConfig}
            onUpdateConfig={handleUpdateWatchConfig}
            onOpenZipPreview={() => setWatchZipPreviewOpen(true)}
            onExportZip={handleExportWatchZip}
            isExporting={isExportingWatch}
            customCaptainSkinUrl={customCaptainSkinUrl}
            onCustomCaptainSkinChange={setCustomCaptainSkinUrl}
            customInnkeeperSkinUrl={customInnkeeperSkinUrl}
            onCustomInnkeeperSkinChange={setCustomInnkeeperSkinUrl}
            darkMode={darkMode}
          />
        )}

        {activeTopTab === 'builderkit' && (
          <BuilderKitModView
            config={builderKitConfig}
            onChange={setBuilderKitConfig}
            onExportZip={handleExportBuilderKitZip}
            isExporting={isExportingBuilderKit}
            darkMode={darkMode}
          />
        )}

        {activeTopTab === 'trailkit' && (
          <TrailKitModView
            config={trailKitConfig}
            onChange={setTrailKitConfig}
            onExportZip={handleExportTrailKitZip}
            isExporting={isExportingTrailKit}
            darkMode={darkMode}
          />
        )}
      </main>

      <BuildGuideModal
        open={buildGuideOpen}
        onClose={() => setBuildGuideOpen(false)}
        config={config}
        golemConfig={golemConfig}
        charterConfig={charterConfig}
        worldConfig={worldConfig}
        watchConfig={watchConfig}
        builderKitConfig={builderKitConfig}
        trailKitConfig={trailKitConfig}
        ciPrefs={ciPrefs}
        onUpdateCiPrefs={handleUpdateCiPrefs}
        onExportZip={handleExportZip}
        isExporting={isExporting}
        onExportBundle={handleExportBundleZip}
        isExportingBundle={isExportingBundle}
      />

      <ModGuideBookView
        open={guideBookOpen}
        initialChapterId={guideBookChapter}
        onClose={() => setGuideBookOpen(false)}
        onOpenWorkspace={(tab) => {
          setActiveTopTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <ZipPreviewDrawer
        open={zipPreviewOpen}
        onClose={() => setZipPreviewOpen(false)}
        config={config}
        customTextureUrl={customTextureUrl}
        babyTextureOverrides={babyTextureOverrides}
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

      <ZipPreviewDrawer
        open={charterZipPreviewOpen}
        onClose={() => setCharterZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportCharterZip}
        isExporting={isExportingCharter}
        title="Standalone Village Charter & Life ZIP Preview"
        footerNote="Standalone villagecharter Fabric 26.2 project — includes Town Herald skin, charter lectern, border banner, claim key, oak table, festival pole, and GitHub Actions workflow."
        defaultPngName="charter_herald.png"
        manifestLoader={charterManifestLoader}
      />

      <ZipPreviewDrawer
        open={worldZipPreviewOpen}
        onClose={() => setWorldZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportWorldZip}
        isExporting={isExportingWorld}
        title="Standalone Village World & Weather ZIP Preview"
        footerNote="Standalone villageworld Fabric 26.2 project — includes Barnkeeper profession & skin, Feed Trough, Surveyor's Post, Road Lantern, Signpost, Storm Umbrella, and GitHub Actions workflow."
        defaultPngName="barnkeeper.png"
        manifestLoader={worldManifestLoader}
      />

      <ZipPreviewDrawer
        open={watchZipPreviewOpen}
        onClose={() => setWatchZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportWatchZip}
        isExporting={isExportingWatch}
        title="Standalone Village Watch & Hearth ZIP Preview"
        footerNote="Standalone villagewatch Fabric 26.2 project — includes Watch Captain & Innkeeper skins, Guard Post, Training Dummy, Hearth Kettle, Notice Board, Watch Horn, Hearth Stew, and GitHub Actions workflow."
        defaultPngName="watch_captain.png"
        manifestLoader={watchManifestLoader}
      />

      <ZipPreviewDrawer
        open={builderKitZipPreviewOpen}
        onClose={() => setBuilderKitZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportBuilderKitZip}
        isExporting={isExportingBuilderKit}
        title="Standalone Builder's Field Kit ZIP Preview"
        footerNote="Standalone builderkit Fabric 26.2 project — Symmetry Wand, Tape Measure, Chalk Stick, Marker Post, Moss Brush, Torch Launcher, Lantern Pole, and GitHub Actions workflow."
        defaultPngName="symmetry_wand.png"
        manifestLoader={builderKitManifestLoader}
      />

      <ZipPreviewDrawer
        open={trailKitZipPreviewOpen}
        onClose={() => setTrailKitZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportTrailKitZip}
        isExporting={isExportingTrailKit}
        title="Standalone Trail & Camp Kit ZIP Preview"
        footerNote="Standalone trailkit Fabric 26.2 project — Toolbelt, Timber Saw, Leaf Rake, Pocket Satchel, Deposit Lectern, Picnic Blanket, Roasting Stick, Thermos Flask, and GitHub Actions workflow."
        defaultPngName="toolbelt.png"
        manifestLoader={trailKitManifestLoader}
      />

      <ZipPreviewDrawer
        open={architectZipPreviewOpen}
        onClose={() => setArchitectZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportArchitectZip}
        isExporting={isExportingArchitect}
        title="Standalone Grand Architect ZIP Preview"
        footerNote="Standalone grandarchitect Fabric 26.2 project — 11 monuments across 4 categories, validated JSON blueprint importer, phased Mason crew scheduler, Supply Depot scanner, and GitHub Actions workflow."
        defaultPngName="icon.png"
        manifestLoader={architectManifestLoader}
      />

      <ZipPreviewDrawer
        open={workforceZipPreviewOpen}
        onClose={() => setWorkforceZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportWorkforceZip}
        isExporting={isExportingWorkforce}
        title="Standalone Village Workforce ZIP Preview"
        footerNote="Standalone villageworkforce Fabric 26.2 project — 18 specialist villager professions across 4 guilds, 56 pixel PNG assets, 19 crafting recipes, GUI panels for every workstation and villager, 8-page Workforce Codex, and GitHub Actions .jar workflow."
        defaultPngName="icon.png"
        manifestLoader={workforceManifestLoader}
      />

      <ZipPreviewDrawer
        open={relationsZipPreviewOpen}
        onClose={() => setRelationsZipPreviewOpen(false)}
        config={config}
        onExportZip={handleExportRelationsZip}
        isExporting={isExportingRelations}
        title="Standalone Villager Relations ZIP Preview"
        footerNote="Standalone villagerrelations Fabric 26.2 project extracted from Akshat980jain/New-18-mods — 62 source files, 18 real Faithful-style PNG assets, 3 GUIs, 7-page Guide Book, 9 GameTests, and GitHub Actions .jar workflow."
        defaultPngName="icon.png"
        manifestLoader={relationsManifestLoader}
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
