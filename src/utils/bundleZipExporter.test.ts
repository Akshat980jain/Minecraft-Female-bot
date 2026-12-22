import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MOD_CONFIG } from './modConfigDefaults';
import { DEFAULT_GOLEM_MOD_CONFIG } from './golemConfigDefaults';
import { buildBundleMeta } from './bundleZipExporter';

test('buildBundleMeta keeps villager and golem projects in separate folders with dual-JAR GitHub Release workflow', () => {
  const meta = buildBundleMeta(DEFAULT_MOD_CONFIG, DEFAULT_GOLEM_MOD_CONFIG);

  assert.equal(meta.filename, 'villager-and-golem-bundle-26.2.zip');
  assert.equal(meta.villagerFolder, 'villagergender-26.2');
  assert.equal(meta.golemFolder, 'golemfamily-26.2');
  assert.notEqual(meta.villagerFolder, meta.golemFolder);

  // Dual-job workflow builds each project independently from its own folder
  assert.ok(meta.workflowYaml.includes('build-villager-mod:'));
  assert.ok(meta.workflowYaml.includes('build-golem-mod:'));
  assert.ok(meta.workflowYaml.includes('working-directory: villagergender-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: golemfamily-26.2'));
  assert.ok(meta.workflowYaml.includes('name: villagergender-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: golemfamily-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then'));
  assert.ok(meta.workflowYaml.includes('gradle wrapper --gradle-version 9.0.0'));
  assert.ok(meta.workflowYaml.includes('commit-wrappers:'));
  assert.ok(meta.workflowYaml.includes('publish-release:'));
  assert.ok(meta.workflowYaml.includes('softprops/action-gh-release@v2'));

  // Hygiene files included
  assert.ok(meta.gitignore.includes('!**/gradle/wrapper/gradle-wrapper.jar'));
  assert.ok(meta.gitattributes.includes('gradlew text eol=lf'));

  // README documents zero cross-mod dependencies, Releases, and separate builds
  assert.ok(meta.readme.includes('villagergender-26.2/'));
  assert.ok(meta.readme.includes('golemfamily-26.2/'));
  assert.ok(meta.readme.includes('zero cross-mod dependencies'));
  assert.ok(meta.readme.includes('/villagergender breedstatus'));
  assert.ok(meta.readme.includes('/golemfamily info'));
  assert.ok(meta.readme.includes('Akshat980jain/Minecraft-Female-bot'));
});

test('buildBundleMeta handles mixed MC versions cleanly in bundle filename', () => {
  const meta = buildBundleMeta(
    { ...DEFAULT_MOD_CONFIG, minecraftVersion: '1.21.5', targetMcVersion: '1.21.5', javaTarget: '21' },
    { ...DEFAULT_GOLEM_MOD_CONFIG, minecraftVersion: '26.2', targetMcVersion: '26.2', javaTarget: '25' },
  );
  assert.equal(meta.filename, 'villager-and-golem-bundle-1.21.5-26.2.zip');
  assert.ok(meta.workflowYaml.includes("java-version: '21'"));
  assert.ok(meta.workflowYaml.includes("java-version: '25'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '8.12'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '9.0.0'"));
});
