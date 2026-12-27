import type { ModConfig } from '../types/mod';
import type { GolemModConfig } from '../types/golemMod';

export interface GitHubCiPreferences {
  githubOwner: string;
  githubRepo: string;
  defaultBranch: string;
  autoCommitWrapper: boolean;
  publishRollingRelease: boolean;
  completedChecklistIds: string[];
}

export const DEFAULT_GITHUB_CI_PREFS: GitHubCiPreferences = {
  githubOwner: 'Akshat980jain',
  githubRepo: 'Minecraft-Female-bot',
  defaultBranch: 'main',
  autoCommitWrapper: true,
  publishRollingRelease: true,
  completedChecklistIds: [],
};

export interface BundleJarOptions {
  modId: string;
  modName: string;
  version: string;
  fileName: string;
  minFabricLoader?: string;
  maxFabricLoader?: string;
  mcVersion?: string;
  javaVersion?: string;
  iconPath?: string;
}

export interface CiWorkflowOptions {
  autoCommitWrapper?: boolean;
  publishRollingRelease?: boolean;
  defaultBranch?: string;
  bundle?: BundleJarOptions;
}

export function buildSuiteManifestJson(params: {
  suiteId: string;
  suiteName: string;
  version: string;
  mcVersion: string;
  javaVersion: string;
  minFabricLoader: string;
  nestedJarNames: string[];
  hasIcon?: boolean;
}): string {
  const {
    suiteId,
    suiteName,
    version,
    mcVersion,
    javaVersion,
    minFabricLoader,
    nestedJarNames,
    hasIcon = false,
  } = params;
  const manifest: Record<string, unknown> = {
    schemaVersion: 1,
    id: suiteId,
    version,
    name: suiteName,
    description: `Unified Fabric ${mcVersion} Jar-in-Jar bundle containing ${nestedJarNames.length} mods.`,
    authors: ['VillagerMod Studio'],
    license: 'MIT',
    environment: '*',
    depends: {
      fabricloader: `>=${minFabricLoader}`,
      minecraft: `~${mcVersion}`,
      java: `>=${javaVersion}`,
      'fabric-api': '*',
    },
    jars: nestedJarNames.map((name) => ({ file: `META-INF/jars/${name}` })),
  };
  if (hasIcon) {
    manifest.icon = `assets/${suiteId}/icon.png`;
  }
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

export function sanitizeGitHubSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  return cleaned || fallback;
}

export function sanitizeBranchName(raw: string, fallback = 'main'): string {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._/-]/g, '')
    .replace(/^\/+|\/+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

/**
 * Resolves the official SemVer Gradle distribution version for a target Minecraft version.
 * Uses 9.5.0 for MC 26.2 (required by fabric-loom 1.17.1+ / Java 25) and 8.12 for legacy remapped Loom targets (Java 21).
 */
export function resolveGradleVersion(targetMcVersion: string): string {
  return targetMcVersion === '26.2' ? '9.5.0' : '8.12';
}

export function buildGitHubRepoUrls(prefs: Pick<GitHubCiPreferences, 'githubOwner' | 'githubRepo'>) {
  const owner = sanitizeGitHubSegment(prefs.githubOwner, 'YOUR_USERNAME');
  const repo = sanitizeGitHubSegment(prefs.githubRepo, 'your-fabric-mods');
  const base = `https://github.com/${owner}/${repo}`;
  return {
    owner,
    repo,
    repoUrl: base,
    remoteUrl: `${base}.git`,
    actionsUrl: `${base}/actions`,
    releasesUrl: `${base}/releases`,
    settingsActionsUrl: `${base}/settings/actions`,
  };
}

export function buildRootGitIgnore(): string {
  return `# Java & Gradle build outputs
**/.gradle/
**/build/
**/run/
**/bin/
**/out/
!**/gradle/wrapper/gradle-wrapper.jar

# IDEs & OS files
.idea/
*.iml
*.ipr
*.iws
.vscode/
.settings/
.classpath
.project
.DS_Store
Thumbs.db

# Node / Studio web app
node_modules/
dist/
coverage/
*.log
.env*
!.env.example
`;
}

export function buildModGitIgnore(): string {
  return `# Gradle & Minecraft run outputs
.gradle/
build/
run/
bin/
out/
!gradle/wrapper/gradle-wrapper.jar

# IDEs & OS files
.idea/
*.iml
*.ipr
*.iws
.vscode/
.settings/
.classpath
.project
.DS_Store
Thumbs.db
*.log
`;
}

export function buildGitAttributes(): string {
  return `# Enforce consistent LF line endings so gradlew works on Linux GitHub Actions runners
* text=auto eol=lf
gradlew text eol=lf
*.sh text eol=lf
*.yml text eol=lf
*.yaml text eol=lf
*.properties text eol=lf
*.gradle text eol=lf
*.java text eol=lf
*.json text eol=lf
*.md text eol=lf

# Windows launcher keeps CRLF
*.bat text eol=crlf

# Binary assets
*.jar binary
*.png binary
*.zip binary
`;
}

export function buildSingleModWorkflowYaml(params: {
  modId: string;
  minecraftVersion: string;
  targetMcVersion: string;
  javaTarget: string;
  options?: CiWorkflowOptions;
}): string {
  const { modId, minecraftVersion, targetMcVersion, javaTarget, options } = params;
  const gradleVersion = resolveGradleVersion(targetMcVersion);
  const autoCommitWrapper = options?.autoCommitWrapper ?? true;
  const publishRollingRelease = options?.publishRollingRelease ?? true;
  const branch = sanitizeBranchName(options?.defaultBranch ?? 'main');
  const altBranch = branch === 'main' ? 'master' : 'main';
  const artifactName = `${modId}-fabric-${minecraftVersion}-jar`;

  const releaseCondition = publishRollingRelease
    ? `github.event_name != 'pull_request' && (startsWith(github.ref, 'refs/tags/v') || github.ref == 'refs/heads/${branch}' || (github.event_name == 'workflow_dispatch' && inputs.publish_release))`
    : `github.event_name != 'pull_request' && (startsWith(github.ref, 'refs/tags/v') || (github.event_name == 'workflow_dispatch' && inputs.publish_release))`;

  return `name: Build ${modId} Fabric Mod (.jar)

on:
  push:
    branches: [ ${branch}, ${altBranch} ]
    tags: [ 'v*' ]
  pull_request:
    branches: [ ${branch}, ${altBranch} ]
  workflow_dispatch:
    inputs:
      publish_release:
        description: 'Publish compiled .jar to GitHub Releases'
        type: boolean
        required: false
        default: true

permissions:
  contents: write

jobs:
  build:
    name: Build ${modId}
    runs-on: ubuntu-latest
    outputs:
      wrapper_generated: \${{ steps.wrapper.outputs.generated }}
    steps:
      - name: Check out source
        uses: actions/checkout@v4

      - name: Set up Java ${javaTarget}
        uses: actions/setup-java@v4
        with:
          java-version: '${javaTarget}'
          distribution: 'temurin'

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '${gradleVersion}'

      - name: Ensure binary Gradle wrapper exists
        id: wrapper
        run: |
          if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then
            echo "Bootstrapping Gradle ${gradleVersion} wrapper..."
            gradle wrapper --gradle-version ${gradleVersion} --distribution-type bin --no-daemon
            echo "generated=true" >> "$GITHUB_OUTPUT"
          else
            echo "generated=false" >> "$GITHUB_OUTPUT"
          fi
          chmod +x gradlew

      - name: Build ${modId} JAR
        run: ./gradlew build --no-daemon

      - name: Upload compiled JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${artifactName}
          path: |
            build/libs/*.jar
            !build/libs/*-sources.jar
            !build/libs/*-dev.jar
${
  autoCommitWrapper
    ? `
      - name: Upload generated wrapper files
        if: steps.wrapper.outputs.generated == 'true' && github.event_name != 'pull_request'
        uses: actions/upload-artifact@v4
        with:
          name: ${modId}-gradle-wrapper
          path: |
            gradlew
            gradlew.bat
            gradle/wrapper/gradle-wrapper.jar
            gradle/wrapper/gradle-wrapper.properties

  commit-wrapper:
    name: Commit generated Gradle wrapper
    needs: [build]
    if: github.event_name != 'pull_request' && needs.build.outputs.wrapper_generated == 'true'
    runs-on: ubuntu-latest
    steps:
      - name: Check out branch
        uses: actions/checkout@v4
        with:
          ref: \${{ github.ref_name }}

      - name: Download generated wrapper files
        uses: actions/download-artifact@v4
        with:
          name: ${modId}-gradle-wrapper
          path: .

      - name: Commit wrapper back to repository
        run: |
          chmod +x gradlew
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add gradlew gradlew.bat gradle/wrapper/gradle-wrapper.jar gradle/wrapper/gradle-wrapper.properties
          git update-index --chmod=+x gradlew || true
          if git diff --cached --quiet; then
            echo "Wrapper files already up to date."
          else
            git commit -m "chore(gradle): add generated Gradle ${gradleVersion} wrapper [skip ci]"
            git pull --rebase origin "\${{ github.ref_name }}" || true
            git push origin "HEAD:\${{ github.ref_name }}" || echo "::warning::Could not push wrapper files (check Actions Read & Write workflow permissions)."
          fi
`
    : ''
}
  publish-release:
    name: Publish GitHub Release
    needs: [build]
    if: ${releaseCondition}
    runs-on: ubuntu-latest
    steps:
      - name: Download compiled JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${artifactName}
          path: release-assets

      - name: Publish Release JAR
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || 'latest' }}
          name: \${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || 'Latest Build (${modId} MC ${minecraftVersion})' }}
          prerelease: \${{ !startsWith(github.ref, 'refs/tags/v') }}
          make_latest: \${{ startsWith(github.ref, 'refs/tags/v') && 'true' || 'false' }}
          generate_release_notes: true
          files: release-assets/*.jar
`;
}

export interface ExtraMonoRepoMod {
  jobKey: string;
  modId: string;
  modName: string;
  modVersion: string;
  mcVersion: string;
  targetMcVersion: string;
  fabricLoaderVersion: string;
  javaTarget: string;
  gradleVersion?: string;
  folder: string;
  diagnosticTip?: string;
}

export function buildMonoRepoWorkflowYaml(params: {
  villagerModId: string;
  villagerMcVersion: string;
  villagerTargetMcVersion: string;
  villagerJavaTarget: string;
  villagerFolder: string;
  golemModId: string;
  golemMcVersion: string;
  golemTargetMcVersion: string;
  golemJavaTarget: string;
  golemFolder: string;
  builderModId?: string;
  builderMcVersion?: string;
  builderTargetMcVersion?: string;
  builderJavaTarget?: string;
  builderFolder?: string;
  extraMods?: ExtraMonoRepoMod[];
  options?: CiWorkflowOptions;
}): string {
  const {
    villagerModId,
    villagerMcVersion,
    villagerTargetMcVersion,
    villagerJavaTarget,
    villagerFolder,
    golemModId,
    golemMcVersion,
    golemTargetMcVersion,
    golemJavaTarget,
    golemFolder,
    builderModId,
    builderMcVersion,
    builderTargetMcVersion,
    builderJavaTarget,
    builderFolder,
    extraMods = [],
    options,
  } = params;

  const hasBuilder = Boolean(
    builderModId &&
      builderMcVersion &&
      builderTargetMcVersion &&
      builderJavaTarget &&
      builderFolder,
  );
  const villagerGradle = resolveGradleVersion(villagerTargetMcVersion);
  const golemGradle = resolveGradleVersion(golemTargetMcVersion);
  const builderGradle = hasBuilder
    ? resolveGradleVersion(builderTargetMcVersion!)
    : '';
  const autoCommitWrapper = options?.autoCommitWrapper ?? true;
  const publishRollingRelease = options?.publishRollingRelease ?? true;
  const branch = sanitizeBranchName(options?.defaultBranch ?? 'main');
  const altBranch = branch === 'main' ? 'master' : 'main';
  const villagerArtifact = `${villagerModId}-fabric-${villagerMcVersion}-jar`;
  const golemArtifact = `${golemModId}-fabric-${golemMcVersion}-jar`;
  const builderArtifact = hasBuilder
    ? `${builderModId}-fabric-${builderMcVersion}-jar`
    : '';

  const baseJobIds = hasBuilder
    ? ['build-villager-mod', 'build-golem-mod', 'build-builder-mod']
    : ['build-villager-mod', 'build-golem-mod'];
  const extraJobIds = extraMods.map((m) => `build-${m.jobKey}-mod`);
  const allJobIds = [...baseJobIds, ...extraJobIds];
  const totalCount = allJobIds.length;
  const isTwoMod = totalCount === 2;
  const countLabel = isTwoMod ? 'Both' : `All ${totalCount}`;
  const countLower = isTwoMod ? 'both' : `all ${totalCount}`;

  const bundle = options?.bundle;
  const bundleArtifact = bundle
    ? `${bundle.fileName.replace(/\.jar$/i, '')}-jar`
    : '';
  const needsList = `[${allJobIds.join(', ')}]`;
  const wrapperCheckExpr = allJobIds
    .map((id) => `needs.${id}.outputs.wrapper_generated == 'true'`)
    .join(' || ');
  const workflowTitle = bundle
    ? 'Build VillagerMod Suite (Unified JAR)'
    : `Build ${countLabel} Fabric Mods (Separate JARs)`;
  const releaseTitle = bundle
    ? `Latest Build (VillagerMod Suite ${bundle.mcVersion ?? villagerMcVersion})`
    : `Latest Build (${countLabel} Fabric Mods)`;
  const releaseJobLabel = bundle
    ? 'Publish GitHub Release (Unified Suite JAR)'
    : `Publish GitHub Release (${isTwoMod ? 'Both' : `All ${totalCount}`} JARs)`;
  const dispatchDesc = bundle
    ? `Publish unified ${bundle.fileName} to GitHub Releases`
    : `Publish ${countLower} compiled .jar files to GitHub Releases`;

  const releaseCondition = publishRollingRelease
    ? `github.event_name != 'pull_request' && (startsWith(github.ref, 'refs/tags/v') || github.ref == 'refs/heads/${branch}' || (github.event_name == 'workflow_dispatch' && inputs.publish_release))`
    : `github.event_name != 'pull_request' && (startsWith(github.ref, 'refs/tags/v') || (github.event_name == 'workflow_dispatch' && inputs.publish_release))`;

  const renderModJobBlock = (m: {
    jobId: string;
    modId: string;
    javaTarget: string;
    gradleVersion: string;
    folder: string;
    artifact: string;
  }) => `
  ${m.jobId}:
    name: Build ${m.modId}
    runs-on: ubuntu-latest
    outputs:
      wrapper_generated: \${{ steps.wrapper.outputs.generated }}
    defaults:
      run:
        working-directory: ${m.folder}
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Java ${m.javaTarget}
        uses: actions/setup-java@v4
        with:
          java-version: '${m.javaTarget}'
          distribution: 'temurin'

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '${m.gradleVersion}'

      - name: Ensure binary Gradle wrapper exists
        id: wrapper
        run: |
          if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then
            echo "Bootstrapping Gradle ${m.gradleVersion} wrapper for ${m.folder}..."
            gradle wrapper --gradle-version ${m.gradleVersion} --distribution-type bin --no-daemon
            echo "generated=true" >> "$GITHUB_OUTPUT"
          else
            echo "generated=false" >> "$GITHUB_OUTPUT"
          fi
          chmod +x gradlew

      - name: Build ${m.modId} JAR
        run: ./gradlew build --no-daemon

      - name: Upload ${m.modId} JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${m.artifact}
          path: |
            ${m.folder}/build/libs/*.jar
            !${m.folder}/build/libs/*-sources.jar
            !${m.folder}/build/libs/*-dev.jar
${
  autoCommitWrapper
    ? `
      - name: Upload ${m.modId} generated wrapper
        if: steps.wrapper.outputs.generated == 'true' && github.event_name != 'pull_request'
        uses: actions/upload-artifact@v4
        with:
          name: ${m.modId}-gradle-wrapper
          path: |
            ${m.folder}/gradlew
            ${m.folder}/gradlew.bat
            ${m.folder}/gradle/wrapper/gradle-wrapper.jar
            ${m.folder}/gradle/wrapper/gradle-wrapper.properties
`
    : ''
}`;

  const builderJobBlock = hasBuilder
    ? renderModJobBlock({
        jobId: 'build-builder-mod',
        modId: builderModId!,
        javaTarget: builderJavaTarget!,
        gradleVersion: builderGradle,
        folder: builderFolder!,
        artifact: builderArtifact,
      })
    : '';

  const extraJobBlocks = extraMods
    .map((m) =>
      renderModJobBlock({
        jobId: `build-${m.jobKey}-mod`,
        modId: m.modId,
        javaTarget: m.javaTarget,
        gradleVersion: m.gradleVersion ?? resolveGradleVersion(m.targetMcVersion),
        folder: m.folder,
        artifact: `${m.modId}-fabric-${m.mcVersion}-jar`,
      }),
    )
    .join('');

  const allDirs = [
    villagerFolder,
    golemFolder,
    ...(hasBuilder ? [builderFolder!] : []),
    ...extraMods.map((m) => m.folder),
  ];
  const commitWrapperDirs = allDirs.map((d) => `"${d}"`).join(' ');

  return `name: ${workflowTitle}

on:
  push:
    branches: [ ${branch}, ${altBranch} ]
    tags: [ 'v*' ]
  pull_request:
    branches: [ ${branch}, ${altBranch} ]
  workflow_dispatch:
    inputs:
      publish_release:
        description: '${dispatchDesc}'
        type: boolean
        required: false
        default: true

permissions:
  contents: write

jobs:
  build-villager-mod:
    name: Build ${villagerModId}
    runs-on: ubuntu-latest
    outputs:
      wrapper_generated: \${{ steps.wrapper.outputs.generated }}
    defaults:
      run:
        working-directory: ${villagerFolder}
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Java ${villagerJavaTarget}
        uses: actions/setup-java@v4
        with:
          java-version: '${villagerJavaTarget}'
          distribution: 'temurin'

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '${villagerGradle}'

      - name: Ensure binary Gradle wrapper exists
        id: wrapper
        run: |
          if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then
            echo "Bootstrapping Gradle ${villagerGradle} wrapper for ${villagerFolder}..."
            gradle wrapper --gradle-version ${villagerGradle} --distribution-type bin --no-daemon
            echo "generated=true" >> "$GITHUB_OUTPUT"
          else
            echo "generated=false" >> "$GITHUB_OUTPUT"
          fi
          chmod +x gradlew

      - name: Build ${villagerModId} JAR
        run: ./gradlew build --no-daemon

      - name: Upload ${villagerModId} JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${villagerArtifact}
          path: |
            ${villagerFolder}/build/libs/*.jar
            !${villagerFolder}/build/libs/*-sources.jar
            !${villagerFolder}/build/libs/*-dev.jar
${
  autoCommitWrapper
    ? `
      - name: Upload ${villagerModId} generated wrapper
        if: steps.wrapper.outputs.generated == 'true' && github.event_name != 'pull_request'
        uses: actions/upload-artifact@v4
        with:
          name: ${villagerModId}-gradle-wrapper
          path: |
            ${villagerFolder}/gradlew
            ${villagerFolder}/gradlew.bat
            ${villagerFolder}/gradle/wrapper/gradle-wrapper.jar
            ${villagerFolder}/gradle/wrapper/gradle-wrapper.properties
`
    : ''
}
  build-golem-mod:
    name: Build ${golemModId}
    runs-on: ubuntu-latest
    outputs:
      wrapper_generated: \${{ steps.wrapper.outputs.generated }}
    defaults:
      run:
        working-directory: ${golemFolder}
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Java ${golemJavaTarget}
        uses: actions/setup-java@v4
        with:
          java-version: '${golemJavaTarget}'
          distribution: 'temurin'

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '${golemGradle}'

      - name: Ensure binary Gradle wrapper exists
        id: wrapper
        run: |
          if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then
            echo "Bootstrapping Gradle ${golemGradle} wrapper for ${golemFolder}..."
            gradle wrapper --gradle-version ${golemGradle} --distribution-type bin --no-daemon
            echo "generated=true" >> "$GITHUB_OUTPUT"
          else
            echo "generated=false" >> "$GITHUB_OUTPUT"
          fi
          chmod +x gradlew

      - name: Build ${golemModId} JAR
        run: ./gradlew build --no-daemon

      - name: Upload ${golemModId} JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${golemArtifact}
          path: |
            ${golemFolder}/build/libs/*.jar
            !${golemFolder}/build/libs/*-sources.jar
            !${golemFolder}/build/libs/*-dev.jar
${
  autoCommitWrapper
    ? `
      - name: Upload ${golemModId} generated wrapper
        if: steps.wrapper.outputs.generated == 'true' && github.event_name != 'pull_request'
        uses: actions/upload-artifact@v4
        with:
          name: ${golemModId}-gradle-wrapper
          path: |
            ${golemFolder}/gradlew
            ${golemFolder}/gradlew.bat
            ${golemFolder}/gradle/wrapper/gradle-wrapper.jar
            ${golemFolder}/gradle/wrapper/gradle-wrapper.properties
`
    : ''
}${builderJobBlock}${extraJobBlocks}${
  autoCommitWrapper
    ? `
  commit-wrappers:
    name: Commit generated Gradle wrappers
    needs: ${needsList}
    if: github.event_name != 'pull_request' && (${wrapperCheckExpr})
    runs-on: ubuntu-latest
    steps:
      - name: Check out branch
        uses: actions/checkout@v4
        with:
          ref: \${{ github.ref_name }}

      - name: Download ${villagerModId} wrapper
        if: needs.build-villager-mod.outputs.wrapper_generated == 'true'
        uses: actions/download-artifact@v4
        with:
          name: ${villagerModId}-gradle-wrapper
          path: ${villagerFolder}

      - name: Download ${golemModId} wrapper
        if: needs.build-golem-mod.outputs.wrapper_generated == 'true'
        uses: actions/download-artifact@v4
        with:
          name: ${golemModId}-gradle-wrapper
          path: ${golemFolder}
${
  hasBuilder
    ? `
      - name: Download ${builderModId} wrapper
        if: needs.build-builder-mod.outputs.wrapper_generated == 'true'
        uses: actions/download-artifact@v4
        with:
          name: ${builderModId}-gradle-wrapper
          path: ${builderFolder}
`
    : ''
}${extraMods
  .map(
    (m) => `
      - name: Download ${m.modId} wrapper
        if: needs.build-${m.jobKey}-mod.outputs.wrapper_generated == 'true'
        uses: actions/download-artifact@v4
        with:
          name: ${m.modId}-gradle-wrapper
          path: ${m.folder}
`,
  )
  .join('')}
      - name: Commit generated wrappers back to repository
        run: |
${allDirs.map((d) => `          if [ -f "${d}/gradlew" ]; then chmod +x "${d}/gradlew"; fi`).join('\n')}
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          for dir in ${commitWrapperDirs}; do
            if [ -f "$dir/gradle/wrapper/gradle-wrapper.jar" ]; then
              git add "$dir/gradlew" "$dir/gradlew.bat" "$dir/gradle/wrapper/gradle-wrapper.jar" "$dir/gradle/wrapper/gradle-wrapper.properties"
              git update-index --chmod=+x "$dir/gradlew" || true
            fi
          done
          if git diff --cached --quiet; then
            echo "No new wrapper changes to commit."
          else
            git commit -m "chore(gradle): add generated Gradle wrapper files [skip ci]"
            git pull --rebase origin "\${{ github.ref_name }}" || true
            git push origin "HEAD:\${{ github.ref_name }}" || echo "::warning::Could not push wrapper files (enable Actions Read & Write workflow permissions in Settings -> Actions -> General)."
          fi
`
    : ''
}
${
  bundle
    ? `
  package-suite:
    name: Package Unified Suite JAR (${totalCount}-in-1)
    needs: ${needsList}
    runs-on: ubuntu-latest
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Download ${villagerModId} JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${villagerArtifact}
          path: nested-jars

      - name: Download ${golemModId} JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${golemArtifact}
          path: nested-jars
${
  hasBuilder
    ? `
      - name: Download ${builderModId} JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${builderArtifact}
          path: nested-jars
`
    : ''
}${extraMods
  .map(
    (m) => `
      - name: Download ${m.modId} JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${m.modId}-fabric-${m.mcVersion}-jar
          path: nested-jars
`,
  )
  .join('')}
      - name: Pack unified Fabric Jar-in-Jar bundle
        run: |
          python3 scripts/package_suite.py \\
            --input-dir nested-jars \\
            --output release-assets/${bundle.fileName} \\
            --expected-count ${totalCount} \\
            --version ${bundle.version} \\
            --suite-id ${bundle.modId} \\
            --suite-name "${bundle.modName}" \\
            --min-loader ${bundle.minFabricLoader ?? '0.18.4'} \\
            --max-loader ${bundle.maxFabricLoader ?? '0.19.5'} \\
            --mc-version ${bundle.mcVersion ?? villagerMcVersion} \\
            --java-version ${bundle.javaVersion ?? villagerJavaTarget}${
              bundle.iconPath ? ` \\\n            --icon ${bundle.iconPath}` : ''
            }

      - name: Upload unified suite JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${bundleArtifact}
          path: release-assets/${bundle.fileName}

  publish-release:
    name: ${releaseJobLabel}
    needs: [package-suite]
    if: ${releaseCondition}
    runs-on: ubuntu-latest
    steps:
      - name: Download unified suite JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${bundleArtifact}
          path: release-assets

      - name: Publish unified JAR to GitHub Releases
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || 'latest' }}
          name: \${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || '${releaseTitle}' }}
          prerelease: \${{ !startsWith(github.ref, 'refs/tags/v') }}
          make_latest: \${{ startsWith(github.ref, 'refs/tags/v') && 'true' || 'false' }}
          generate_release_notes: true
          files: release-assets/${bundle.fileName}
`
    : `
  publish-release:
    name: ${releaseJobLabel}
    needs: ${needsList}
    if: ${releaseCondition}
    runs-on: ubuntu-latest
    steps:
      - name: Download ${villagerModId} JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${villagerArtifact}
          path: release-assets

      - name: Download ${golemModId} JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${golemArtifact}
          path: release-assets
${
  hasBuilder
    ? `
      - name: Download ${builderModId} JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${builderArtifact}
          path: release-assets
`
    : ''
}${extraMods
  .map(
    (m) => `
      - name: Download ${m.modId} JAR artifact
        uses: actions/download-artifact@v4
        with:
          name: ${m.modId}-fabric-${m.mcVersion}-jar
          path: release-assets
`,
  )
  .join('')}
      - name: Publish ${countLower} JARs to GitHub Releases
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || 'latest' }}
          name: \${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || '${releaseTitle}' }}
          prerelease: \${{ !startsWith(github.ref, 'refs/tags/v') }}
          make_latest: \${{ startsWith(github.ref, 'refs/tags/v') && 'true' || 'false' }}
          generate_release_notes: true
          files: release-assets/*.jar
`
}`;
}

export function buildMonoRepoReadme(params: {
  villagerConfig: ModConfig;
  golemConfig: GolemModConfig;
  villagerModId: string;
  golemModId: string;
  villagerFolder: string;
  golemFolder: string;
  builderModId?: string;
  builderModName?: string;
  builderModVersion?: string;
  builderMcVersion?: string;
  builderFabricLoaderVersion?: string;
  builderJavaTarget?: string;
  builderFolder?: string;
  extraMods?: ExtraMonoRepoMod[];
  prefs?: Partial<GitHubCiPreferences>;
  bundle?: BundleJarOptions;
}): string {
  const {
    villagerConfig,
    golemConfig,
    villagerModId,
    golemModId,
    villagerFolder,
    golemFolder,
    builderModId,
    builderModName,
    builderModVersion,
    builderMcVersion,
    builderFabricLoaderVersion,
    builderJavaTarget,
    builderFolder,
    extraMods = [],
    prefs,
    bundle,
  } = params;

  const hasBuilder = Boolean(
    builderModId && builderMcVersion && builderJavaTarget && builderFolder,
  );
  const mergedPrefs = { ...DEFAULT_GITHUB_CI_PREFS, ...prefs };
  const urls = buildGitHubRepoUrls(mergedPrefs);
  const villagerGradle = resolveGradleVersion(villagerConfig.targetMcVersion);
  const golemGradle = resolveGradleVersion(golemConfig.targetMcVersion);
  const builderGradle = hasBuilder
    ? resolveGradleVersion(builderMcVersion!)
    : '';

  const totalMods = 2 + (hasBuilder ? 1 : 0) + extraMods.length;
  const countWord =
    totalMods === 2 ? 'two' : totalMods === 3 ? 'three' : totalMods === 5 ? 'five' : String(totalMods);
  const countCap = countWord.charAt(0).toUpperCase() + countWord.slice(1);
  const countShort = totalMods === 2 ? 'both' : `all ${totalMods}`;
  const countShortCap = totalMods === 2 ? 'Both' : `All ${totalMods}`;

  const heading = bundle
    ? `# ${mergedPrefs.githubRepo} — VillagerMod Suite (${totalMods} Fabric Mods)`
    : `# ${mergedPrefs.githubRepo} — ${countCap} Separate Fabric Mods`;
  const intro = bundle
    ? `This repository hosts **${countWord} completely independent Fabric mod projects** side by side with **zero shared code and zero cross-mod dependencies**, plus automated GitHub Actions builds that compile ${countShort} mods in parallel and package them into a single Fabric Jar-in-Jar bundle (**\`${bundle.fileName}\`**) for **GitHub Releases**.`
    : `This repository hosts **${countWord} completely independent Fabric mod projects** side by side with **zero shared code and zero cross-mod dependencies**, plus automated GitHub Actions builds that ensure every Gradle wrapper is ready and ship ${countShort} playable \`.jar\` files to **Actions Artifacts** and **GitHub Releases**.`;
  const builderSection = hasBuilder
    ? `- **\`${builderFolder}/\`** — **${builderModName ?? 'Builder Villager'}** (\`${builderModId}\`)
  - Target: Minecraft \`${builderMcVersion}\`, Fabric Loader \`>=${builderFabricLoaderVersion ?? '0.18.4'}\`, Java \`${builderJavaTarget}\`, Gradle \`${builderGradle}\`
  - Output: \`${builderModId}-${builderModVersion ?? '1.0.0'}.jar\`
`
    : '';
  const extraSections = extraMods
    .map(
      (m) => `- **\`${m.folder}/\`** — **${m.modName}** (\`${m.modId}\`)
  - Target: Minecraft \`${m.mcVersion}\`, Fabric Loader \`>=${m.fabricLoaderVersion}\`, Java \`${m.javaTarget}\`, Gradle \`${m.gradleVersion ?? resolveGradleVersion(m.targetMcVersion)}\`
  - Output: \`${m.modId}-${m.modVersion}.jar\`
`,
    )
    .join('');

  const workflowSummary = bundle
    ? `- **\`.github/workflows/build-all.yml\`** — Ensures binary \`gradle-wrapper.jar\` files exist, compiles ${countShort} standalone JARs in parallel, commits missing wrappers back once (\`[skip ci]\`), packs them into **\`${bundle.fileName}\`** via \`scripts/package_suite.py\`, and publishes only that unified \`.jar\` to GitHub Releases.`
    : `- **\`.github/workflows/build-all.yml\`** — Ensures binary \`gradle-wrapper.jar\` files exist, compiles ${countShort} standalone JARs in parallel, commits missing wrappers back once (\`[skip ci]\`), uploads ${countWord} separate artifacts, and publishes ${countShort} \`.jar\` files to GitHub Releases.`;
  const workflowName = bundle
    ? 'Build VillagerMod Suite (Unified JAR)'
    : `Build ${countShortCap} Fabric Mods (Separate JARs)`;
  const bundleArtifactName = bundle
    ? `${bundle.fileName.replace(/\.jar$/i, '')}-jar`
    : '';
  const allArtifacts = [
    `\`${villagerModId}-fabric-${villagerConfig.minecraftVersion}-jar\``,
    `\`${golemModId}-fabric-${golemConfig.minecraftVersion}-jar\``,
    ...(hasBuilder ? [`\`${builderModId}-fabric-${builderMcVersion}-jar\``] : []),
    ...extraMods.map((m) => `\`${m.modId}-fabric-${m.mcVersion}-jar\``),
  ];
  const artifactsLine =
    allArtifacts.length === 2
      ? `${allArtifacts[0]} and ${allArtifacts[1]}`
      : `${allArtifacts.slice(0, -1).join(', ')}, and ${allArtifacts[allArtifacts.length - 1]}`;
  const allFolders = [
    villagerFolder,
    golemFolder,
    ...(hasBuilder ? [builderFolder!] : []),
    ...extraMods.map((m) => m.folder),
  ];
  const localCmds = allFolders
    .map((folder, i) => (i === 0 ? `cd ${folder} && ./gradlew build` : `cd ../${folder} && ./gradlew build`))
    .join('\n');
  const builderTip = hasBuilder
    ? `- **Builder Villagers (\`${builderModId}\`):** Place a **Foreman's Desk** and a **Builder's Workbench**, recruit builders into the roster, right-click the Foreman's Desk, enter the target **X / Y / Z** coordinates and facing **N/E/S/W**, pick a blueprint, and dispatch.\n`
    : '';
  const extraTips = extraMods
    .filter((m) => Boolean(m.diagnosticTip))
    .map((m) => `${m.diagnosticTip}\n`)
    .join('');

  return `${heading}

${intro}

## Repository Projects
- **\`${villagerFolder}/\`** — **${villagerConfig.modName}** (\`${villagerModId}\`)
  - Target: Minecraft \`${villagerConfig.minecraftVersion}\`, Fabric Loader \`>=${villagerConfig.fabricLoaderVersion}\`, Java \`${villagerConfig.javaTarget}\`, Gradle \`${villagerGradle}\`
  - Output: \`${villagerModId}-${villagerConfig.modVersion}.jar\`
- **\`${golemFolder}/\`** — **${golemConfig.modName}** (\`${golemModId}\`)
  - Target: Minecraft \`${golemConfig.minecraftVersion}\`, Fabric Loader \`>=${golemConfig.fabricLoaderVersion}\`, Java \`${golemConfig.javaTarget}\`, Gradle \`${golemGradle}\`
  - Output: \`${golemModId}-${golemConfig.modVersion}.jar\`
${builderSection}${extraSections}${workflowSummary}

## Download Compiled \`.jar\` ${bundle ? 'File' : 'Files'} (Zero Local Setup)
1. Open [GitHub Actions](${urls.actionsUrl}) and watch **${workflowName}** complete (or click **Run workflow**).
${
  bundle
    ? `2. Download **\`${bundle.fileName}\`** from:
   - [GitHub Releases](${urls.releasesUrl}) — permanent direct download (\`latest\` prerelease on \`${mergedPrefs.defaultBranch}\` or tagged \`v*\` releases).
   - **Actions Artifacts** — \`${bundleArtifactName}\` (plus individual per-mod artifacts if needed for debugging).
3. Place \`${bundle.fileName}\` into your Minecraft \`mods/\` folder alongside **Fabric API** (do not also drop the separate individual JARs).`
    : `2. Download any or all \`.jar\` files from:
   - [GitHub Releases](${urls.releasesUrl}) — permanent direct downloads (\`latest\` prerelease on \`${mergedPrefs.defaultBranch}\` or tagged \`v*\` releases).
   - **Actions Artifacts** — ${artifactsLine}.
3. Place the \`.jar\` files into your Minecraft \`mods/\` folder alongside **Fabric API**.`
}

## Required One-Time Repository Setting
In GitHub, open [Settings → Actions → General](${urls.settingsActionsUrl}), scroll to **Workflow permissions**, select **Read and write permissions**, and click **Save**. This lets the workflow create GitHub Releases and commit generated \`gradle-wrapper.jar\` files back on the first run.

## Local Build (Optional)
Once the repository has \`gradle-wrapper.jar\` (included in \`${builderFolder ?? golemFolder}/\` or committed on the first GitHub Actions run), build any folder independently:
\`\`\`bash
${localCmds}
\`\`\`
On Windows PowerShell, use \`.\\gradlew.bat build\`.

## Quick In-Game Diagnostics
- **Villagers (\`/${villagerModId} breedstatus\`):** Needs one Male + one Female adult, food (3 bread or 12 carrots/potatoes/beetroots each), and 1 unclaimed bed per baby. Run \`/${villagerModId} breed\` to test immediately.
- **Iron Golems (\`/${golemModId} info\`):** Needs one Male + one Female adult within 16 blocks given poppies within 30s, plus ${golemConfig.ironCostPerBirth} iron ingots (pregnancy defaults to ${Math.round(golemConfig.pregnancyDurationTicks / 20)}s).
${builderTip}${extraTips}`;
}

export function buildGitPushCommands(params: {
  prefs: GitHubCiPreferences;
  branch?: string;
}): string {
  const { prefs } = params;
  const urls = buildGitHubRepoUrls(prefs);
  const branch = sanitizeBranchName(params.branch ?? prefs.defaultBranch);
  return `git init
git add .
git commit -m "feat: add Fabric mods, Gradle projects, and GitHub Actions CI"
git branch -M ${branch}
git remote add origin ${urls.remoteUrl}
git push -u origin ${branch}`;
}

export function buildReleaseTagCommands(version = 'v1.0.0'): string {
  const cleanTag = version.trim().startsWith('v') ? version.trim() : `v${version.trim() || '1.0.0'}`;
  return `git tag ${cleanTag}
git push origin ${cleanTag}`;
}
