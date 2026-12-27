import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MOD_CONFIG } from './modConfigDefaults';
import { DEFAULT_GOLEM_MOD_CONFIG } from './golemConfigDefaults';
import { DEFAULT_MOD_OPTIONS as DEFAULT_BUILDER_MOD_OPTIONS } from '../builder/modgen/types';
import { buildBundleMeta } from './bundleZipExporter';

test('buildBundleMeta keeps all 11 standalone mod projects in separate folders with 11-JAR GitHub Release workflow', () => {
  const meta = buildBundleMeta(DEFAULT_MOD_CONFIG, DEFAULT_GOLEM_MOD_CONFIG);

  assert.equal(meta.filename, 'all-11-mods-bundle-26.2.zip');
  assert.equal(meta.villagerFolder, 'villagergender-26.2');
  assert.equal(meta.golemFolder, 'golemfamily-26.2');
  assert.equal(meta.builderFolder, 'builder_villager-26.2');
  assert.equal(meta.architectFolder, 'grandarchitect-26.2');
  assert.equal(meta.workforceFolder, 'villageworkforce-26.2');
  assert.equal(meta.relationsFolder, 'villagerrelations-26.2');
  assert.equal(meta.charterFolder, 'villagecharter-26.2');
  assert.equal(meta.worldFolder, 'villageworld-26.2');
  assert.equal(meta.watchFolder, 'villagewatch-26.2');
  assert.equal(meta.builderKitFolder, 'builderkit-26.2');
  assert.equal(meta.trailKitFolder, 'trailkit-26.2');
  assert.equal(
    new Set([
      meta.villagerFolder,
      meta.golemFolder,
      meta.builderFolder,
      meta.architectFolder,
      meta.workforceFolder,
      meta.relationsFolder,
      meta.charterFolder,
      meta.worldFolder,
      meta.watchFolder,
      meta.builderKitFolder,
      meta.trailKitFolder,
    ]).size,
    11,
  );

  // 11-job workflow builds each project independently from its own folder and bundles into one unified JAR
  assert.ok(meta.workflowYaml.includes('Build VillagerMod Suite (Unified JAR)'));
  assert.ok(meta.workflowYaml.includes('build-villager-mod:'));
  assert.ok(meta.workflowYaml.includes('build-golem-mod:'));
  assert.ok(meta.workflowYaml.includes('build-builder-mod:'));
  assert.ok(meta.workflowYaml.includes('build-architect-mod:'));
  assert.ok(meta.workflowYaml.includes('build-workforce-mod:'));
  assert.ok(meta.workflowYaml.includes('build-relations-mod:'));
  assert.ok(meta.workflowYaml.includes('build-charter-mod:'));
  assert.ok(meta.workflowYaml.includes('build-world-mod:'));
  assert.ok(meta.workflowYaml.includes('build-watch-mod:'));
  assert.ok(meta.workflowYaml.includes('build-builderkit-mod:'));
  assert.ok(meta.workflowYaml.includes('build-trailkit-mod:'));
  assert.ok(meta.workflowYaml.includes('working-directory: grandarchitect-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: villageworkforce-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: villagerrelations-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: builderkit-26.2'));
  assert.ok(meta.workflowYaml.includes('working-directory: trailkit-26.2'));
  assert.ok(meta.workflowYaml.includes('name: grandarchitect-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: villageworkforce-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: villagerrelations-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: builderkit-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes('name: trailkit-fabric-26.2-jar'));
  assert.ok(meta.workflowYaml.includes("gradle-version: '9.9.4'"));
  assert.ok(meta.workflowYaml.includes('build-architect-mod'));
  assert.ok(meta.workflowYaml.includes('build-workforce-mod'));
  assert.ok(meta.workflowYaml.includes('build-relations-mod'));
  assert.ok(meta.workflowYaml.includes('package-suite:'));
  assert.ok(meta.workflowYaml.includes('needs: [package-suite]'));
  assert.ok(meta.workflowYaml.includes('files: release-assets/villagermod-suite-26.2-1.0.0.jar'));
  assert.ok(meta.workflowYaml.includes('Latest Build (VillagerMod Suite 26.2)'));
  assert.ok(meta.workflowYaml.includes('softprops/action-gh-release@v2'));

  // Hygiene files included
  assert.ok(meta.gitignore.includes('!**/gradle/wrapper/gradle-wrapper.jar'));
  assert.ok(meta.gitattributes.includes('gradlew text eol=lf'));

  // README documents zero cross-mod dependencies, Releases, and all 11 separate builds
  assert.ok(meta.readme.includes('grandarchitect-26.2/'));
  assert.ok(meta.readme.includes('villageworkforce-26.2/'));
  assert.ok(meta.readme.includes('villagerrelations-26.2/'));
  assert.ok(meta.readme.includes('builderkit-26.2/'));
  assert.ok(meta.readme.includes('trailkit-26.2/'));
  assert.ok(meta.readme.includes('zero cross-mod dependencies'));
  assert.ok(meta.readme.includes('/builderkit status'));
  assert.ok(meta.readme.includes('/trailkit status'));
  assert.ok(meta.readme.includes('/workforce status'));
});

test('buildBundleMeta handles mixed MC versions cleanly in bundle filename', () => {
  const meta = buildBundleMeta(
    { ...DEFAULT_MOD_CONFIG, minecraftVersion: '1.21.5', targetMcVersion: '1.21.5', javaTarget: '21' },
    { ...DEFAULT_GOLEM_MOD_CONFIG, minecraftVersion: '26.2', targetMcVersion: '26.2', javaTarget: '25' },
    undefined,
    { ...DEFAULT_BUILDER_MOD_OPTIONS, mcVersion: '26.2', javaVersion: 25 },
  );
  assert.equal(meta.filename, 'all-11-mods-bundle-1.21.5-26.2.zip');
  assert.ok(meta.workflowYaml.includes("java-version: '21'"));
  assert.ok(meta.workflowYaml.includes("java-version: '25'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '8.12'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '9.5.0'"));
  assert.ok(meta.workflowYaml.includes("gradle-version: '9.9.4'"));
});

test('on-disk .github/workflows/build-all.yml and README.md include all 11 mods', async () => {
  const fs = await import('node:fs');
  const workflow = fs.readFileSync('.github/workflows/build-all.yml', 'utf8');
  const readme = fs.readFileSync('README.md', 'utf8');
  assert.ok(workflow.includes('name: Build VillagerMod Suite (Unified JAR)'));
  assert.ok(workflow.includes('package-suite:'));
  assert.ok(workflow.includes('build-architect-mod:'));
  assert.ok(workflow.includes('build-workforce-mod:'));
  assert.ok(workflow.includes('build-relations-mod:'));
  assert.ok(workflow.includes('build-watch-mod:'));
  assert.ok(workflow.includes('build-builderkit-mod:'));
  assert.ok(workflow.includes('build-trailkit-mod:'));
  assert.ok(workflow.includes('working-directory: grandarchitect-26.2'));
  assert.ok(workflow.includes('working-directory: villageworkforce-26.2'));
  assert.ok(workflow.includes('working-directory: villagerrelations-26.2'));
  assert.ok(workflow.includes('working-directory: builderkit-26.2'));
  assert.ok(workflow.includes('working-directory: trailkit-26.2'));
  assert.ok(workflow.includes('name: grandarchitect-fabric-26.2-jar'));
  assert.ok(workflow.includes('name: villageworkforce-fabric-26.2-jar'));
  assert.ok(workflow.includes('name: villagerrelations-fabric-26.2-jar'));
  assert.ok(workflow.includes('name: builderkit-fabric-26.2-jar'));
  assert.ok(workflow.includes('name: trailkit-fabric-26.2-jar'));
  assert.ok(workflow.includes("gradle-version: '9.9.4'"));
  assert.ok(workflow.includes('needs: [package-suite]'));
  assert.ok(workflow.includes('files: release-assets/villagermod-suite-26.2-1.0.0.jar'));
  assert.ok(workflow.includes('Latest Build (VillagerMod Suite 26.2)'));
  assert.ok(readme.includes('grandarchitect-26.2/'));
  assert.ok(readme.includes('villageworkforce-26.2/'));
  assert.ok(readme.includes('villagerrelations-26.2/'));
  assert.ok(readme.includes('builderkit-26.2/'));
  assert.ok(readme.includes('trailkit-26.2/'));
  assert.ok(readme.includes('villagermod-suite-26.2-1.0.0.jar'));
  assert.ok(readme.includes('Build VillagerMod Suite (Unified JAR)'));
  assert.ok(!readme.includes('>=0.20.1'));
});
