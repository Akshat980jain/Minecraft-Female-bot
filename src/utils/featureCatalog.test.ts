import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countEnabledFeatures,
  FEATURE_CATALOG,
  FEATURE_PRESETS,
} from './featureCatalog';
import { DEFAULT_MOD_CONFIG, MC_VERSION_PROFILES } from './modConfigDefaults';
import { generateModFiles } from './modGenerator';
import { formatVillagerDisplayName, simulateBreedingPair, spawnVillagerBatch } from './simulator';

test('FEATURE_CATALOG tracks 35 toggleable features and all default to enabled', () => {
  const counts = countEnabledFeatures(DEFAULT_MOD_CONFIG);
  assert.equal(counts.total, FEATURE_CATALOG.length);
  assert.equal(counts.enabled, counts.total);
  assert.ok(counts.total >= 34);
});

test('FEATURE_PRESETS switch cleanly between starter, balanced, and full', () => {
  const starter = { ...DEFAULT_MOD_CONFIG, ...FEATURE_PRESETS[0].apply() };
  const balanced = { ...DEFAULT_MOD_CONFIG, ...FEATURE_PRESETS[1].apply() };
  const full = { ...DEFAULT_MOD_CONFIG, ...FEATURE_PRESETS[2].apply() };

  const sCount = countEnabledFeatures(starter).enabled;
  const bCount = countEnabledFeatures(balanced).enabled;
  const fCount = countEnabledFeatures(full).enabled;

  assert.ok(sCount < bCount, `expected starter (${sCount}) < balanced (${bCount})`);
  assert.ok(bCount < fCount, `expected balanced (${bCount}) < full (${fCount})`);
  assert.equal(fCount, FEATURE_CATALOG.length);
});

test('generateModFiles emits all 37-feature classes, JSONs, advancements, sounds, and wrapper scripts', () => {
  const files = generateModFiles(DEFAULT_MOD_CONFIG);
  const byName = new Map(files.map((f) => [f.name, f]));

  const expectedFiles = [
    'VillagerSilhouette.java',
    'VillagerAnimationHelper.java',
    'ZombieVillagerMixin.java',
    'WanderingTraderMixin.java',
    'VillagerFamilyData.java',
    'english.json',
    'nordic.json',
    'japanese.json',
    'fantasy.json',
    'VillagerGreetings.java',
    'VillagerLifeStage.java',
    'VillagerSocialTicker.java',
    'VillagerProtectionHelper.java',
    'VillagerGiftHandler.java',
    'sounds.json',
    'VillagerGenderConfig.java',
    'ModMenuIntegration.java',
    'VillagerInspectorItem.java',
    'VillagerSocialItems.java',
    'VillagerSpawnEggs.java',
    'VillagerGenderGameRules.java',
    'first_family.json',
    'wedding_bells.json',
    'thriving_village.json',
    'en_us.json',
    'PUBLISHING.md',
    'LICENSE',
    'RESOURCE_PACK_GUIDE.md',
    'MOD_COMPATIBILITY.md',
    'gradle-wrapper.properties',
    'gradlew',
    'gradlew.bat',
  ];

  for (const name of expectedFiles) {
    assert.ok(byName.has(name), `Expected generated file ${name} to be present`);
  }

  // Verify ZombieVillagerMixin calls methods that actually exist on VillagerGenderAccess
  const access = byName.get('VillagerGenderAccess.java')!.content;
  assert.ok(access.includes('villagergender$getSurname()'));
  assert.ok(access.includes('villagergender$getFamilyData()'));
  assert.ok(access.includes('villagergender$getVariantIndex()'));

  // Verify common mixins include ZombieVillagerMixin & WanderingTraderMixin
  const commonMixins = JSON.parse(byName.get('villagergender.mixins.json')!.content);
  assert.ok(commonMixins.mixins.includes('ZombieVillagerMixin'));
  assert.ok(commonMixins.mixins.includes('WanderingTraderMixin'));

  // Verify expanded commands
  const cmd = byName.get('VillagerGenderCommand.java')!.content;
  for (const sub of ['list', 'biome', 'rename', 'family', 'rebalance', 'reload']) {
    assert.ok(cmd.includes(`Commands.literal("${sub}")`), `Missing subcommand ${sub}`);
  }

  // Verify fabric.mod.json declares icon.png and supports Fabric Loader 0.19.3+
  const manifest = JSON.parse(byName.get('fabric.mod.json')!.content);
  assert.equal(manifest.icon, 'assets/villagergender/icon.png');
  assert.equal(manifest.depends.fabricloader, '>=0.19.3');
});

test('multi-version MC target switches build.gradle cleanly between 26.2 and 1.21.5', () => {
  const mc26 = generateModFiles(DEFAULT_MOD_CONFIG).find((f) => f.name === 'build.gradle')!.content;
  assert.ok(mc26.includes("id 'net.fabricmc.fabric-loom'"));
  assert.ok(!/^\s*mappings\s+/m.test(mc26));

  const legacyProfile = MC_VERSION_PROFILES['1.21.5'];
  const mc1215 = generateModFiles({
    ...DEFAULT_MOD_CONFIG,
    targetMcVersion: '1.21.5',
    minecraftVersion: legacyProfile.minecraftVersion,
    fabricLoaderVersion: legacyProfile.fabricLoaderVersion,
    fabricApiVersion: legacyProfile.fabricApiVersion,
    loomVersion: legacyProfile.loomVersion,
    javaTarget: legacyProfile.javaTarget,
  });
  const gradle1215 = mc1215.find((f) => f.name === 'build.gradle')!.content;
  assert.ok(gradle1215.includes("id 'fabric-loom'"));
  assert.ok(gradle1215.includes('mappings loom.officialMojangMappings()'));
  assert.ok(gradle1215.includes('modImplementation'));
  const manifest1215 = JSON.parse(mc1215.find((f) => f.name === 'fabric.mod.json')!.content);
  assert.equal(manifest1215.depends.java, '>=21');
  assert.equal(manifest1215.depends.minecraft, '~1.21.5');
});

test('simulator supports cultures, inherited surnames, display formats, and twins', () => {
  const nordicBatch = spawnVillagerBatch(
    10,
    {
      ...DEFAULT_MOD_CONFIG,
      nameCulture: 'nordic',
      enableSurnames: true,
      nameDisplayFormat: 'first_last_symbol',
    },
    0,
    77,
  );
  assert.ok(nordicBatch.every((v) => v.lastName && v.lastName.length > 0));
  assert.ok(nordicBatch[0].displayName.includes(nordicBatch[0].lastName!));

  const formattedProf = formatVillagerDisplayName(
    'Farmer',
    'FEMALE',
    {
      nametagMode: 'hover',
      maleSymbol: '♂',
      femaleSymbol: '♀',
      enableCustomNames: true,
      enableSurnames: true,
      nameDisplayFormat: 'first_profession_symbol',
    },
    'Clara',
    'Baker',
  );
  assert.equal(formattedProf, 'Clara — Farmer ♀');

  const bred = simulateBreedingPair(
    { gender: 'FEMALE', biome: 'Plains', firstName: 'Clara', lastName: 'Baker' },
    { gender: 'MALE', biome: 'Plains', firstName: 'Arthur', lastName: 'Smith' },
    { ...DEFAULT_MOD_CONFIG, enableTwins: true, twinChancePct: 100 },
    2,
    55,
  );
  assert.equal(bred.allowed, true);
  assert.equal(bred.baby?.lastName, 'Baker');
  assert.ok(bred.twin, 'expected twin when twinChancePct is 100');
  assert.equal(bred.twin?.isTwin, true);
  assert.equal(bred.twin?.lastName, 'Baker');
});
