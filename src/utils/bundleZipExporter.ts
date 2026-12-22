import JSZip from 'jszip';
import type { ModConfig } from '../types/mod';
import type { GolemModConfig } from '../types/golemMod';
import { sanitizeModId } from './modGenerator';
import { sanitizeGolemModId } from './golemModGenerator';
import {
  buildGitAttributes,
  buildMonoRepoReadme,
  buildMonoRepoWorkflowYaml,
  buildRootGitIgnore,
  type GitHubCiPreferences,
} from './githubCiGenerator';
import { buildModZipManifest, type ModZipManifest, type ZipManifestEntry } from './zipExporter';
import { buildGolemZipManifest } from './golemZipExporter';

const textEncoder = new TextEncoder();

export interface BundleMeta {
  filename: string;
  villagerFolder: string;
  golemFolder: string;
  readme: string;
  workflowYaml: string;
  gitignore: string;
  gitattributes: string;
}

export function buildBundleMeta(
  villagerConfig: ModConfig,
  golemConfig: GolemModConfig,
  ciPrefs?: Partial<GitHubCiPreferences>,
): BundleMeta {
  const villagerModId = sanitizeModId(villagerConfig.modId);
  const golemModId = sanitizeGolemModId(golemConfig.modId);
  const villagerFolder = `${villagerModId}-${villagerConfig.minecraftVersion}`;
  const rawGolemFolder = `${golemModId}-${golemConfig.minecraftVersion}`;
  const golemFolder =
    rawGolemFolder === villagerFolder ? `${rawGolemFolder}-golem` : rawGolemFolder;
  const mcTag =
    villagerConfig.minecraftVersion === golemConfig.minecraftVersion
      ? villagerConfig.minecraftVersion
      : `${villagerConfig.minecraftVersion}-${golemConfig.minecraftVersion}`;
  const filename = `villager-and-golem-bundle-${mcTag}.zip`;

  const readme = buildMonoRepoReadme({
    villagerConfig,
    golemConfig,
    villagerModId,
    golemModId,
    villagerFolder,
    golemFolder,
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
): Promise<ModZipManifest> {
  const [villagerManifest, golemManifest] = await Promise.all([
    buildModZipManifest(villagerConfig, customTextureUrl),
    buildGolemZipManifest(golemConfig),
  ]);
  const meta = buildBundleMeta(villagerConfig, golemConfig, ciPrefs);

  const entries: ZipManifestEntry[] = [
    {
      path: 'README.md',
      name: 'README.md',
      group: 'docs',
      kind: 'text',
      sizeBytes: textEncoder.encode(meta.readme).byteLength,
      description: 'Mono-repo guide explaining both separate mod folders, Actions builds, Releases, and breeding diagnostics.',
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
      description: 'GitHub Actions workflow bootstrapping Gradle wrappers, compiling BOTH standalone JARs, and publishing Artifacts & GitHub Releases.',
      textContent: meta.workflowYaml,
    },
  ];

  for (const entry of villagerManifest.entries) {
    entries.push({ ...entry, path: `${meta.villagerFolder}/${entry.path}` });
  }
  for (const entry of golemManifest.entries) {
    entries.push({ ...entry, path: `${meta.golemFolder}/${entry.path}` });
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
): Promise<{ filename: string; fileCount: number }> {
  const manifest = await buildBundleZipManifest(villagerConfig, golemConfig, customTextureUrl, ciPrefs);
  const zip = new JSZip();

  for (const entry of manifest.entries) {
    if (entry.kind === 'png' && entry.blob) {
      zip.file(entry.path, entry.blob);
    } else if (entry.textContent !== undefined) {
      zip.file(entry.path, entry.textContent);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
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
