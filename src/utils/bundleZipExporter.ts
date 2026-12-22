import JSZip from 'jszip';
import type { ModConfig } from '../types/mod';
import type { GolemModConfig } from '../types/golemMod';
import { sanitizeModId } from './modGenerator';
import { sanitizeGolemModId } from './golemModGenerator';
import { buildModZipManifest, type ModZipManifest, type ZipManifestEntry } from './zipExporter';
import { buildGolemZipManifest } from './golemZipExporter';

const textEncoder = new TextEncoder();

export interface BundleMeta {
  filename: string;
  villagerFolder: string;
  golemFolder: string;
  readme: string;
  workflowYaml: string;
}

export function buildBundleMeta(
  villagerConfig: ModConfig,
  golemConfig: GolemModConfig,
): BundleMeta {
  const villagerModId = sanitizeModId(villagerConfig.modId);
  const golemModId = sanitizeGolemModId(golemConfig.modId);
  const villagerFolder = `${villagerModId}-${villagerConfig.minecraftVersion}`;
  const golemFolder = `${golemModId}-${golemConfig.minecraftVersion}`;
  const mcTag = villagerConfig.minecraftVersion === golemConfig.minecraftVersion
    ? villagerConfig.minecraftVersion
    : `${villagerConfig.minecraftVersion}-${golemConfig.minecraftVersion}`;
  const filename = `villager-and-golem-bundle-${mcTag}.zip`;

  const readme = `# Combined Download — Two Completely Separate Fabric Mods

This archive clubs **both** standalone Fabric mod projects into one download while keeping them **100% separate** — zero shared code and zero cross-mod dependencies.

## Folder Layout
- \`${villagerFolder}/\` — **${villagerConfig.modName}** (\`${villagerModId}\`)
  - Compiles to its own independent \`.jar\` (e.g. \`${villagerModId}-${villagerConfig.modVersion}.jar\`)
  - Target: Minecraft \`${villagerConfig.minecraftVersion}\`, Fabric Loader \`>=${villagerConfig.fabricLoaderVersion}\`, Java \`${villagerConfig.javaTarget}\`
- \`${golemFolder}/\` — **${golemConfig.modName}** (\`${golemModId}\`)
  - Compiles to its own independent \`.jar\` (e.g. \`${golemModId}-${golemConfig.modVersion}.jar\`)
  - Target: Minecraft \`${golemConfig.minecraftVersion}\`, Fabric Loader \`>=${golemConfig.fabricLoaderVersion}\`, Java \`${golemConfig.javaTarget}\`
- \`.github/workflows/build-all.yml\` — Optional GitHub Actions workflow that compiles **both** separate JARs in one run and uploads two separate artifacts.

## How to Build Both Separate JARs

### Option A — GitHub Actions (Recommended, Zero Local Gradle Setup)
1. Push/upload the entire extracted contents of this bundle (including \`.github/workflows/build-all.yml\`) to a new GitHub repository.
2. Open **Actions** → select **Build Both Fabric Mods (Separate JARs)** → click **Run workflow**.
3. Download both separate artifacts:
   - \`${villagerModId}-fabric-${villagerConfig.minecraftVersion}-jar\`
   - \`${golemModId}-fabric-${golemConfig.minecraftVersion}-jar\`
4. Place whichever \`.jar\` (or both) you want into your Minecraft \`mods/\` folder alongside Fabric API.

### Option B — Local Build (IntelliJ IDEA or VS Code)
Build each folder independently as its own Gradle project:
- Open \`${villagerFolder}/\` and run \`gradle build\` (or \`gradle wrapper\` once, then \`./gradlew.bat build\`).
- Open \`${golemFolder}/\` and run \`gradle build\` (or \`gradle wrapper\` once, then \`./gradlew.bat build\`).

You can install both JARs together in Minecraft or remove either one at any time without affecting the other.

## Quick Breeding Reference
- **Villagers (\`/${villagerModId} breedstatus\`):** Needs one Male + one Female adult, vanilla food (3 bread or 12 carrots/potatoes/beetroots each), and 1 unclaimed bed per baby.
- **Iron Golems (\`/${golemModId} info\`):** Needs one Male + one Female adult within 16 blocks given poppies within 30s, plus ${golemConfig.ironCostPerBirth} iron ingots (Sneak + right-click a golem with iron, carry iron in inventory, run \`/${golemModId} ledger add ${golemConfig.ironCostPerBirth}\`, or use Creative mode).
`;

  const workflowYaml = `name: Build Both Fabric Mods (Separate JARs)

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-villager-mod:
    name: Build ${villagerModId}
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: ${villagerFolder}
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Java ${villagerConfig.javaTarget}
        uses: actions/setup-java@v4
        with:
          java-version: '${villagerConfig.javaTarget}'
          distribution: 'temurin'

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4

      - name: Build ${villagerModId} JAR
        run: |
          if [ -f gradle/wrapper/gradle-wrapper.jar ]; then
            chmod +x gradlew
            ./gradlew build --no-daemon
          else
            gradle build --no-daemon
          fi

      - name: Upload ${villagerModId} JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${villagerModId}-fabric-${villagerConfig.minecraftVersion}-jar
          path: |
            ${villagerFolder}/build/libs/*.jar
            !${villagerFolder}/build/libs/*-sources.jar

  build-golem-mod:
    name: Build ${golemModId}
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: ${golemFolder}
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Java ${golemConfig.javaTarget}
        uses: actions/setup-java@v4
        with:
          java-version: '${golemConfig.javaTarget}'
          distribution: 'temurin'

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4

      - name: Build ${golemModId} JAR
        run: |
          if [ -f gradle/wrapper/gradle-wrapper.jar ]; then
            chmod +x gradlew
            ./gradlew build --no-daemon
          else
            gradle build --no-daemon
          fi

      - name: Upload ${golemModId} JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${golemModId}-fabric-${golemConfig.minecraftVersion}-jar
          path: |
            ${golemFolder}/build/libs/*.jar
            !${golemFolder}/build/libs/*-sources.jar
`;

  return { filename, villagerFolder, golemFolder, readme, workflowYaml };
}

export async function buildBundleZipManifest(
  villagerConfig: ModConfig,
  golemConfig: GolemModConfig,
  customTextureUrl?: string | null,
): Promise<ModZipManifest> {
  const [villagerManifest, golemManifest] = await Promise.all([
    buildModZipManifest(villagerConfig, customTextureUrl),
    buildGolemZipManifest(golemConfig),
  ]);
  const meta = buildBundleMeta(villagerConfig, golemConfig);

  const entries: ZipManifestEntry[] = [
    {
      path: 'README_BUNDLE.md',
      name: 'README_BUNDLE.md',
      group: 'docs',
      kind: 'text',
      sizeBytes: textEncoder.encode(meta.readme).byteLength,
      description: 'Guide explaining both separate mod folders, independent builds, and breeding rules.',
      textContent: meta.readme,
    },
    {
      path: '.github/workflows/build-all.yml',
      name: 'build-all.yml',
      group: 'config',
      kind: 'text',
      sizeBytes: textEncoder.encode(meta.workflowYaml).byteLength,
      description: 'GitHub Actions workflow compiling BOTH standalone JARs as two separate artifacts.',
      textContent: meta.workflowYaml,
    },
  ];

  // Keep the two projects strictly isolated in separate top-level folders
  const safeGolemFolder =
    meta.golemFolder === meta.villagerFolder ? `${meta.golemFolder}-golem` : meta.golemFolder;

  for (const entry of villagerManifest.entries) {
    entries.push({ ...entry, path: `${meta.villagerFolder}/${entry.path}` });
  }
  for (const entry of golemManifest.entries) {
    entries.push({ ...entry, path: `${safeGolemFolder}/${entry.path}` });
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
): Promise<{ filename: string; fileCount: number }> {
  const manifest = await buildBundleZipManifest(villagerConfig, golemConfig, customTextureUrl);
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
