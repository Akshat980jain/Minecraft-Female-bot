import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  computePhaseReadiness,
  decodeBlueprintShareCode,
  DEFAULT_GRAND_ARCHITECT_CONFIG,
  encodeBlueprintShareCode,
  formatStacks,
  MONUMENT_BLUEPRINTS,
  rotateLocalCoord,
  validateCustomBlueprintJson,
} from '../types/grandArchitect';
import {
  buildMonumentVoxels,
  buildOverlayVoxels,
  buildShoppingList,
  formatShoppingListText,
  getAllMonumentVoxelIds,
} from './grandArchitectBlueprints';
import { generateGrandArchitectFiles } from './grandArchitectGenerator';
import { generateCharterModFiles } from './charterModGenerator';
import { generateWatchModFiles } from './watchModGenerator';
import { generateWorldModFiles } from './worldModGenerator';
import {
  DEFAULT_CHARTER_MOD_CONFIG,
  DEFAULT_WATCH_MOD_CONFIG,
  DEFAULT_WORLD_MOD_CONFIG,
} from '../types/expansionMods';

test('Grand Architect ships 11 built-in monument blueprints across 4 categories', () => {
  assert.equal(MONUMENT_BLUEPRINTS.length, 11);
  const categories = new Set(MONUMENT_BLUEPRINTS.map((m) => m.category));
  assert.ok(categories.has('castles'));
  assert.ok(categories.has('cathedrals'));
  assert.ok(categories.has('bridges'));
  assert.ok(categories.has('plazas'));
});

test('validateCustomBlueprintJson accepts valid blueprints and rejects malformed payloads', () => {
  const valid = JSON.stringify({
    name: 'Harbor Signal Tower',
    width: 5,
    length: 5,
    height: 8,
    palette: { s: 'minecraft:stone_bricks' },
    blocks: [{ x: 0, y: 0, z: 0, key: 's', phase: 0 }],
  });
  const okRes = validateCustomBlueprintJson(valid);
  assert.equal(okRes.valid, true);
  assert.equal(okRes.blockCount, 1);

  const badRes = validateCustomBlueprintJson('{ not json');
  assert.equal(badRes.valid, false);
  assert.ok(Boolean(badRes.error));
});

test('computePhaseReadiness and rotateLocalCoord compute deterministic values', () => {
  const readiness = computePhaseReadiness(
    { stone_bricks: 100, oak_planks: 50 },
    { stone_bricks: 100, oak_planks: 25 },
  );
  assert.equal(readiness.ready, false);
  assert.equal(readiness.percent, 83);
  assert.equal(readiness.missing.length, 1);

  assert.deepEqual(rotateLocalCoord(1, 2, 10, 12, 'E'), { rx: 9, rz: 1 });
  assert.deepEqual(rotateLocalCoord(1, 2, 10, 12, 'S'), { rx: 8, rz: 9 });
});

test('All 11 voxel blueprints respect height bounds and generate shopping lists & overlays', () => {
  const ids = getAllMonumentVoxelIds();
  assert.equal(ids.length, 11);
  for (const id of ids) {
    const bp = buildMonumentVoxels(id);
    assert.ok(bp, `Missing blueprint ${id}`);
    assert.ok(bp.voxels.length > 0, `Empty voxels for ${id}`);
    for (const v of bp.voxels) {
      assert.ok(v.y >= 0 && v.y < bp.height, `${id} voxel y=${v.y} out of bounds for h=${bp.height}`);
    }
    const list = buildShoppingList(bp);
    assert.equal(list.phases.length, 4);
    assert.ok(list.totalBlocks > 0);
    assert.ok(formatShoppingListText(list).includes(bp.name));
    const overlays = buildOverlayVoxels(bp, { showPad: true, showScaffolding: true, showFlags: true });
    assert.ok(overlays.length > 0);
  }
});

test('formatStacks and GA1 share codes round-trip cleanly', () => {
  assert.equal(formatStacks(12), '12');
  assert.equal(formatStacks(64), '1 stack');
  assert.equal(formatStacks(130), '2 stacks + 2');

  const sample = JSON.stringify({
    name: 'Share Tower',
    width: 4,
    length: 4,
    height: 6,
    palette: { s: 'minecraft:stone_bricks' },
    blocks: [{ x: 1, y: 0, z: 1, key: 's', phase: 0 }],
  });
  const encoded = encodeBlueprintShareCode(sample, 64);
  assert.equal(encoded.ok, true);
  if (encoded.ok) {
    assert.ok(encoded.code.startsWith('GA1:'));
    const decoded = decodeBlueprintShareCode(encoded.code, 64);
    assert.equal(decoded.ok, true);
    if (decoded.ok) {
      assert.equal(decoded.validation.name, 'Share Tower');
    }
  }
  const bad = decodeBlueprintShareCode('INVALID:123', 64);
  assert.equal(bad.ok, false);
});

test('Grand Architect generates MC 26.2 compliant standalone files and matches disk mirror', () => {
  const files = generateGrandArchitectFiles(DEFAULT_GRAND_ARCHITECT_CONFIG);
  const byPath = new Map(files.map((f) => [f.path, f.content]));

  const buildGradle = byPath.get('build.gradle') ?? '';
  assert.ok(!/^\s*mappings\s+/m.test(buildGradle));
  assert.ok(buildGradle.includes('net.fabricmc.fabric-loom'));

  const modBlocks = byPath.get('src/main/java/com/example/grandarchitect/ModBlocks.java') ?? '';
  assert.ok(modBlocks.includes('.useBlockDescriptionPrefix()'));
  assert.ok(modBlocks.includes('CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS)'));
  assert.ok(modBlocks.includes('CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES)'));

  const mainMod = byPath.get('src/main/java/com/example/grandarchitect/GrandArchitectMod.java') ?? '';
  assert.ok(mainMod.includes('ServerPlayConnectionEvents.JOIN.register'));

  const lang = JSON.parse(byPath.get('src/main/resources/assets/grandarchitect/lang/en_us.json') ?? '{}');
  assert.equal(lang['item.grandarchitect.drafting_table'], 'Drafting Table');
  assert.equal(lang['item.grandarchitect.supply_depot'], 'Supply Depot');

  const mixin = byPath.get('src/main/java/com/example/grandarchitect/mixin/ArchitectVillagerOverlayMixin.java') ?? '';
  assert.ok(mixin.includes('Lnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V'));
  assert.ok(mixin.includes('VillagerDataHolderRenderState'));

  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/ArchitectCommandScreen.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/MasonStatusScreen.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/ArchitectCodexScreen.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/SitePrepEngine.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/SitePropsManager.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/ShoppingListFormatter.java'));
  assert.equal(
    files.filter((f) => f.path === 'src/main/resources/data/grandarchitect/recipe/architect_codex.json').length,
    1,
    'architect_codex.json recipe must not be emitted twice',
  );

  const codex = byPath.get('src/main/java/com/example/grandarchitect/ArchitectCodexScreen.java') ?? '';
  assert.ok(codex.includes('PAGE_COUNT = 10'));
  assert.ok(fs.existsSync('grandarchitect-26.2/src/main/java/com/example/grandarchitect/GrandArchitectMod.java'));
  for (const rel of [
    'icon.png',
    'textures/block/drafting_table_top.png',
    'textures/block/drafting_table_side.png',
    'textures/block/supply_depot_top.png',
    'textures/block/supply_depot_side.png',
    'textures/item/architect_codex.png',
    'textures/item/blueprint_scroll.png',
    'textures/entity/grand_architect.png',
    'textures/entity/architect_mason.png',
  ]) {
    assert.ok(fs.existsSync(`grandarchitect-26.2/src/main/resources/assets/grandarchitect/${rel}`), `Missing texture: ${rel}`);
  }
  const diskModBlocks = fs.readFileSync('grandarchitect-26.2/src/main/java/com/example/grandarchitect/ModBlocks.java', 'utf8');
  assert.ok(diskModBlocks.includes('CreativeModeTabEvents.modifyOutputEvent'));
});

test('Charter, Watch, and World mods include interactive worker GUI panels', () => {
  const charter = generateCharterModFiles(DEFAULT_CHARTER_MOD_CONFIG).map((f) => f.path);
  assert.ok(charter.some((p) => p.endsWith('CharterDashboardScreen.java')));

  const watch = generateWatchModFiles(DEFAULT_WATCH_MOD_CONFIG).map((f) => f.path);
  assert.ok(watch.some((p) => p.endsWith('WatchCaptainScreen.java')));
  assert.ok(watch.some((p) => p.endsWith('InnkeeperScreen.java')));

  const world = generateWorldModFiles(DEFAULT_WORLD_MOD_CONFIG).map((f) => f.path);
  assert.ok(world.some((p) => p.endsWith('BarnkeeperScreen.java')));
});
