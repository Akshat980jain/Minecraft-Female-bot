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

export interface CiWorkflowOptions {
  autoCommitWrapper?: boolean;
  publishRollingRelease?: boolean;
  defaultBranch?: string;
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

  const allJobIds = hasBuilder
    ? ['build-villager-mod', 'build-golem-mod', 'build-builder-mod']
    : ['build-villager-mod', 'build-golem-mod'];
  const needsList = `[${allJobIds.join(', ')}]`;
  const wrapperCheckExpr = allJobIds
    .map((id) => `needs.${id}.outputs.wrapper_generated == 'true'`)
    .join(' || ');
  const workflowTitle = hasBuilder
    ? 'Build All 3 Fabric Mods (Separate JARs)'
    : 'Build Both Fabric Mods (Separate JARs)';
  const releaseTitle = hasBuilder
    ? 'Latest Build (All 3 Fabric Mods)'
    : 'Latest Build (Both Fabric Mods)';
  const releaseJobLabel = hasBuilder
    ? 'Publish GitHub Release (All 3 JARs)'
    : 'Publish GitHub Release (Both JARs)';
  const dispatchDesc = hasBuilder
    ? 'Publish all 3 compiled .jar files to GitHub Releases'
    : 'Publish both compiled .jar files to GitHub Releases';

  const releaseCondition = publishRollingRelease
    ? `github.event_name != 'pull_request' && (startsWith(github.ref, 'refs/tags/v') || github.ref == 'refs/heads/${branch}' || (github.event_name == 'workflow_dispatch' && inputs.publish_release))`
    : `github.event_name != 'pull_request' && (startsWith(github.ref, 'refs/tags/v') || (github.event_name == 'workflow_dispatch' && inputs.publish_release))`;

  const builderJobBlock = hasBuilder
    ? `
  build-builder-mod:
    name: Build ${builderModId}
    runs-on: ubuntu-latest
    outputs:
      wrapper_generated: \${{ steps.wrapper.outputs.generated }}
    defaults:
      run:
        working-directory: ${builderFolder}
    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Java ${builderJavaTarget}
        uses: actions/setup-java@v4
        with:
          java-version: '${builderJavaTarget}'
          distribution: 'temurin'

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '${builderGradle}'

      - name: Ensure binary Gradle wrapper exists
        id: wrapper
        run: |
          if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then
            echo "Bootstrapping Gradle ${builderGradle} wrapper for ${builderFolder}..."
            gradle wrapper --gradle-version ${builderGradle} --distribution-type bin --no-daemon
            echo "generated=true" >> "$GITHUB_OUTPUT"
          else
            echo "generated=false" >> "$GITHUB_OUTPUT"
          fi
          chmod +x gradlew

      - name: Build ${builderModId} JAR
        run: ./gradlew build --no-daemon

      - name: Upload ${builderModId} JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${builderArtifact}
          path: |
            ${builderFolder}/build/libs/*.jar
            !${builderFolder}/build/libs/*-sources.jar
            !${builderFolder}/build/libs/*-dev.jar
${
  autoCommitWrapper
    ? `
      - name: Upload ${builderModId} generated wrapper
        if: steps.wrapper.outputs.generated == 'true' && github.event_name != 'pull_request'
        uses: actions/upload-artifact@v4
        with:
          name: ${builderModId}-gradle-wrapper
          path: |
            ${builderFolder}/gradlew
            ${builderFolder}/gradlew.bat
            ${builderFolder}/gradle/wrapper/gradle-wrapper.jar
            ${builderFolder}/gradle/wrapper/gradle-wrapper.properties
`
    : ''
}`
    : '';

  const commitWrapperDirs = hasBuilder
    ? `"${villagerFolder}" "${golemFolder}" "${builderFolder}"`
    : `"${villagerFolder}" "${golemFolder}"`;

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
}${builderJobBlock}${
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
}
      - name: Commit generated wrappers back to repository
        run: |
          if [ -f "${villagerFolder}/gradlew" ]; then chmod +x "${villagerFolder}/gradlew"; fi
          if [ -f "${golemFolder}/gradlew" ]; then chmod +x "${golemFolder}/gradlew"; fi${
            hasBuilder
              ? `\n          if [ -f "${builderFolder}/gradlew" ]; then chmod +x "${builderFolder}/gradlew"; fi`
              : ''
          }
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
}
      - name: Publish ${hasBuilder ? 'all 3' : 'both'} JARs to GitHub Releases
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || 'latest' }}
          name: \${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || '${releaseTitle}' }}
          prerelease: \${{ !startsWith(github.ref, 'refs/tags/v') }}
          make_latest: \${{ startsWith(github.ref, 'refs/tags/v') && 'true' || 'false' }}
          generate_release_notes: true
          files: release-assets/*.jar
`;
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
  prefs?: Partial<GitHubCiPreferences>;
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
    prefs,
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

  const heading = hasBuilder
    ? `# ${mergedPrefs.githubRepo} — Three Separate Fabric Mods`
    : `# ${mergedPrefs.githubRepo} — Two Separate Fabric Mods`;
  const intro = hasBuilder
    ? `This repository hosts **three completely independent Fabric mod projects** side by side with **zero shared code and zero cross-mod dependencies**, plus automated GitHub Actions builds that ensure every Gradle wrapper is ready and ship all 3 playable \`.jar\` files to **Actions Artifacts** and **GitHub Releases**.`
    : `This repository hosts **two completely independent Fabric mod projects** side by side with **zero shared code and zero cross-mod dependencies**, plus automated GitHub Actions builds that generate the Gradle wrapper and ship both playable \`.jar\` files to **Actions Artifacts** and **GitHub Releases**.`;
  const builderSection = hasBuilder
    ? `- **\`${builderFolder}/\`** — **${builderModName ?? 'Builder Villager'}** (\`${builderModId}\`)
  - Target: Minecraft \`${builderMcVersion}\`, Fabric Loader \`>=${builderFabricLoaderVersion ?? '0.20.1'}\`, Java \`${builderJavaTarget}\`, Gradle \`${builderGradle}\`
  - Output: \`${builderModId}-${builderModVersion ?? '1.0.0'}.jar\`
`
    : '';
  const workflowSummary = hasBuilder
    ? `- **\`.github/workflows/build-all.yml\`** — Ensures binary \`gradle-wrapper.jar\` files exist, compiles all 3 standalone JARs in parallel, commits missing wrappers back once (\`[skip ci]\`), uploads three separate artifacts, and publishes all 3 \`.jar\` files to GitHub Releases.`
    : `- **\`.github/workflows/build-all.yml\`** — Generates missing binary \`gradle-wrapper.jar\` files automatically, compiles both standalone JARs in parallel, commits wrapper files back once (\`[skip ci]\`), uploads two separate artifacts, and publishes both \`.jar\` files to GitHub Releases.`;
  const workflowName = hasBuilder
    ? 'Build All 3 Fabric Mods (Separate JARs)'
    : 'Build Both Fabric Mods (Separate JARs)';
  const artifactsLine = hasBuilder
    ? `\`${villagerModId}-fabric-${villagerConfig.minecraftVersion}-jar\`, \`${golemModId}-fabric-${golemConfig.minecraftVersion}-jar\`, and \`${builderModId}-fabric-${builderMcVersion}-jar\``
    : `\`${villagerModId}-fabric-${villagerConfig.minecraftVersion}-jar\` and \`${golemModId}-fabric-${golemConfig.minecraftVersion}-jar\``;
  const localCmds = hasBuilder
    ? `cd ${villagerFolder} && ./gradlew build
cd ../${golemFolder} && ./gradlew build
cd ../${builderFolder} && ./gradlew build`
    : `cd ${villagerFolder} && ./gradlew build
cd ../${golemFolder} && ./gradlew build`;
  const builderTip = hasBuilder
    ? `- **Builder Villagers (\`${builderModId}\`):** Place a **Foreman's Desk** and a **Builder's Workbench**, recruit builders into the roster, right-click the Foreman's Desk, enter the target **X / Y / Z** coordinates and facing **N/E/S/W**, pick a blueprint, and dispatch.\n`
    : '';

  return `${heading}

${intro}

## Repository Projects
- **\`${villagerFolder}/\`** — **${villagerConfig.modName}** (\`${villagerModId}\`)
  - Target: Minecraft \`${villagerConfig.minecraftVersion}\`, Fabric Loader \`>=${villagerConfig.fabricLoaderVersion}\`, Java \`${villagerConfig.javaTarget}\`, Gradle \`${villagerGradle}\`
  - Output: \`${villagerModId}-${villagerConfig.modVersion}.jar\`
- **\`${golemFolder}/\`** — **${golemConfig.modName}** (\`${golemModId}\`)
  - Target: Minecraft \`${golemConfig.minecraftVersion}\`, Fabric Loader \`>=${golemConfig.fabricLoaderVersion}\`, Java \`${golemConfig.javaTarget}\`, Gradle \`${golemGradle}\`
  - Output: \`${golemModId}-${golemConfig.modVersion}.jar\`
${builderSection}${workflowSummary}

## Download Compiled \`.jar\` Files (Zero Local Setup)
1. Open [GitHub Actions](${urls.actionsUrl}) and watch **${workflowName}** complete (or click **Run workflow**).
2. Download any or all \`.jar\` files from:
   - [GitHub Releases](${urls.releasesUrl}) — permanent direct downloads (\`latest\` prerelease on \`${mergedPrefs.defaultBranch}\` or tagged \`v*\` releases).
   - **Actions Artifacts** — ${artifactsLine}.
3. Place the \`.jar\` files into your Minecraft \`mods/\` folder alongside **Fabric API**.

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
${builderTip}`;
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
