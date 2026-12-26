import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MOD_CONFIG } from './modConfigDefaults';
import { DEFAULT_GOLEM_MOD_CONFIG } from './golemConfigDefaults';
import { DEFAULT_MOD_OPTIONS as DEFAULT_BUILDER_MOD_OPTIONS } from '../builder/modgen/types';
import { buildBundleMeta } from './bundleZipExporter';

test('buildBundleMeta keeps all 6 standalone mod projects in separate folders with 6-JAR GitHub Release workflow', () => {
  const meta = buildBundleMeta(DEFAULT_MOD_CONFIG, DEFAULT_GOLEM_MOD_CONFIG);

  assert.equal(meta.filename, 'all-six-mods-bundle-26.2.zip');
  assert.equal(meta.villagerFolder, 'villagergender-26.2');
  assert.equal(meta.golemFolder, 'golemfamily-26.2');
  assert.equal(meta.builderFolder, 'builder_villager-26.2');
  assert.equal(meta.charterFolder, 'villagecharter-26.2');
  assert.equal(meta.worldFolder, 'villageworld-26.2');
  assert.equal(meta.watchFolder, 'villagewatch-26.2');
  assert.equal(
    new Set([
      meta.villagerFolder,
      meta.golemFolder,
      meta.builderFolder,
      meta.charterFolder,
      meta.worldFolder,
      meta.watchFolder,
    ]).size,
    6,
  );

  // 6-job workflow builds each project independently from its own folder
  assert.ok(meta.workflowYaml.includes('Build All 6 Fabric Mods (Separate JARs)'));
  assert.ok(meta.workflowYaml.includes('build-villager-mod:'));
  assert.ok(meta.workflowYaml.includes('build-golem-mod:'));
  assert.ok(meta.workflowYaml.includes('build-builder-mod:'));
  assert.ok(meta.workflowYaml.includes('build-charter-mod:'));
  assert.ok(meta.workflowYaml.includes('build-world-mod:'));
  assert.ok(meta.workflowYaml.includes('build-watch-mod:'));
  assert.ok(meta.workflowYaml.includes('working-directory: villagergender-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: golemfamily-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: builder_villager-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: villagecharter-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: villageworld-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: villagewatch-26.2'));
  assert.ok(meta.workflowYaml.includes('name: villagergender-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: golemfamily-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: builder_villager-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: villagecharter-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: villageworld-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: villagewatch-fabric-26.2-jar'));
  assert.ok(
    meta.workflowYaml.includes(
      'needs: [build-villager-mod, build-golem-mod, build-builder-mod, build-charter-mod, build-world-mod, build-watch-mod]',
    ),
  );
  assert.ok(meta.workflowYaml.includes('if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then'));
  assert.ok(meta.workflowYaml.includes('gradle wrapper --gradle-version 9.5.0'));
  assert.ok(meta.workflowYaml.includes('commit-wrappers:'));
  assert.ok(
    meta.workflowYaml.includes(
      'for dir in "villagergender-26.2" "golemfamily-26.2" "builder_villager-26.2" "villagecharter-26.2" "villageworld-26.2" "villagewatch-26.2"; do',
    ),
  );
  assert.ok(meta.workflowYaml.includes('publish-release:'));
  assert.ok(meta.workflowYaml.includes('Latest Build (All 6 Fabric Mods)'));
  assert.ok(meta.workflowYaml.includes('softprops/action-gh-release@v2'));

  // Hygiene files included
  assert.ok(meta.gitignore.includes('!**/gradle/wrapper/gradle-wrapper.jar'));
  assert.ok(meta.gitattributes.includes('gradlew text eol=lf'));

  // README documents zero cross-mod dependencies, Releases, and all 6 separate builds
  assert.ok(meta.readme.includes('villagergender-26.2/'));
  assert.ok(meta.readme.includes('golemfamily-26.2/'));
  assert.ok(meta.readme.includes('builder_villager-26.2/'));
  assert.ok(meta.readme.includes('villagecharter-26.2/'));
  assert.ok(meta.readme.includes('villageworld-26.2/'));
  assert.ok(meta.readme.includes('villagewatch-26.2/'));
  assert.ok(meta.readme.includes('zero cross-mod dependencies'));
  assert.ok(meta.readme.includes('/villagergender breedstatus'));
  assert.ok(meta.readme.includes('/golemfamily info'));
  assert.ok(meta.readme.includes('builder_villager'));
  assert.ok(meta.readme.includes('/villagecharter status'));
  assert.ok(meta.readme.includes('/villageworld status'));
  assert.ok(meta.readme.includes('/villagewatch status'));
  assert.ok(meta.readme.includes('Akshat980jain/Minecraft-Female-bot'));
});

test('buildBundleMeta handles mixed MC versions cleanly in bundle filename', () => {
  const meta = buildBundleMeta(
    { ...DEFAULT_MOD_CONFIG, minecraftVersion: '1.21.5', targetMcVersion: '1.21.5', javaTarget: '21' },
    { ...DEFAULT_GOLEM_MOD_CONFIG, minecraftVersion: '26.2', targetMcVersion: '26.2', javaTarget: '25' },
    undefined,
    { ...DEFAULT_BUILDER_MOD_OPTIONS, mcVersion: '26.2', javaVersion: 25 },
  );
  assert.equal(meta.filename, 'all-six-mods-bundle-1.21.5-26.2.zip');
  assert.ok(meta.workflowYaml.includes("java-version: '21'"));
  assert.ok(meta.workflowYaml.includes("java-version: '25'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '8.12'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '9.5.0'"));
});

test('on-disk .github/workflows/build-all.yml and README.md include all 6 mods including villagewatch', async () => {
  const fs = await import('node:fs');
  const workflow = fs.readFileSync('.github/workflows/build-all.yml', 'utf8');
  const readme = fs.readFileSync('README.md', 'utf8');
  assert.ok(workflow.includes('name: Build All 6 Fabric Mods (Separate JARs)'));
  assert.ok(workflow.includes('build-watch-mod:'));
  assert.ok(workflow.includes('working-directory: villagewatch-26.2'));
  assert.ok(workflow.includes('name: villagewatch-fabric-26.2-jar'));
  assert.ok(workflow.includes('Latest Build (All 6 Fabric Mods)'));
  assert.ok(readme.includes('villagewatch-26.2/'));
  assert.ok(readme.includes('Build All 6 Fabric Mods (Separate JARs)'));
});
