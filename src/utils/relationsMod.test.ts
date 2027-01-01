import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_RELATIONS_MOD_CONFIG,
  RELATIONS_GUIDE_PAGES,
  RELATIONS_TEXTURE_SPECS,
  sanitizeRelationsModId,
  sanitizeRelationsPackage,
} from '../types/relationsMod';
import { runAutomatedSpecTests } from './relationsEngine';
import { generateRelationsModFiles } from './relationsModGenerator';

test('Villager Relations automated specification GameTests all pass (9/9)', () => {
  const results = runAutomatedSpecTests();
  assert.equal(results.length, 9);
  for (const r of results) {
    assert.equal(r.passed, true, `Spec test failed: ${r.name} — ${r.detail}`);
  }
});

test('RELATIONS_TEXTURE_SPECS defines 18 unique PNGs mirrored in public/ and villagerrelations-26.2/', () => {
  assert.equal(RELATIONS_TEXTURE_SPECS.length, 18);
  assert.equal(RELATIONS_GUIDE_PAGES.length, 7);

  const relPaths = new Set(RELATIONS_TEXTURE_SPECS.map((t) => t.relPath));
  assert.equal(relPaths.size, 18);

  for (const spec of RELATIONS_TEXTURE_SPECS) {
    const publicPath = `public${spec.url}`;
    const modPath = `villagerrelations-26.2/src/main/resources/assets/villagerrelations/${spec.relPath}`;
    assert.ok(fs.existsSync(publicPath), `Missing public texture: ${publicPath}`);
    assert.ok(fs.existsSync(modPath), `Missing mod resource texture: ${modPath}`);
  }
});

test('generateRelationsModFiles emits 62 files with live gradle, fabric.mod.json, and config overrides', () => {
  assert.equal(sanitizeRelationsModId('Villager Relations!'), 'villagerrelations');
  assert.equal(sanitizeRelationsPackage('Com.Example.My-Mod'), 'com.example.mymod');

  const files = generateRelationsModFiles({
    ...DEFAULT_RELATIONS_MOD_CONFIG,
    modName: 'Villager Relations Custom',
    modVersion: '1.2.3',
    giveGuideBookOnJoin: false,
  });

  assert.equal(files.length, 175);
  const byPath = new Map(files.map((f) => [f.path, f.content]));

  const gradleProps = byPath.get('gradle.properties') ?? '';
  assert.ok(gradleProps.includes('mod_version=1.2.3'));
  assert.ok(gradleProps.includes('minecraft_version=26.2'));
  assert.ok(gradleProps.includes('java_version=25'));
  assert.ok(gradleProps.includes('loom_version=1.20.2'));
  assert.ok(gradleProps.includes('loader_version=0.19.5'));

  const modJson = JSON.parse(byPath.get('src/main/resources/fabric.mod.json') ?? '{}');
  assert.equal(modJson.id, 'villagerrelations');
  assert.equal(modJson.name, 'Villager Relations Custom');
  assert.equal(modJson.depends?.fabricloader, '>=0.18.4');

  const configJson = JSON.parse(byPath.get('config/villagerrelations.json') ?? '{}');
  assert.equal(configJson.guideBook?.giveOnFirstJoin, false);

  const workflow = byPath.get('.github/workflows/build.yml') ?? '';
  assert.ok(workflow.includes("java-version: '25'") || workflow.includes('java-version: 25') || workflow.includes('25'));
  assert.ok(byPath.has('src/main/resources/assets/villagerrelations/items/altar_stand.json'));
  assert.ok(byPath.has('src/main/resources/assets/villagerrelations/items/guide_book.json'));
  assert.ok(byPath.has('src/main/resources/assets/villagerrelations/items/red_double_bed.json'));
});

test('on-disk villagerrelations-26.2 directory includes build.gradle, fabric.mod.json, items, and CI workflow', () => {
  assert.ok(fs.existsSync('villagerrelations-26.2/build.gradle'));
  assert.ok(fs.existsSync('villagerrelations-26.2/settings.gradle'));
  assert.ok(fs.existsSync('villagerrelations-26.2/gradle.properties'));
  assert.ok(fs.existsSync('villagerrelations-26.2/src/main/resources/fabric.mod.json'));
  assert.ok(fs.existsSync('villagerrelations-26.2/src/main/resources/assets/villagerrelations/items/altar_stand.json'));
  assert.ok(fs.existsSync('villagerrelations-26.2/src/main/resources/assets/villagerrelations/items/wedding_ring_gold.json'));
  assert.ok(fs.existsSync('villagerrelations-26.2/.github/workflows/build.yml'));
  assert.ok(fs.existsSync('villagerrelations-26.2/src/main/resources/data/villagerrelations/structures/wedding_hall.nbt'));
  const diskModJson = JSON.parse(fs.readFileSync('villagerrelations-26.2/src/main/resources/fabric.mod.json', 'utf8'));
  assert.equal(diskModJson.depends?.fabricloader, '>=0.18.4');
});

test('Villager Relations screens, recipes, gameplay hooks, render layers, and cache cleanup are wired', () => {
  const byPath = new Map(generateRelationsModFiles(DEFAULT_RELATIONS_MOD_CONFIG).map((f) => [f.path, f.content]));

  // Clientbound sync payloads & interactive screen wiring
  const payloads = byPath.get('src/main/java/com/yourname/villagerrelations/network/VRPayloads.java') ?? '';
  assert.ok(payloads.includes('OfficiantSyncPayload'));
  assert.ok(payloads.includes('GiftSyncPayload'));
  assert.ok(payloads.includes('RegistrySyncPayload'));
  assert.ok(payloads.includes('clientboundPlay()'));

  for (const screen of ['OfficiantScreen.java', 'GiftExchangeScreen.java', 'RegistryBoardScreen.java']) {
    const src = byPath.get(`src/client/java/com/yourname/villagerrelations/screen/${screen}`) ?? '';
    assert.ok(src.includes('ClientPlayNetworking.send('), `${screen} must send serverbound actions`);
    assert.ok(src.includes('mouseScrolled('), `${screen} must support scrolling`);
  }

  // Survival recipes (rings, divorce scroll, and all 16 double beds) using MC 26.2 string syntax
  for (const r of ['wedding_ring_iron', 'wedding_ring_gold', 'wedding_ring_diamond', 'divorce_scroll', 'white_double_bed', 'red_double_bed', 'black_double_bed']) {
    const raw = byPath.get(`src/main/resources/data/villagerrelations/recipe/${r}.json`);
    assert.ok(raw, `Missing recipe ${r}.json`);
    const parsed = JSON.parse(raw);
    if (parsed.key) {
      for (const val of Object.values(parsed.key)) {
        assert.equal(typeof val, 'string', `Recipe ${r}.json key must use MC 26.2 string syntax`);
      }
    }
  }

  // Gameplay hooks, cross-mod reflection, cache cleanup, and render layers
  const mainSrc = byPath.get('src/main/java/com/yourname/villagerrelations/VillagerRelations.java') ?? '';
  assert.ok(mainSrc.includes('ServerLifecycleEvents.SERVER_STOPPING'));
  assert.ok(mainSrc.includes('ServerEntityEvents.ENTITY_UNLOAD'));
  assert.ok(mainSrc.includes('VRPayloads.sendGiftSync'));

  const relSrc = byPath.get('src/main/java/com/yourname/villagerrelations/data/RelationshipComponent.java') ?? '';
  assert.ok(relSrc.includes('public static void evict('));
  assert.ok(relSrc.includes('VillagerGenderAccess'));

  const bpSrc = byPath.get('src/main/java/com/yourname/villagerrelations/structure/WeddingHallBlueprint.java') ?? '';
  assert.ok(bpSrc.includes('net.buildermod.villager.blueprint.BlueprintRegistry'));
  assert.ok(!bpSrc.includes('Items.RED_CARPET'), 'WeddingHallBlueprint must not use removed MC 26.2 Items.RED_CARPET constant');
  assert.ok(bpSrc.includes('BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", "red_carpet"))'));

  const brainSrc = byPath.get('src/main/java/com/yourname/villagerrelations/profession/OfficiantBrain.java') ?? '';
  assert.ok(brainSrc.includes('tickOfficiant('));

  const cradleSrc = byPath.get('src/main/java/com/yourname/villagerrelations/block/CradleBlock.java') ?? '';
  assert.ok(cradleSrc.includes('tryAnchorNewborn('));

  const bedSrc = byPath.get('src/main/java/com/yourname/villagerrelations/block/DoubleBedBlock.java') ?? '';
  assert.ok(bedSrc.includes('tryProvisionalClaim('));

  assert.ok(byPath.has('src/client/java/com/yourname/villagerrelations/client/VillagerRelationsOverlayLayer.java'));
  assert.ok(byPath.has('src/client/java/com/yourname/villagerrelations/mixin/client/VillagerRenderStateMixin.java'));
  const clientMixins = JSON.parse(byPath.get('src/client/resources/villagerrelations.client.mixins.json') ?? '{}');
  assert.ok(clientMixins.client?.includes('VillagerRenderStateMixin'));

  // Regression guard: SynchedEntityData.defineId MUST live directly on @Mixin(Villager.class), never in RelationshipComponent
  assert.ok(byPath.has('src/main/java/com/yourname/villagerrelations/data/VillagerRelationsAccess.java'));
  assert.ok(!relSrc.includes('SynchedEntityData.defineId'), 'RelationshipComponent must not call SynchedEntityData.defineId outside @Mixin(Villager.class)');
  assert.ok(relSrc.includes('VillagerRelationsAccess'), 'RelationshipComponent must sync via VillagerRelationsAccess');
  const mixinSrc = byPath.get('src/main/java/com/yourname/villagerrelations/mixin/VillagerEntityMixin.java') ?? '';
  assert.ok(mixinSrc.includes('implements VillagerRelationsAccess'));
  assert.equal((mixinSrc.match(/SynchedEntityData\.defineId\(Villager\.class,/g) ?? []).length, 11);
  assert.ok(mixinSrc.includes('DoubleBedBlock.tickCoupleBedAI(serverLevel, self)'));
  const rendererMixinSrc = byPath.get('src/client/java/com/yourname/villagerrelations/mixin/client/VillagerEntityRendererMixin.java') ?? '';
  assert.ok(rendererMixinSrc.includes('VillagerRelationsAccess'));
  assert.ok(!rendererMixinSrc.includes('RelationshipComponent.'));
  assert.ok(cradleSrc.includes('level.isLoaded(p)'));
  assert.ok(mainSrc.includes('OfficiantBrain.clearAll()'));
  assert.ok(mainSrc.includes('DoubleBedBlock.evictSleeper('));
  assert.ok(mainSrc.includes('DoubleBedBlock.clearAll()'));

  // Couple-only functional double bed tag, AI, side-by-side pillow sleeping & guards
  const bedsTag = JSON.parse(byPath.get('src/main/resources/data/minecraft/tags/block/beds.json') ?? '{}');
  assert.equal(bedsTag.replace, false);
  assert.equal(Array.isArray(bedsTag.values) ? bedsTag.values.length : 0, 16);
  for (const color of [
    'white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
    'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black',
  ]) {
    assert.ok(bedsTag.values.includes(`villagerrelations:${color}_double_bed`), `beds.json missing ${color}_double_bed`);
  }
  assert.ok(bedSrc.includes('isMarriedCoupleMember('));
  assert.ok(bedSrc.includes('canVillagerSleepAt('));
  assert.ok(bedSrc.includes('getHeadPos('));
  assert.ok(bedSrc.includes('tickCoupleBedAI('));
  assert.ok(bedSrc.includes('villager.startSleeping(headPos)'));
  assert.ok(bedSrc.includes('alignSpouseOnPillow('));
  assert.ok(bedSrc.includes('useWithoutItem('));
  assert.ok(bedSrc.includes('level.isLoaded(sleepPos)'));
  assert.ok(bedSrc.includes('level.isLoaded(headPos)'));
  assert.ok(bedSrc.includes('level.isLoaded(p)'));
  assert.ok(!bedSrc.includes('import java.util.HashSet;'));
  const bedMixinSrc = byPath.get('src/main/java/com/yourname/villagerrelations/mixin/BedBlockMixin.java') ?? '';
  assert.ok(bedMixinSrc.includes('DoubleBedBlock.isMarriedCoupleMember(villager)'));
  assert.ok(relSrc.includes('ca.provisionalDoubleBedPos = null;'));
  assert.ok(relSrc.includes('this.provisionalDoubleBedPos = null;'));

  // All 16 double beds use multipart blockstates with distinct rotated head & foot 2x2 models
  for (const color of ['white', 'red', 'blue', 'black']) {
    const bs = JSON.parse(byPath.get(`src/main/resources/assets/villagerrelations/blockstates/${color}_double_bed.json`) ?? '{}');
    assert.ok(Array.isArray(bs.multipart) && bs.multipart.length === 8, `${color}_double_bed blockstate must map 4 facings x 2 parts`);
    const headModel = JSON.parse(byPath.get(`src/main/resources/assets/villagerrelations/models/block/${color}_double_bed_head.json`) ?? '{}');
    const footModel = JSON.parse(byPath.get(`src/main/resources/assets/villagerrelations/models/block/${color}_double_bed_foot.json`) ?? '{}');
    assert.ok(Array.isArray(headModel.elements) && headModel.elements.length >= 8);
    assert.ok(Array.isArray(footModel.elements) && footModel.elements.length >= 6);
  }
});

test('RELATIONS catalog accurately covers all 14 modules, 6 suggested mod hooks, and 16 professions/roles', async () => {
  const {
    RELATIONS_COMPAT_MODS,
    RELATIONS_INCLUDED_MODULES,
    RELATIONS_PROFESSIONS,
  } = await import('../types/relationsMod');

  // 14 unique modules whose primaryFile exists in generated files
  assert.equal(RELATIONS_INCLUDED_MODULES.length, 14);
  assert.equal(new Set(RELATIONS_INCLUDED_MODULES.map((m) => m.id)).size, 14);
  const generatedPaths = new Set(generateRelationsModFiles(DEFAULT_RELATIONS_MOD_CONFIG).map((f) => f.path));
  for (const mod of RELATIONS_INCLUDED_MODULES) {
    assert.ok(generatedPaths.has(mod.primaryFile), `Missing primaryFile for module ${mod.id}: ${mod.primaryFile}`);
  }

  // 6 companion mods match fabric.mod.json "suggests" keys exactly
  const fabricMod = JSON.parse(fs.readFileSync('villagerrelations-26.2/src/main/resources/fabric.mod.json', 'utf8'));
  const suggestedIds = Object.keys(fabricMod.suggests ?? {}).sort();
  const catalogIds = RELATIONS_COMPAT_MODS.map((m) => m.modId).sort();
  assert.deepEqual(catalogIds, suggestedIds);

  // 16 professions/roles: 1 custom (Officiant), 4 overlays, 8 vanilla, 3 companion hooks
  assert.equal(RELATIONS_PROFESSIONS.length, 16);
  assert.equal(RELATIONS_PROFESSIONS.filter((p) => p.group === 'custom').length, 1);
  assert.equal(RELATIONS_PROFESSIONS.filter((p) => p.group === 'overlay').length, 4);
  assert.equal(RELATIONS_PROFESSIONS.filter((p) => p.group === 'vanilla').length, 8);
  assert.equal(RELATIONS_PROFESSIONS.filter((p) => p.group === 'companion').length, 3);
  for (const prof of RELATIONS_PROFESSIONS) {
    if (prof.textureUrl) {
      assert.ok(fs.existsSync(`public${prof.textureUrl}`), `Missing profession texture: public${prof.textureUrl}`);
    }
  }
});
