import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MOD_CONFIG } from './modConfigDefaults';
import { DEFAULT_GOLEM_MOD_CONFIG } from './golemConfigDefaults';
import { DEFAULT_MOD_OPTIONS as DEFAULT_BUILDER_MOD_OPTIONS } from '../builder/modgen/types';
import { buildBundleMeta } from './bundleZipExporter';

test('buildBundleMeta keeps villager, golem, and builder projects in separate folders with 3-JAR GitHub Release workflow', () => {
  const meta = buildBundleMeta(DEFAULT_MOD_CONFIG, DEFAULT_GOLEM_MOD_CONFIG);

  assert.equal(meta.filename, 'all-three-mods-bundle-26.2.zip');
  assert.equal(meta.villagerFolder, 'villagergender-26.2');
  assert.equal(meta.golemFolder, 'golemfamily-26.2');
  assert.equal(meta.builderFolder, 'builder_villager-26.2');
  assert.equal(
    new Set([meta.villagerFolder, meta.golemFolder, meta.builderFolder]).size,
    3,
  );

  // 3-job workflow builds each project independently from its own folder
  assert.ok(meta.workflowYaml.includes('Build All 3 Fabric Mods (Separate JARs)'));
  assert.ok(meta.workflowYaml.includes('build-villager-mod:'));
  assert.ok(meta.workflowYaml.includes('build-golem-mod:'));
  assert.ok(meta.workflowYaml.includes('build-builder-mod:'));
  assert.ok(meta.workflowYaml.includes('working-directory: villagergender-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: golemfamily-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: builder_villager-26.2'));
  assert.ok(meta.workflowYaml.includes('name: villagergender-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: golemfamily-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: builder_villager-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('needs: [build-villager-mod, build-golem-mod, build-builder-mod]'));
  assert.ok(meta.workflowYaml.includes('if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then'));
  assert.ok(meta.workflowYaml.includes('gradle wrapper --gradle-version 9.5.0'));
  assert.ok(meta.workflowYaml.includes('commit-wrappers:'));
  assert.ok(meta.workflowYaml.includes('for dir in "villagergender-26.2" "golemfamily-26.2" "builder_villager-26.2"; do'));
  assert.ok(meta.workflowYaml.includes('publish-release:'));
  assert.ok(meta.workflowYaml.includes('Latest Build (All 3 Fabric Mods)'));
  assert.ok(meta.workflowYaml.includes('softprops/action-gh-release@v2'));

  // Hygiene files included
  assert.ok(meta.gitignore.includes('!**/gradle/wrapper/gradle-wrapper.jar'));
  assert.ok(meta.gitattributes.includes('gradlew text eol=lf'));

  // README documents zero cross-mod dependencies, Releases, and all 3 separate builds
  assert.ok(meta.readme.includes('villagergender-26.2/'));
  assert.ok(meta.readme.includes('golemfamily-26.2/'));
  assert.ok(meta.readme.includes('builder_villager-26.2/'));
  assert.ok(meta.readme.includes('zero cross-mod dependencies'));
  assert.ok(meta.readme.includes('/villagergender breedstatus'));
  assert.ok(meta.readme.includes('/golemfamily info'));
  assert.ok(meta.readme.includes('builder_villager'));
  assert.ok(meta.readme.includes('Akshat980jain/Minecraft-Female-bot'));
});

test('buildBundleMeta handles mixed MC versions cleanly in bundle filename', () => {
  const meta = buildBundleMeta(
    { ...DEFAULT_MOD_CONFIG, minecraftVersion: '1.21.5', targetMcVersion: '1.21.5', javaTarget: '21' },
    { ...DEFAULT_GOLEM_MOD_CONFIG, minecraftVersion: '26.2', targetMcVersion: '26.2', javaTarget: '25' },
    undefined,
    { ...DEFAULT_BUILDER_MOD_OPTIONS, mcVersion: '26.2', javaVersion: 25 },
  );
  assert.equal(meta.filename, 'all-three-mods-bundle-1.21.5-26.2.zip');
  assert.ok(meta.workflowYaml.includes("java-version: '21'"));
  assert.ok(meta.workflowYaml.includes("java-version: '25'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '8.12'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '9.5.0'"));
});
