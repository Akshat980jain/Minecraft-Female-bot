import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGitAttributes,
  buildGitHubRepoUrls,
  buildGitPushCommands,
  buildModGitIgnore,
  buildMonoRepoWorkflowYaml,
  buildReleaseTagCommands,
  buildRootGitIgnore,
  buildSingleModWorkflowYaml,
  buildSuiteManifestJson,
  DEFAULT_GITHUB_CI_PREFS,
  resolveGradleVersion,
  sanitizeBranchName,
  sanitizeGitHubSegment,
} from './githubCiGenerator';
import { PACKAGE_SUITE_SCRIPT } from './suitePackerScript';
import { DEFAULT_MOD_CONFIG } from './modConfigDefaults';
import { generateModFiles } from './modGenerator';
import { DEFAULT_GOLEM_MOD_CONFIG } from './golemConfigDefaults';
import { generateGolemModFiles } from './golemModGenerator';

test('resolveGradleVersion pins 9.5.0 SemVer for MC 26.2 and 8.12 for legacy', () => {
  assert.equal(resolveGradleVersion('26.2'), '9.5.0');
  assert.equal(resolveGradleVersion('1.21.5'), '8.12');
  assert.equal(resolveGradleVersion('1.21.4'), '8.12');
});

test('GitHub owner/repo/branch sanitizers handle empty and malformed input safely', () => {
  assert.equal(sanitizeGitHubSegment('  Akshat 980/jain!  ', 'fallback'), 'Akshat-980-jain');
  assert.equal(sanitizeGitHubSegment('', 'your-repo'), 'your-repo');
  assert.equal(sanitizeBranchName(' feature / ci '), 'feature-/-ci');
  assert.equal(sanitizeBranchName('   '), 'main');

  const urls = buildGitHubRepoUrls(DEFAULT_GITHUB_CI_PREFS);
  assert.equal(urls.owner, 'Akshat980jain');
  assert.equal(urls.repo, 'Minecraft-Female-bot');
  assert.equal(urls.remoteUrl, 'https://github.com/Akshat980jain/Minecraft-Female-bot.git');
});

test('single-mod workflows check gradle-wrapper.jar (never just gradlew), bootstrap wrapper, and publish Releases', () => {
  const villagerFiles = generateModFiles(DEFAULT_MOD_CONFIG);
  const golemFiles = generateGolemModFiles(DEFAULT_GOLEM_MOD_CONFIG);

  for (const [label, files, modId] of [
    ['villager', villagerFiles, 'villagergender'],
    ['golem', golemFiles, 'golemfamily'],
  ] as const) {
    const workflow = files.find((f) => f.path === '.github/workflows/build.yml')!.content;
    assert.ok(workflow.includes('if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then'), `${label} workflow must check binary gradle-wrapper.jar`);
    assert.ok(!workflow.includes('if [ -f gradlew ]; then'), `${label} workflow must NOT rely on placeholder gradlew check`);
    assert.ok(workflow.includes('gradle wrapper --gradle-version 9.5.0 --distribution-type bin --no-daemon'), `${label} workflow must bootstrap Gradle 9.5.0 wrapper`);
    assert.ok(workflow.includes('permissions:\n  contents: write'), `${label} workflow must declare contents: write`);
    assert.ok(workflow.includes('softprops/action-gh-release@v2'), `${label} workflow must publish GitHub Releases`);
    assert.ok(workflow.includes('!build/libs/*-sources.jar'), `${label} workflow must exclude sources jar`);
    assert.ok(workflow.includes('[skip ci]'), `${label} wrapper commit must include [skip ci]`);
    assert.ok(workflow.includes(`name: ${modId}-fabric-26.2-jar`), `${label} artifact name mismatch`);

    assert.ok(files.some((f) => f.path === '.gitignore'), `${label} must include .gitignore`);
    assert.ok(files.some((f) => f.path === '.gitattributes'), `${label} must include .gitattributes`);
  }

  const wrapperProps = villagerFiles.find((f) => f.path === 'gradle/wrapper/gradle-wrapper.properties')!.content;
  assert.ok(wrapperProps.includes('gradle-9.5.0-bin.zip'), 'villager wrapper must align to SemVer gradle-9.5.0-bin.zip');
  const golemWrapperProps = golemFiles.find((f) => f.path === 'gradle/wrapper/gradle-wrapper.properties')!.content;
  assert.ok(golemWrapperProps.includes('gradle-9.5.0-bin.zip'), 'golem wrapper must align to SemVer gradle-9.5.0-bin.zip');
});

test('workflow generator toggles autoCommitWrapper and publishRollingRelease accurately', () => {
  const minimal = buildSingleModWorkflowYaml({
    modId: 'mymod',
    minecraftVersion: '26.2',
    targetMcVersion: '26.2',
    javaTarget: '25',
    options: { autoCommitWrapper: false, publishRollingRelease: false, defaultBranch: 'trunk' },
  });
  assert.ok(!minimal.includes('commit-wrapper:'));
  assert.ok(!minimal.includes("refs/heads/trunk"));
  assert.ok(minimal.includes('branches: [ trunk, main ]'));

  const mono = buildMonoRepoWorkflowYaml({
    villagerModId: 'villagergender',
    villagerMcVersion: '26.2',
    villagerTargetMcVersion: '26.2',
    villagerJavaTarget: '25',
    villagerFolder: 'villagergender-26.2',
    golemModId: 'golemfamily',
    golemMcVersion: '26.2',
    golemTargetMcVersion: '26.2',
    golemJavaTarget: '25',
    golemFolder: 'golemfamily-26.2',
    options: { autoCommitWrapper: true, publishRollingRelease: true, defaultBranch: 'main' },
  });
  assert.ok(mono.includes('commit-wrappers:'));
  assert.ok(mono.includes('publish-release:'));
  assert.ok(mono.includes('softprops/action-gh-release@v2'));
  assert.ok(mono.includes('if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then'));
  assert.ok(mono.includes('[skip ci]'));

  const tri = buildMonoRepoWorkflowYaml({
    villagerModId: 'villagergender',
    villagerMcVersion: '26.2',
    villagerTargetMcVersion: '26.2',
    villagerJavaTarget: '25',
    villagerFolder: 'villagergender-26.2',
    golemModId: 'golemfamily',
    golemMcVersion: '26.2',
    golemTargetMcVersion: '26.2',
    golemJavaTarget: '25',
    golemFolder: 'golemfamily-26.2',
    builderModId: 'builder_villager',
    builderMcVersion: '26.2',
    builderTargetMcVersion: '26.2',
    builderJavaTarget: '25',
    builderFolder: 'builder_villager-26.2',
    options: { autoCommitWrapper: true, publishRollingRelease: true, defaultBranch: 'main' },
  });
  assert.ok(tri.includes('Build All 3 Fabric Mods (Separate JARs)'));
  assert.ok(tri.includes('build-builder-mod:'));
  assert.ok(tri.includes('name: builder_villager-fabric-26.2-jar'));
  assert.ok(tri.includes('needs: [build-villager-mod, build-golem-mod, build-builder-mod]'));
  assert.ok(tri.includes('Latest Build (All 3 Fabric Mods)'));
});

test('gitignore, gitattributes, push commands, and tag commands contain expected hygiene entries', () => {
  assert.ok(buildRootGitIgnore().includes('!**/gradle/wrapper/gradle-wrapper.jar'));
  assert.ok(buildRootGitIgnore().includes('node_modules/'));
  assert.ok(buildModGitIgnore().includes('!gradle/wrapper/gradle-wrapper.jar'));
  assert.ok(buildGitAttributes().includes('gradlew text eol=lf'));
  assert.ok(buildGitAttributes().includes('*.jar binary'));

  const pushCmd = buildGitPushCommands({ prefs: DEFAULT_GITHUB_CI_PREFS });
  assert.ok(pushCmd.includes('https://github.com/Akshat980jain/Minecraft-Female-bot.git'));
  assert.ok(buildReleaseTagCommands('1.2.0').includes('git tag v1.2.0'));
});

test('unified Jar-in-Jar bundle mode emits package-suite job, single-JAR release, and matching packer script', async () => {
  const fs = await import('node:fs');
  const onDiskScript = fs.readFileSync('scripts/package_suite.py', 'utf8');
  assert.equal(PACKAGE_SUITE_SCRIPT, onDiskScript, 'embedded PACKAGE_SUITE_SCRIPT must stay synced with scripts/package_suite.py');

  const manifest = JSON.parse(
    buildSuiteManifestJson({
      suiteId: 'villagermod_suite',
      suiteName: 'VillagerMod Suite (All 11 Mods)',
      version: '1.0.0',
      mcVersion: '26.2',
      javaVersion: '25',
      minFabricLoader: '0.19.5',
      nestedJarNames: ['mod-a-1.0.0.jar', 'mod-b-1.0.0.jar'],
      hasIcon: true,
    }),
  );
  assert.equal(manifest.id, 'villagermod_suite');
  assert.equal(manifest.depends.fabricloader, '>=0.19.5');
  assert.equal(manifest.icon, 'assets/villagermod_suite/icon.png');
  assert.deepEqual(manifest.jars, [
    { file: 'META-INF/jars/mod-a-1.0.0.jar' },
    { file: 'META-INF/jars/mod-b-1.0.0.jar' },
  ]);

  const unified = buildMonoRepoWorkflowYaml({
    villagerModId: 'villagergender',
    villagerMcVersion: '26.2',
    villagerTargetMcVersion: '26.2',
    villagerJavaTarget: '25',
    villagerFolder: 'villagergender-26.2',
    golemModId: 'golemfamily',
    golemMcVersion: '26.2',
    golemTargetMcVersion: '26.2',
    golemJavaTarget: '25',
    golemFolder: 'golemfamily-26.2',
    options: {
      autoCommitWrapper: true,
      publishRollingRelease: true,
      defaultBranch: 'main',
      bundle: {
        modId: 'villagermod_suite',
        modName: 'VillagerMod Suite (All 11 Mods)',
        version: '1.0.0',
        fileName: 'villagermod-suite-26.2-1.0.0.jar',
        minFabricLoader: '0.18.4',
        maxFabricLoader: '0.19.5',
        mcVersion: '26.2',
        javaVersion: '25',
        iconPath: 'villagergender-26.2/src/main/resources/assets/villagergender/icon.png',
      },
    },
  });
  assert.ok(unified.includes('name: Build VillagerMod Suite (Unified JAR)'));
  assert.ok(unified.includes('package-suite:'));
  assert.ok(unified.includes('python3 scripts/package_suite.py'));
  assert.ok(unified.includes('needs: [package-suite]'));
  assert.ok(unified.includes('files: release-assets/villagermod-suite-26.2-1.0.0.jar'));
});

