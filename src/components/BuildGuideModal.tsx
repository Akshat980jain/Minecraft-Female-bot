import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Layers,
  RotateCcw,
  Terminal,
  X,
} from 'lucide-react';
import type { ModConfig } from '../types/mod';
import type { GolemModConfig } from '../types/golemMod';
import {
  DEFAULT_CHARTER_MOD_CONFIG,
  DEFAULT_WATCH_MOD_CONFIG,
  DEFAULT_WORLD_MOD_CONFIG,
  sanitizeExpansionModId,
  type CharterModConfig,
  type WatchModConfig,
  type WorldModConfig,
} from '../types/expansionMods';
import {
  DEFAULT_BUILDER_KIT_CONFIG,
  DEFAULT_TRAIL_KIT_CONFIG,
  type BuilderKitConfig,
  type TrailKitConfig,
} from '../types/toolkitMods';
import { sanitizeModId } from '../utils/modGenerator';
import { sanitizeGolemModId } from '../utils/golemModGenerator';
import {
  buildGitHubRepoUrls,
  buildGitPushCommands,
  buildMonoRepoWorkflowYaml,
  buildReleaseTagCommands,
  buildSingleModWorkflowYaml,
  DEFAULT_GITHUB_CI_PREFS,
  resolveGradleVersion,
  type ExtraMonoRepoMod,
  type GitHubCiPreferences,
} from '../utils/githubCiGenerator';

interface BuildGuideModalProps {
  open: boolean;
  onClose: () => void;
  config: ModConfig;
  golemConfig: GolemModConfig;
  charterConfig?: CharterModConfig;
  worldConfig?: WorldModConfig;
  watchConfig?: WatchModConfig;
  builderKitConfig?: BuilderKitConfig;
  trailKitConfig?: TrailKitConfig;
  ciPrefs: GitHubCiPreferences;
  onUpdateCiPrefs: (patch: Partial<GitHubCiPreferences>) => void;
  onExportZip: () => void;
  isExporting: boolean;
  onExportBundle: () => void;
  isExportingBundle: boolean;
}

type GuideTab = 'monorepo' | 'workflow' | 'single' | 'windows' | 'unix';

const READINESS_STEPS: { id: string; title: string; detail: string }[] = [
  {
    id: 'files',
    title: 'Repo contains all 8 mod folders & workflow',
    detail: 'Confirm villagergender, golemfamily, builder_villager, villagecharter, villageworld, villagewatch, builderkit, trailkit folders and .github/workflows/build-all.yml are present at the repo root.',
  },
  {
    id: 'permissions',
    title: 'Enable Read & write workflow permissions',
    detail: 'In GitHub Settings → Actions → General, allow workflows to publish Releases and commit generated wrapper files.',
  },
  {
    id: 'push',
    title: 'Push to main (or sync from studio)',
    detail: 'Trigger the first GitHub Actions run automatically on push, or run manually from the Actions tab.',
  },
  {
    id: 'wrapper',
    title: 'Verify green build & wrapper commit',
    detail: 'CI bootstraps gradle-wrapper.jar automatically on first run and commits it back with [skip ci].',
  },
  {
    id: 'release',
    title: 'Download all 8 .jar files from Releases',
    detail: 'Grab all eight standalone .jar files (not -sources.jar) and place them in your Minecraft mods/ folder with Fabric API.',
  },
];

function CopyBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable in restricted iframe
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-400">
        <span className="font-mono truncate">{label || 'Command'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-800 text-slate-200 cursor-pointer shrink-0 whitespace-nowrap"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre">
        {code}
      </pre>
    </div>
  );
}

export function BuildGuideModal({
  open,
  onClose,
  config,
  golemConfig,
  charterConfig = DEFAULT_CHARTER_MOD_CONFIG,
  worldConfig = DEFAULT_WORLD_MOD_CONFIG,
  watchConfig = DEFAULT_WATCH_MOD_CONFIG,
  builderKitConfig = DEFAULT_BUILDER_KIT_CONFIG,
  trailKitConfig = DEFAULT_TRAIL_KIT_CONFIG,
  ciPrefs,
  onUpdateCiPrefs,
  onExportZip,
  isExporting,
  onExportBundle,
  isExportingBundle,
}: BuildGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>('monorepo');
  const [selectedSingleMod, setSelectedSingleMod] = useState<'villager' | 'golem' | 'builder' | 'charter' | 'world' | 'watch' | 'builderkit' | 'trailkit'>('builder');
  const modId = sanitizeModId(config.modId);
  const golemModId = sanitizeGolemModId(golemConfig.modId);
  const charterModId = sanitizeExpansionModId(charterConfig.modId, 'villagecharter');
  const worldModId = sanitizeExpansionModId(worldConfig.modId, 'villageworld');
  const watchModId = sanitizeExpansionModId(watchConfig.modId, 'villagewatch');
  const builderKitModId = sanitizeExpansionModId(builderKitConfig.modId, 'builderkit');
  const trailKitModId = sanitizeExpansionModId(trailKitConfig.modId, 'trailkit');
  const villagerFolder = `${modId}-${config.minecraftVersion}`;
  const rawGolemFolder = `${golemModId}-${golemConfig.minecraftVersion}`;
  const golemFolder =
    rawGolemFolder === villagerFolder ? `${rawGolemFolder}-golem` : rawGolemFolder;
  const builderModId = 'builder_villager';
  const builderMcVersion = '26.2';
  const builderFolder = `${builderModId}-${builderMcVersion}`;
  const charterFolder = `${charterModId}-${charterConfig.minecraftVersion}`;
  const worldFolder = `${worldModId}-${worldConfig.minecraftVersion}`;
  const watchFolder = `${watchModId}-${watchConfig.minecraftVersion}`;
  const builderKitFolder = `${builderKitModId}-${builderKitConfig.minecraftVersion}`;
  const trailKitFolder = `${trailKitModId}-${trailKitConfig.minecraftVersion}`;

  const urls = useMemo(() => buildGitHubRepoUrls(ciPrefs), [ciPrefs]);
  const villagerGradle = resolveGradleVersion(config.targetMcVersion);
  const golemGradle = resolveGradleVersion(golemConfig.targetMcVersion);
  const builderGradle = resolveGradleVersion(builderMcVersion);
  const charterGradle = resolveGradleVersion(charterConfig.targetMcVersion);
  const worldGradle = resolveGradleVersion(worldConfig.targetMcVersion);
  const watchGradle = resolveGradleVersion(watchConfig.targetMcVersion);
  const builderKitGradle = resolveGradleVersion(builderKitConfig.targetMcVersion);
  const trailKitGradle = resolveGradleVersion(trailKitConfig.targetMcVersion);

  const extraMods = useMemo<ExtraMonoRepoMod[]>(
    () => [
      {
        jobKey: 'charter',
        modId: charterModId,
        modName: charterConfig.modName,
        modVersion: charterConfig.modVersion,
        mcVersion: charterConfig.minecraftVersion,
        targetMcVersion: charterConfig.targetMcVersion,
        fabricLoaderVersion: charterConfig.fabricLoaderVersion,
        javaTarget: charterConfig.javaTarget,
        folder: charterFolder,
      },
      {
        jobKey: 'world',
        modId: worldModId,
        modName: worldConfig.modName,
        modVersion: worldConfig.modVersion,
        mcVersion: worldConfig.minecraftVersion,
        targetMcVersion: worldConfig.targetMcVersion,
        fabricLoaderVersion: worldConfig.fabricLoaderVersion,
        javaTarget: worldConfig.javaTarget,
        folder: worldFolder,
      },
      {
        jobKey: 'watch',
        modId: watchModId,
        modName: watchConfig.modName,
        modVersion: watchConfig.modVersion,
        mcVersion: watchConfig.minecraftVersion,
        targetMcVersion: watchConfig.targetMcVersion,
        fabricLoaderVersion: watchConfig.fabricLoaderVersion,
        javaTarget: watchConfig.javaTarget,
        folder: watchFolder,
      },
      {
        jobKey: 'builderkit',
        modId: builderKitModId,
        modName: builderKitConfig.modName,
        modVersion: builderKitConfig.modVersion,
        mcVersion: builderKitConfig.minecraftVersion,
        targetMcVersion: builderKitConfig.targetMcVersion,
        fabricLoaderVersion: builderKitConfig.fabricLoaderVersion,
        javaTarget: builderKitConfig.javaTarget,
        folder: builderKitFolder,
      },
      {
        jobKey: 'trailkit',
        modId: trailKitModId,
        modName: trailKitConfig.modName,
        modVersion: trailKitConfig.modVersion,
        mcVersion: trailKitConfig.minecraftVersion,
        targetMcVersion: trailKitConfig.targetMcVersion,
        fabricLoaderVersion: trailKitConfig.fabricLoaderVersion,
        javaTarget: trailKitConfig.javaTarget,
        folder: trailKitFolder,
      },
    ],
    [
      charterModId, charterConfig, charterFolder,
      worldModId, worldConfig, worldFolder,
      watchModId, watchConfig, watchFolder,
      builderKitModId, builderKitConfig, builderKitFolder,
      trailKitModId, trailKitConfig, trailKitFolder,
    ],
  );

  const singleModMeta = useMemo(() => {
    if (selectedSingleMod === 'golem') {
      return {
        id: golemModId,
        label: 'Golem Family',
        mcVersion: golemConfig.minecraftVersion,
        targetMcVersion: golemConfig.targetMcVersion,
        javaTarget: golemConfig.javaTarget,
        gradleVersion: golemGradle,
        folder: golemFolder,
      };
    }
    if (selectedSingleMod === 'builder') {
      return {
        id: builderModId,
        label: 'Builder Villager',
        mcVersion: builderMcVersion,
        targetMcVersion: builderMcVersion,
        javaTarget: '25',
        gradleVersion: builderGradle,
        folder: builderFolder,
      };
    }
    if (selectedSingleMod === 'charter') {
      return {
        id: charterModId,
        label: 'Village Charter & Life',
        mcVersion: charterConfig.minecraftVersion,
        targetMcVersion: charterConfig.targetMcVersion,
        javaTarget: charterConfig.javaTarget,
        gradleVersion: charterGradle,
        folder: charterFolder,
      };
    }
    if (selectedSingleMod === 'world') {
      return {
        id: worldModId,
        label: 'Village World & Weather',
        mcVersion: worldConfig.minecraftVersion,
        targetMcVersion: worldConfig.targetMcVersion,
        javaTarget: worldConfig.javaTarget,
        gradleVersion: worldGradle,
        folder: worldFolder,
      };
    }
    if (selectedSingleMod === 'watch') {
      return {
        id: watchModId,
        label: 'Village Watch & Hearth',
        mcVersion: watchConfig.minecraftVersion,
        targetMcVersion: watchConfig.targetMcVersion,
        javaTarget: watchConfig.javaTarget,
        gradleVersion: watchGradle,
        folder: watchFolder,
      };
    }
    if (selectedSingleMod === 'builderkit') {
      return {
        id: builderKitModId,
        label: "Builder's Field Kit",
        mcVersion: builderKitConfig.minecraftVersion,
        targetMcVersion: builderKitConfig.targetMcVersion,
        javaTarget: builderKitConfig.javaTarget,
        gradleVersion: builderKitGradle,
        folder: builderKitFolder,
      };
    }
    if (selectedSingleMod === 'trailkit') {
      return {
        id: trailKitModId,
        label: 'Trail & Camp Kit',
        mcVersion: trailKitConfig.minecraftVersion,
        targetMcVersion: trailKitConfig.targetMcVersion,
        javaTarget: trailKitConfig.javaTarget,
        gradleVersion: trailKitGradle,
        folder: trailKitFolder,
      };
    }
    return {
      id: modId,
      label: 'Villager Gender',
      mcVersion: config.minecraftVersion,
      targetMcVersion: config.targetMcVersion,
      javaTarget: config.javaTarget,
      gradleVersion: villagerGradle,
      folder: villagerFolder,
    };
  }, [
    selectedSingleMod,
    golemModId,
    golemConfig.minecraftVersion,
    golemConfig.targetMcVersion,
    golemConfig.javaTarget,
    golemGradle,
    golemFolder,
    builderGradle,
    builderFolder,
    charterModId,
    charterConfig.minecraftVersion,
    charterConfig.targetMcVersion,
    charterConfig.javaTarget,
    charterGradle,
    charterFolder,
    worldModId,
    worldConfig.minecraftVersion,
    worldConfig.targetMcVersion,
    worldConfig.javaTarget,
    worldGradle,
    worldFolder,
    watchModId,
    watchConfig.minecraftVersion,
    watchConfig.targetMcVersion,
    watchConfig.javaTarget,
    watchGradle,
    watchFolder,
    builderKitModId,
    builderKitConfig.minecraftVersion,
    builderKitConfig.targetMcVersion,
    builderKitConfig.javaTarget,
    builderKitGradle,
    builderKitFolder,
    trailKitModId,
    trailKitConfig.minecraftVersion,
    trailKitConfig.targetMcVersion,
    trailKitConfig.javaTarget,
    trailKitGradle,
    trailKitFolder,
    modId,
    config.minecraftVersion,
    config.targetMcVersion,
    config.javaTarget,
    villagerGradle,
    villagerFolder,
  ]);

  const singleWorkflowYaml = useMemo(
    () =>
      buildSingleModWorkflowYaml({
        modId: singleModMeta.id,
        minecraftVersion: singleModMeta.mcVersion,
        targetMcVersion: singleModMeta.targetMcVersion,
        javaTarget: singleModMeta.javaTarget,
        options: {
          autoCommitWrapper: ciPrefs.autoCommitWrapper,
          publishRollingRelease: ciPrefs.publishRollingRelease,
          defaultBranch: ciPrefs.defaultBranch,
        },
      }),
    [
      singleModMeta,
      ciPrefs.autoCommitWrapper,
      ciPrefs.publishRollingRelease,
      ciPrefs.defaultBranch,
    ],
  );

  const workflowYaml = useMemo(
    () =>
      buildMonoRepoWorkflowYaml({
        villagerModId: modId,
        villagerMcVersion: config.minecraftVersion,
        villagerTargetMcVersion: config.targetMcVersion,
        villagerJavaTarget: config.javaTarget,
        villagerFolder,
        golemModId,
        golemMcVersion: golemConfig.minecraftVersion,
        golemTargetMcVersion: golemConfig.targetMcVersion,
        golemJavaTarget: golemConfig.javaTarget,
        golemFolder,
        builderModId,
        builderMcVersion,
        builderTargetMcVersion: builderMcVersion,
        builderJavaTarget: '25',
        builderFolder,
        extraMods,
        options: {
          autoCommitWrapper: ciPrefs.autoCommitWrapper,
          publishRollingRelease: ciPrefs.publishRollingRelease,
          defaultBranch: ciPrefs.defaultBranch,
        },
      }),
    [
      modId,
      config.minecraftVersion,
      config.targetMcVersion,
      config.javaTarget,
      villagerFolder,
      golemModId,
      golemConfig.minecraftVersion,
      golemConfig.targetMcVersion,
      golemConfig.javaTarget,
      golemFolder,
      extraMods,
      ciPrefs.autoCommitWrapper,
      ciPrefs.publishRollingRelease,
      ciPrefs.defaultBranch,
    ],
  );

  const pushCommands = useMemo(() => buildGitPushCommands({ prefs: ciPrefs }), [ciPrefs]);
  const tagCommands = useMemo(
    () => buildReleaseTagCommands(`v${config.modVersion || '1.0.0'}`),
    [config.modVersion],
  );

  const completedCount = READINESS_STEPS.filter((s) =>
    ciPrefs.completedChecklistIds.includes(s.id),
  ).length;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleChecklist = (id: string) => {
    const exists = ciPrefs.completedChecklistIds.includes(id);
    onUpdateCiPrefs({
      completedChecklistIds: exists
        ? ciPrefs.completedChecklistIds.filter((item) => item !== id)
        : [...ciPrefs.completedChecklistIds, id],
    });
  };

  const handleDownloadWorkflow = () => {
    const blob = new Blob([workflowYaml], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'build-all.yml';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadSingleWorkflow = () => {
    const blob = new Blob([singleWorkflowYaml], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${singleModMeta.id}-build.yml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const testCommands = `/${modId} breedstatus\n/${modId} breed\n/${golemModId} info\n/${charterModId} status\n/${worldModId} status\n/${watchModId} status\n/${builderKitModId} status\n/${trailKitModId} status\n# Builder Villager: place Foreman's Desk + Builder's Workbench, enter X / Y / Z + N/E/S/W, dispatch`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="build-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-pine-700 dark:text-emerald-400">
              <GitBranch className="w-3.5 h-3.5 shrink-0" />
              <span>GitHub Actions &amp; Gradle CI Guide</span>
            </div>
            <h2
              id="build-guide-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              Build &amp; Release All 8 Mod JARs on GitHub
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {villagerFolder} · {golemFolder} · {builderFolder} · {charterFolder} · {worldFolder} · {watchFolder} · {builderKitFolder} · {trailKitFolder} (Gradle {villagerGradle})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close GitHub CI guide"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-sm text-slate-700 dark:text-slate-300">
          {/* Repository Identity & Workflow Options */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                GitHub username
              </span>
              <input
                type="text"
                value={ciPrefs.githubOwner}
                onChange={(e) => onUpdateCiPrefs({ githubOwner: e.target.value })}
                placeholder="Akshat980jain"
                className="w-full px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono focus-visible:outline-2 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Repository name
              </span>
              <input
                type="text"
                value={ciPrefs.githubRepo}
                onChange={(e) => onUpdateCiPrefs({ githubRepo: e.target.value })}
                placeholder="Minecraft-Female-bot"
                className="w-full px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono focus-visible:outline-2 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Default branch
              </span>
              <input
                type="text"
                value={ciPrefs.defaultBranch}
                onChange={(e) => onUpdateCiPrefs({ defaultBranch: e.target.value })}
                placeholder="main"
                className="w-full px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono focus-visible:outline-2 focus-visible:outline-pine-700 dark:focus-visible:outline-emerald-400"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-3 border-b border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={ciPrefs.autoCommitWrapper}
                  onChange={(e) => onUpdateCiPrefs({ autoCommitWrapper: e.target.checked })}
                  className="rounded border-slate-300 dark:border-slate-700 accent-pine-700"
                />
                <span>Auto-commit Gradle wrapper ([skip ci])</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={ciPrefs.publishRollingRelease}
                  onChange={(e) => onUpdateCiPrefs({ publishRollingRelease: e.target.checked })}
                  className="rounded border-slate-300 dark:border-slate-700 accent-pine-700"
                />
                <span>Publish rolling latest release on push</span>
              </label>
            </div>
            <button
              type="button"
              onClick={() => onUpdateCiPrefs(DEFAULT_GITHUB_CI_PREFS)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset defaults
            </button>
          </div>

          {/* Direct repo quick links */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <a
              href={urls.actionsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-pine-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Actions tab
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
            <a
              href={urls.releasesUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-pine-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Releases page
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
            <a
              href={urls.settingsActionsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-pine-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Workflow permissions
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Build guide sections"
            className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
          >
            {(
              [
                { id: 'monorepo', label: 'GitHub Mono-Repo' },
                { id: 'workflow', label: 'Workflow YAML' },
                { id: 'single', label: 'Single Mod' },
                { id: 'windows', label: 'Windows' },
                { id: 'unix', label: 'macOS / Linux' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'monorepo' && (
            <div className="space-y-4 text-xs leading-relaxed">
              <p className="text-slate-600 dark:text-slate-400">
                All eight Fabric mods stay <strong>100% separate</strong> inside one repository (<code className="font-mono text-slate-900 dark:text-slate-100">{villagerFolder}/</code>, <code className="font-mono text-slate-900 dark:text-slate-100">{golemFolder}/</code>, <code className="font-mono text-slate-900 dark:text-slate-100">{builderFolder}/</code>, <code className="font-mono text-slate-900 dark:text-slate-100">{charterFolder}/</code>, <code className="font-mono text-slate-900 dark:text-slate-100">{worldFolder}/</code>, <code className="font-mono text-slate-900 dark:text-slate-100">{watchFolder}/</code>, <code className="font-mono text-slate-900 dark:text-slate-100">{builderKitFolder}/</code>, and <code className="font-mono text-slate-900 dark:text-slate-100">{trailKitFolder}/</code>). GitHub Actions checks for <code className="font-mono">gradle/wrapper/gradle-wrapper.jar</code>, generates it automatically when missing, compiles all eight <code className="font-mono">.jar</code> files in parallel, and publishes them to Artifacts and Releases.
              </p>

              <CopyBlock label="Push mono-repo bundle to GitHub" code={pushCommands} />
              <CopyBlock label="Create a versioned GitHub Release (optional)" code={tagCommands} />

              {/* Persistent Readiness Checklist */}
              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Setup checklist
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {completedCount}/{READINESS_STEPS.length} complete
                  </span>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  {READINESS_STEPS.map((step) => {
                    const checked = ciPrefs.completedChecklistIds.includes(step.id);
                    return (
                      <label
                        key={step.id}
                        className="flex items-start gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChecklist(step.id)}
                          className="mt-0.5 rounded border-slate-300 dark:border-slate-700 accent-pine-700 shrink-0"
                        />
                        <span className="min-w-0 space-y-0.5">
                          <span
                            className={`block text-xs font-medium ${
                              checked
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {step.title}
                          </span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                            {step.detail}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'workflow' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Live preview of <code className="font-mono text-slate-900 dark:text-slate-100">.github/workflows/build-all.yml</code> matching your toggles above.
                </span>
                <button
                  type="button"
                  onClick={handleDownloadWorkflow}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download YAML
                </button>
              </div>
              <CopyBlock label=".github/workflows/build-all.yml" code={workflowYaml} />
            </div>
          )}

          {tab === 'single' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {(
                    [
                      { id: 'villager', label: modId },
                      { id: 'golem', label: golemModId },
                      { id: 'builder', label: builderModId },
                      { id: 'charter', label: charterModId },
                      { id: 'world', label: worldModId },
                      { id: 'watch', label: watchModId },
                      { id: 'builderkit', label: builderKitModId },
                      { id: 'trailkit', label: trailKitModId },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedSingleMod(item.id)}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        selectedSingleMod === item.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleDownloadSingleWorkflow}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {singleModMeta.id} build.yml
                </button>
              </div>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  Export the standalone <strong>{singleModMeta.label}</strong> ZIP (<code className="font-mono">{singleModMeta.id}</code>). Every standalone ZIP includes the same <code className="font-mono">.github/workflows/build.yml</code>, <code className="font-mono">.gitignore</code>, and <code className="font-mono">.gitattributes</code>.
                </li>
                <li>
                  Push all extracted files (including hidden <code className="font-mono">.github/</code>) to its repository and enable <strong>Settings → Actions → General → Read and write permissions</strong>.
                </li>
                <li>
                  Actions checks for <code className="font-mono">gradle/wrapper/gradle-wrapper.jar</code>, runs <code className="font-mono">gradle wrapper --gradle-version {singleModMeta.gradleVersion}</code> if missing, builds with <code className="font-mono">./gradlew build --no-daemon</code>, uploads <code className="font-mono">{singleModMeta.id}-fabric-{singleModMeta.mcVersion}-jar</code>, and publishes the <code className="font-mono">.jar</code> to Releases.
                </li>
              </ol>
              <CopyBlock
                label={`Push standalone ${singleModMeta.id}`}
                code={`git init\ngit add .\ngit commit -m "Initial ${singleModMeta.id} Fabric ${singleModMeta.mcVersion} mod"\ngit branch -M ${ciPrefs.defaultBranch || 'main'}\ngit remote add origin https://github.com/${urls.owner}/${singleModMeta.id}.git\ngit push -u origin ${ciPrefs.defaultBranch || 'main'}`}
              />
              <CopyBlock label={`${singleModMeta.folder}/.github/workflows/build.yml`} code={singleWorkflowYaml} />
            </div>
          )}

          {tab === 'windows' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  Install <strong>Eclipse Temurin JDK {config.javaTarget}</strong> and confirm <code className="font-mono">java -version</code>.
                </li>
                <li>
                  Wait for the first GitHub Actions run to commit <code className="font-mono">gradle-wrapper.jar</code> (or run <code className="font-mono">gradle wrapper --gradle-version {villagerGradle}</code> once locally; <code className="font-mono">{builderFolder}/</code> already bundles it).
                </li>
                <li>
                  Build each mod folder independently and copy the main <code className="font-mono">.jar</code> plus Fabric API into <code className="font-mono">%APPDATA%\.minecraft\mods</code>.
                </li>
              </ol>
              <CopyBlock
                label="PowerShell"
                code={`cd ${villagerFolder}\n.\\gradlew.bat build\n\ncd ..\\${golemFolder}\n.\\gradlew.bat build\n\ncd ..\\${builderFolder}\n.\\gradlew.bat build\n\ncd ..\\${charterFolder}\n.\\gradlew.bat build\n\ncd ..\\${worldFolder}\n.\\gradlew.bat build\n\ncd ..\\${watchFolder}\n.\\gradlew.bat build\n\ncd ..\\${builderKitFolder}\n.\\gradlew.bat build\n\ncd ..\\${trailKitFolder}\n.\\gradlew.bat build`}
              />
            </div>
          )}

          {tab === 'unix' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  Install <strong>JDK {config.javaTarget}</strong> and verify <code className="font-mono">java -version</code>.
                </li>
                <li>
                  Pull the branch after the first GitHub Actions run (so every folder has <code className="font-mono">gradle-wrapper.jar</code>) and build each folder separately.
                </li>
                <li>
                  Copy the main <code className="font-mono">.jar</code> (ignore <code className="font-mono">-sources.jar</code>) and Fabric API into your Minecraft <code className="font-mono">mods/</code> folder.
                </li>
              </ol>
              <CopyBlock
                label="Terminal"
                code={`cd ${villagerFolder} && chmod +x gradlew && ./gradlew build\ncd ../${golemFolder} && chmod +x gradlew && ./gradlew build\ncd ../${builderFolder} && chmod +x gradlew && ./gradlew build\ncd ../${charterFolder} && chmod +x gradlew && ./gradlew build\ncd ../${worldFolder} && chmod +x gradlew && ./gradlew build\ncd ../${watchFolder} && chmod +x gradlew && ./gradlew build\ncd ../${builderKitFolder} && chmod +x gradlew && ./gradlew build\ncd ../${trailKitFolder} && chmod +x gradlew && ./gradlew build`}
              />
            </div>
          )}

          <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <Terminal className="w-3.5 h-3.5 text-slate-500" />
              <span>Quick In-Game Diagnostic Commands</span>
            </div>
            <CopyBlock label="Singleplayer with Cheats / Ops" code={testCommands} />
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            Includes <code className="font-mono">README.md</code> &amp; <code className="font-mono">build-all.yml</code>
          </span>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isExporting || isExportingBundle}
              onClick={onExportZip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Packaging…' : 'Villager ZIP'}
            </button>
            <button
              type="button"
              disabled={isExporting || isExportingBundle}
              onClick={onExportBundle}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-pine-700 hover:bg-pine-800 disabled:opacity-60 text-white cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              {isExportingBundle ? 'Bundling…' : 'Download All 8 (.zip)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
