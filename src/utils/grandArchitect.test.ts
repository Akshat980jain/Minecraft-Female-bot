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

  // Zero duplicate emitted paths
  assert.equal(new Set(files.map((f) => f.path)).size, files.length, 'Duplicate emitted file paths in Grand Architect');

  // Supply Depot container, worker animation mixins, S2C in-place sync, clean UI labels, & scrollable Building Selector
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/SupplyDepotBlock.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/SupplyDepotBlockEntity.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/ArchitectWorkerAccess.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/ArchitectRenderStateAccess.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/mixin/ArchitectVillagerEntityMixin.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/mixin/ArchitectVillagerRenderStateMixin.java'));
  assert.ok(byPath.has('src/main/java/com/example/grandarchitect/mixin/ArchitectVillagerRendererMixin.java'));
  assert.ok(byPath.has('src/main/resources/data/grandarchitect/loot_table/blocks/drafting_table.json'));
  assert.ok(byPath.has('src/main/resources/data/grandarchitect/loot_table/blocks/supply_depot.json'));
  assert.ok(byPath.has('src/main/resources/data/minecraft/tags/point_of_interest_type/acquirable_job_site.json'));

  const payloads = byPath.get('src/main/java/com/example/grandarchitect/ModPayloads.java') ?? '';
  assert.ok(payloads.includes('ArchitectSyncS2C') && payloads.includes('MasonSyncS2C'));

  const commandScreen = byPath.get('src/main/java/com/example/grandarchitect/ArchitectCommandScreen.java') ?? '';
  const masonScreen = byPath.get('src/main/java/com/example/grandarchitect/MasonStatusScreen.java') ?? '';
  assert.ok(commandScreen.includes('titleLabelY = -9999') && commandScreen.includes('inventoryLabelY = -9999'));
  assert.ok(masonScreen.includes('titleLabelY = -9999') && masonScreen.includes('inventoryLabelY = -9999'));
  assert.ok(commandScreen.includes('Select Building') && commandScreen.includes('select_plan'));

  const clientEntry = byPath.get('src/main/java/com/example/grandarchitect/GrandArchitectClient.java') ?? '';
  assert.ok(clientEntry.includes('gui.screen()'), 'Use MC 26.2 gui.screen() instead of Minecraft.screen');
  assert.ok(!clientEntry.includes('.client().screen'), 'Minecraft.screen does not exist in MC 26.2');

  const scheduler = byPath.get('src/main/java/com/example/grandarchitect/ProjectScheduler.java') ?? '';
  assert.ok(scheduler.includes('tickWorkerActivity') && scheduler.includes('select_plan'));
  assert.ok(scheduler.includes('level.getRandom()'), 'Use public level.getRandom() instead of protected level.random');
  assert.ok(!scheduler.includes('level.random.'), 'level.random has protected access in MC 26.2 Level');

  // Textures & .png.mcmeta in the exact VillagerProfessionLayer path (old wrong paths must be gone)
  assert.ok(!fs.existsSync('grandarchitect-26.2/src/main/resources/assets/grandarchitect/textures/entity/grand_architect.png'));
  assert.ok(!fs.existsSync('grandarchitect-26.2/src/main/resources/assets/grandarchitect/textures/entity/architect_mason.png'));

  for (const rel of [
    'icon.png',
    'textures/block/drafting_table_top.png',
    'textures/block/drafting_table_side.png',
    'textures/block/supply_depot_top.png',
    'textures/block/supply_depot_side.png',
    'textures/item/architect_codex.png',
    'textures/item/blueprint_scroll.png',
    'textures/entity/villager/profession/grand_architect.png',
    'textures/entity/villager/profession/grand_architect.png.mcmeta',
    'textures/entity/villager/profession/architect_mason.png',
    'textures/entity/villager/profession/architect_mason.png.mcmeta',
  ]) {
    assert.ok(fs.existsSync(`grandarchitect-26.2/src/main/resources/assets/grandarchitect/${rel}`), `Missing asset: ${rel}`);
  }

  // Full on-disk mirror parity check
  for (const file of files) {
    const diskPath = `grandarchitect-26.2/${file.path}`;
    assert.ok(fs.existsSync(diskPath), `Missing on-disk mirror file: ${diskPath}`);
    assert.equal(fs.readFileSync(diskPath, 'utf8'), file.content, `On-disk mirror out of sync: ${file.path}`);
  }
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
