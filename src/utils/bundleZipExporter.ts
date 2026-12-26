import JSZip from 'jszip';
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
import { sanitizeModId } from './modGenerator';
import { sanitizeGolemModId } from './golemModGenerator';
import {
  buildGitAttributes,
  buildMonoRepoReadme,
  buildMonoRepoWorkflowYaml,
  buildRootGitIgnore,
  type ExtraMonoRepoMod,
  type GitHubCiPreferences,
} from './githubCiGenerator';
import { buildModZipManifest, type ModZipManifest, type ZipManifestEntry } from './zipExporter';
import type { BabyTextureOverrides } from './babyTextures';
import { buildGolemZipManifest } from './golemZipExporter';
import {
  DEFAULT_BUILDER_KIT_CONFIG,
  DEFAULT_TRAIL_KIT_CONFIG,
  type BuilderKitConfig,
  type TrailKitConfig,
} from '../types/toolkitMods';
import {
  buildCharterZipManifest,
  buildWatchZipManifest,
  buildWorldZipManifest,
} from './expansionZipExporter';
import {
  buildBuilderKitZipManifest,
  buildTrailKitZipManifest,
} from './toolkitZipExporter';
import { buildBuilderZipManifest } from '../builder/modgen/projectBuilder';
import { DEFAULT_MOD_OPTIONS as DEFAULT_BUILDER_MOD_OPTIONS, type ModBundleOptions } from '../builder/modgen/types';

const textEncoder = new TextEncoder();

export interface BundleMeta {
  filename: string;
  villagerFolder: string;
  golemFolder: string;
  builderFolder: string;
  charterFolder: string;
  worldFolder: string;
  watchFolder: string;
  builderKitFolder: string;
  trailKitFolder: string;
  readme: string;
  workflowYaml: string;
  gitignore: string;
  gitattributes: string;
}

function uniqueFolder(base: string, suffix: string, used: Set<string>): string {
  const candidate = used.has(base) ? `${base}-${suffix}` : base;
  used.add(candidate);
  return candidate;
}

export function buildBundleMeta(
  villagerConfig: ModConfig,
  golemConfig: GolemModConfig,
  ciPrefs?: Partial<GitHubCiPreferences>,
  builderOptions: ModBundleOptions = DEFAULT_BUILDER_MOD_OPTIONS,
  charterConfig: CharterModConfig = DEFAULT_CHARTER_MOD_CONFIG,
  worldConfig: WorldModConfig = DEFAULT_WORLD_MOD_CONFIG,
  watchConfig: WatchModConfig = DEFAULT_WATCH_MOD_CONFIG,
  builderKitConfig: BuilderKitConfig = DEFAULT_BUILDER_KIT_CONFIG,
  trailKitConfig: TrailKitConfig = DEFAULT_TRAIL_KIT_CONFIG,
): BundleMeta {
  const villagerModId = sanitizeModId(villagerConfig.modId);
  const golemModId = sanitizeGolemModId(golemConfig.modId);
  const builderModId = builderOptions.modId.replace(/[^a-z0-9_]/g, '') || 'builder_villager';
  const charterModId = sanitizeExpansionModId(charterConfig.modId, 'villagecharter');
  const worldModId = sanitizeExpansionModId(worldConfig.modId, 'villageworld');
  const watchModId = sanitizeExpansionModId(watchConfig.modId, 'villagewatch');
  const builderKitModId = sanitizeExpansionModId(builderKitConfig.modId, 'builderkit');
  const trailKitModId = sanitizeExpansionModId(trailKitConfig.modId, 'trailkit');

  const usedFolders = new Set<string>();
  const villagerFolder = uniqueFolder(`${villagerModId}-${villagerConfig.minecraftVersion}`, 'villager', usedFolders);
  const golemFolder = uniqueFolder(`${golemModId}-${golemConfig.minecraftVersion}`, 'golem', usedFolders);
  const builderFolder = uniqueFolder(`${builderModId}-${builderOptions.mcVersion}`, 'builder', usedFolders);
  const charterFolder = uniqueFolder(`${charterModId}-${charterConfig.minecraftVersion}`, 'charter', usedFolders);
  const worldFolder = uniqueFolder(`${worldModId}-${worldConfig.minecraftVersion}`, 'world', usedFolders);
  const watchFolder = uniqueFolder(`${watchModId}-${watchConfig.minecraftVersion}`, 'watch', usedFolders);
  const builderKitFolder = uniqueFolder(`${builderKitModId}-${builderKitConfig.minecraftVersion}`, 'builderkit', usedFolders);
  const trailKitFolder = uniqueFolder(`${trailKitModId}-${trailKitConfig.minecraftVersion}`, 'trailkit', usedFolders);

  const uniqueMcVersions = Array.from(
    new Set([
      villagerConfig.minecraftVersion,
      golemConfig.minecraftVersion,
      builderOptions.mcVersion,
      charterConfig.minecraftVersion,
      worldConfig.minecraftVersion,
      watchConfig.minecraftVersion,
      builderKitConfig.minecraftVersion,
      trailKitConfig.minecraftVersion,
    ]),
  );
  const mcTag = uniqueMcVersions.join('-');
  const filename = `all-eight-mods-bundle-${mcTag}.zip`;

  const extraMods: ExtraMonoRepoMod[] = [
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
      diagnosticTip: `- **Village Charter & Life (\`${charterModId}\`):** Place a **Charter Lectern** in your village center, use a **Claim Key** on a door to assign a family home, and run \`/${charterModId} status\` or \`/${charterModId} festival\`.`,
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
      diagnosticTip: `- **Village World & Weather (\`${worldModId}\`):** Place a **Feed Trough** to assign a **Barnkeeper** villager, place a **Surveyor's Post** to upgrade paths and bridges, and run \`/${worldModId} status\`.`,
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
      diagnosticTip: `- **Village Watch & Hearth (\`${watchModId}\`):** Place a **Guard Post** for a **Watch Captain**, a **Hearth Kettle** for a **Tavern Innkeeper**, and run \`/${watchModId} status\` or \`/${watchModId} board\`.`,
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
      diagnosticTip: `- **Builder's Field Kit (\`${builderKitModId}\`):** Use the **Symmetry Wand**, **Tape Measure**, **Chalk Stick**, **Moss Brush**, **Torch Launcher**, and **Lantern Pole**, or run \`/${builderKitModId} status\`.`,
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
      diagnosticTip: `- **Trail & Camp Kit (\`${trailKitModId}\`):** Carry a **Toolbelt**, **Timber Saw**, **Leaf Rake**, and **Pocket Satchel**, place a **Deposit Lectern** or **Picnic Blanket**, and run \`/${trailKitModId} status\`.`,
    },
  ];

  const readme = buildMonoRepoReadme({
    villagerConfig,
    golemConfig,
    villagerModId,
    golemModId,
    villagerFolder,
    golemFolder,
    builderModId,
    builderModName: 'Builder Villager',
    builderModVersion: builderOptions.modVersion,
    builderMcVersion: builderOptions.mcVersion,
    builderFabricLoaderVersion: builderOptions.fabricLoaderVersion,
    builderJavaTarget: String(builderOptions.javaVersion),
    builderFolder,
    extraMods,
    prefs: ciPrefs,
  });

  const workflowYaml = buildMonoRepoWorkflowYaml({
    villagerModId,
    villagerMcVersion: villagerConfig.minecraftVersion,
    villagerTargetMcVersion: villagerConfig.targetMcVersion,
    villagerJavaTarget: villagerConfig.javaTarget,
    villagerFolder,
    golemModId,
    golemMcVersion: golemConfig.minecraftVersion,
    golemTargetMcVersion: golemConfig.targetMcVersion,
    golemJavaTarget: golemConfig.javaTarget,
    golemFolder,
    builderModId,
    builderMcVersion: builderOptions.mcVersion,
    builderTargetMcVersion: builderOptions.mcVersion,
    builderJavaTarget: String(builderOptions.javaVersion),
    builderFolder,
    extraMods,
    options: {
      autoCommitWrapper: ciPrefs?.autoCommitWrapper,
      publishRollingRelease: ciPrefs?.publishRollingRelease,
      defaultBranch: ciPrefs?.defaultBranch,
    },
  });

  return {
    filename,
    villagerFolder,
    golemFolder,
    builderFolder,
    charterFolder,
    worldFolder,
    watchFolder,
    builderKitFolder,
    trailKitFolder,
    readme,
    workflowYaml,
    gitignore: buildRootGitIgnore(),
    gitattributes: buildGitAttributes(),
  };
}

export async function buildBundleZipManifest(
  villagerConfig: ModConfig,
  golemConfig: GolemModConfig,
  customTextureUrl?: string | null,
  ciPrefs?: Partial<GitHubCiPreferences>,
  builderOptions: ModBundleOptions = DEFAULT_BUILDER_MOD_OPTIONS,
  babyTextureOverrides?: BabyTextureOverrides | null,
  charterConfig: CharterModConfig = DEFAULT_CHARTER_MOD_CONFIG,
  worldConfig: WorldModConfig = DEFAULT_WORLD_MOD_CONFIG,
  customHeraldSkinUrl?: string | null,
  customBarnkeeperSkinUrl?: string | null,
  watchConfig: WatchModConfig = DEFAULT_WATCH_MOD_CONFIG,
  customCaptainSkinUrl?: string | null,
  customInnkeeperSkinUrl?: string | null,
  builderKitConfig: BuilderKitConfig = DEFAULT_BUILDER_KIT_CONFIG,
  trailKitConfig: TrailKitConfig = DEFAULT_TRAIL_KIT_CONFIG,
): Promise<ModZipManifest> {
  const [
    villagerManifest,
    golemManifest,
    builderManifest,
    charterManifest,
    worldManifest,
    watchManifest,
    builderKitManifest,
    trailKitManifest,
  ] = await Promise.all([
    buildModZipManifest(villagerConfig, customTextureUrl, babyTextureOverrides),
    buildGolemZipManifest(golemConfig),
    buildBuilderZipManifest(builderOptions),
    buildCharterZipManifest(charterConfig, customHeraldSkinUrl),
    buildWorldZipManifest(worldConfig, customBarnkeeperSkinUrl),
    buildWatchZipManifest(watchConfig, customCaptainSkinUrl, customInnkeeperSkinUrl),
    buildBuilderKitZipManifest(builderKitConfig),
    buildTrailKitZipManifest(trailKitConfig),
  ]);
  const meta = buildBundleMeta(
    villagerConfig,
    golemConfig,
    ciPrefs,
    builderOptions,
    charterConfig,
    worldConfig,
    watchConfig,
    builderKitConfig,
    trailKitConfig,
  );

  const entries: ZipManifestEntry[] = [
    {
      path: 'README.md',
      name: 'README.md',
      group: 'docs',
      kind: 'text',
      sizeBytes: textEncoder.encode(meta.readme).byteLength,
      description: 'Mono-repo guide explaining all eight separate mod folders, Actions builds, Releases, and quick diagnostics.',
      textContent: meta.readme,
    },
    {
      path: '.gitignore',
      name: '.gitignore',
      group: 'config',
      kind: 'text',
      sizeBytes: textEncoder.encode(meta.gitignore).byteLength,
      description: 'Root ignore rules keeping Gradle caches and build outputs out of Git while preserving gradle-wrapper.jar.',
      textContent: meta.gitignore,
    },
    {
      path: '.gitattributes',
      name: '.gitattributes',
      group: 'config',
      kind: 'text',
      sizeBytes: textEncoder.encode(meta.gitattributes).byteLength,
      description: 'Enforces LF line endings on gradlew and YAML workflows so Linux GitHub Actions runners stay reliable.',
      textContent: meta.gitattributes,
    },
    {
      path: '.github/workflows/build-all.yml',
      name: 'build-all.yml',
      group: 'config',
      kind: 'text',
      sizeBytes: textEncoder.encode(meta.workflowYaml).byteLength,
      description: 'GitHub Actions workflow bootstrapping Gradle wrappers, compiling ALL 8 standalone JARs, and publishing Artifacts & GitHub Releases.',
      textContent: meta.workflowYaml,
    },
  ];

  for (const entry of villagerManifest.entries) {
    entries.push({ ...entry, path: `${meta.villagerFolder}/${entry.path}` });
  }
  for (const entry of golemManifest.entries) {
    entries.push({ ...entry, path: `${meta.golemFolder}/${entry.path}` });
  }
  for (const entry of builderManifest.entries) {
    entries.push({ ...entry, path: `${meta.builderFolder}/${entry.path}` });
  }
  for (const entry of charterManifest.entries) {
    entries.push({ ...entry, path: `${meta.charterFolder}/${entry.path}` });
  }
  for (const entry of worldManifest.entries) {
    entries.push({ ...entry, path: `${meta.worldFolder}/${entry.path}` });
  }
  for (const entry of watchManifest.entries) {
    entries.push({ ...entry, path: `${meta.watchFolder}/${entry.path}` });
  }
  for (const entry of builderKitManifest.entries) {
    entries.push({ ...entry, path: `${meta.builderKitFolder}/${entry.path}` });
  }
  for (const entry of trailKitManifest.entries) {
    entries.push({ ...entry, path: `${meta.trailKitFolder}/${entry.path}` });
  }

  const totalBytes = entries.reduce((sum, e) => sum + e.sizeBytes, 0);
  const pngCount = entries.filter((e) => e.kind === 'png').length;
  const javaCount = entries.filter((e) => e.path.endsWith('.java')).length;

  return {
    rootName: '',
    filename: meta.filename,
    entries,
    totalBytes,
    fileCount: entries.length,
    pngCount,
    javaCount,
  };
}

export async function exportBundleModZip(
  villagerConfig: ModConfig,
  golemConfig: GolemModConfig,
  customTextureUrl?: string | null,
  ciPrefs?: Partial<GitHubCiPreferences>,
  builderOptions: ModBundleOptions = DEFAULT_BUILDER_MOD_OPTIONS,
  babyTextureOverrides?: BabyTextureOverrides | null,
  charterConfig: CharterModConfig = DEFAULT_CHARTER_MOD_CONFIG,
  worldConfig: WorldModConfig = DEFAULT_WORLD_MOD_CONFIG,
  customHeraldSkinUrl?: string | null,
  customBarnkeeperSkinUrl?: string | null,
  watchConfig: WatchModConfig = DEFAULT_WATCH_MOD_CONFIG,
  customCaptainSkinUrl?: string | null,
  customInnkeeperSkinUrl?: string | null,
  builderKitConfig: BuilderKitConfig = DEFAULT_BUILDER_KIT_CONFIG,
  trailKitConfig: TrailKitConfig = DEFAULT_TRAIL_KIT_CONFIG,
): Promise<{ filename: string; fileCount: number }> {
  const manifest = await buildBundleZipManifest(
    villagerConfig,
    golemConfig,
    customTextureUrl,
    ciPrefs,
    builderOptions,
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
  );
  const zip = new JSZip();

  for (const entry of manifest.entries) {
    if (entry.kind === 'png' && entry.blob) {
      zip.file(entry.path, entry.blob);
    } else if (entry.kind === 'binary' && entry.binaryData) {
      zip.file(
        entry.path,
        entry.binaryData,
        entry.executable ? { unixPermissions: '755' } : undefined,
      );
    } else if (entry.textContent !== undefined) {
      zip.file(entry.path, entry.textContent);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
  const url = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = manifest.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { filename: manifest.filename, fileCount: manifest.fileCount };
}
