import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BUILDER_BLUEPRINTS,
  DEFAULT_GOLEM_MOD_CONFIG,
  GOLEM_FEATURE_CATALOG,
} from './golemConfigDefaults';
import { generateGolemModFiles } from './golemModGenerator';
import {
  computeGolemStats,
  GOLEM_ORES,
  GOLEM_SIZES,
  recolorGolemImageData,
} from './golemVariants';
import {
  ALL_GOLEM_SPAWN_EGGS,
  buildGolemSpawnEggRgba,
  getGolemEggRecipe,
  GOLEM_FEMALE_EGGS,
  GOLEM_MALE_EGGS,
  GOLEM_SPAWN_EGGS,
} from './golemSpawnEggs';
import {
  areCloseRelatives,
  canGolemsBreed,
  canStartBuildOrder,
  createSeedGolems,
  getCappedChecklistEntry,
  getRotatedFootprint,
  validateBuildLocation,
} from './golemSimulator';

test('golem mod generator produces completely standalone project with zero villagergender references', () => {
  const files = generateGolemModFiles(DEFAULT_GOLEM_MOD_CONFIG);
  assert.ok(files.length >= 25, `expected >= 25 generated files, got ${files.length}`);

  for (const file of files) {
    assert.equal(
      /villagergender/i.test(file.content),
      false,
      `Found unexpected villagergender reference inside ${file.path}`,
    );
  }

  const manifest = files.find((f) => f.path === 'src/main/resources/fabric.mod.json');
  assert.ok(manifest, 'fabric.mod.json must exist');
  const parsed = JSON.parse(manifest.content);
  assert.equal(parsed.id, 'golemfamily');
  assert.equal(parsed.depends.fabricloader, '>=0.19.5');
  assert.equal(parsed.depends.minecraft, '~26.2');
});

test('MC 26.2 build.gradle omits mappings line while MC 1.21.5 emits officialMojangMappings()', () => {
  const files26 = generateGolemModFiles(DEFAULT_GOLEM_MOD_CONFIG);
  const gradle26 = files26.find((f) => f.path === 'build.gradle')!.content;
  assert.match(gradle26, /net\.fabricmc\.fabric-loom/);
  assert.doesNotMatch(gradle26, /^\s*mappings\s+/m);

  const files1215 = generateGolemModFiles({
    ...DEFAULT_GOLEM_MOD_CONFIG,
    targetMcVersion: '1.21.5',
    minecraftVersion: '1.21.5',
    fabricLoaderVersion: '0.16.14',
    loomVersion: '1.10.5',
    javaTarget: '21',
  });
  const gradle1215 = files1215.find((f) => f.path === 'build.gradle')!.content;
  assert.match(gradle1215, /id 'fabric-loom'/);
  assert.match(gradle1215, /mappings loom\.officialMojangMappings\(\)/);
});

test('generated files include all core golem, village, and builder subsystems', () => {
  const paths = new Set(generateGolemModFiles(DEFAULT_GOLEM_MOD_CONFIG).map((f) => f.name));
  for (const required of [
    'IronGolemMixin.java',
    'IronGolemRendererMixin.java',
    'IronGolemRenderStateMixin.java',
    'IronGolemProtectionGoal.java',
    'IronGolemFollowFamilyGoal.java',
    'IronGolemMourningGoal.java',
    'VillageResourceLedger.java',
    'BlueprintRegistry.java',
    'BuildReservationTable.java',
    'FarmPostPlacementValidator.java',
    'GolemVillagePlacer.java',
    'BuilderWorkbenchBlock.java',
    'BuilderBuildOrder.java',
    'BuilderBuildEngine.java',
    'BuilderOrderScreenHandler.java',
    'BuilderOrderScreen.java',
    'GolemJournalScreen.java',
    'DESIGN_SPEC.md',
    'BUILD_AND_INSTALL.md',
    'MC26_VERIFICATION.md',
    'build.yml',
  ]) {
    assert.ok(paths.has(required), `Missing generated file ${required}`);
  }
  assert.ok(GOLEM_FEATURE_CATALOG.length >= 25);
});

test('rotation validator swaps footprint axes for EAST/WEST and blocks out-of-range/overlap', () => {
  assert.deepEqual(getRotatedFootprint(7, 5, 'NORTH'), { rotatedWidth: 7, rotatedLength: 5 });
  assert.deepEqual(getRotatedFootprint(7, 5, 'EAST'), { rotatedWidth: 5, rotatedLength: 7 });

  const house = BUILDER_BLUEPRINTS.find((b) => b.id === 'small_house')!;
  const existing = [
    {
      id: 'r1',
      blueprintId: 'small_house',
      blueprintName: 'Existing Cottage',
      owner: 'Alex',
      minX: 10,
      minZ: 10,
      maxX: 16,
      maxZ: 14,
      direction: 'NORTH' as const,
    },
  ];

  const tooFar = validateBuildLocation({
    blueprint: house,
    targetX: 50,
    targetZ: 0,
    builderX: 0,
    builderZ: 0,
    direction: 'NORTH',
    maxRange: 32,
    reservations: existing,
  });
  assert.equal(tooFar.valid, false);
  assert.match(tooFar.reason, /Out of range/);

  const overlapping = validateBuildLocation({
    blueprint: house,
    targetX: 12,
    targetZ: 12,
    builderX: 0,
    builderZ: 0,
    direction: 'EAST',
    maxRange: 32,
    reservations: existing,
  });
  assert.equal(overlapping.valid, false);
  assert.match(overlapping.reason, /Overlaps/);

  const clear = validateBuildLocation({
    blueprint: house,
    targetX: 2,
    targetZ: 2,
    builderX: 0,
    builderZ: 0,
    direction: 'WEST',
    maxRange: 32,
    reservations: existing,
  });
  assert.equal(clear.valid, true);
  assert.equal(clear.rotatedWidth, 5);
  assert.equal(clear.rotatedLength, 7);
});

test('material checklist caps display at 100% and Start respects Creative & ownership lock', () => {
  assert.deepEqual(getCappedChecklistEntry(999, 64), {
    shown: 64,
    required: 64,
    pct: 100,
    met: true,
  });
  assert.equal(
    canStartBuildOrder({
      locationValid: true,
      isCreative: true,
      checklistAllMet: false,
      lockedByOtherPlayer: false,
    }),
    true,
  );
  assert.equal(
    canStartBuildOrder({
      locationValid: true,
      isCreative: true,
      checklistAllMet: true,
      lockedByOtherPlayer: true,
    }),
    false,
  );
});

test('breeding checks enforce poppy offering, inbreeding prevention, and iron economy', () => {
  const [bramwell, marigold, pebble] = createSeedGolems();
  const grownPebble = { ...pebble, stage: 'ADULT' as const, hasPoppy: true };

  assert.equal(areCloseRelatives(marigold, grownPebble), true);

  const inbred = canGolemsBreed({
    a: { ...marigold, hasPoppy: true },
    b: grownPebble,
    avoidInbreeding: true,
    ironCost: 18,
    ironInLedger: 50,
    useIronEconomy: true,
  });
  assert.equal(inbred.allowed, false);
  assert.match(inbred.reason, /inbreeding/);

  const lowIron = canGolemsBreed({
    a: { ...bramwell, hasPoppy: true },
    b: { ...marigold, hasPoppy: true },
    avoidInbreeding: true,
    ironCost: 18,
    ironInLedger: 5,
    useIronEconomy: true,
  });
  assert.equal(lowIron.allowed, false);
  assert.match(lowIron.reason, /18 iron/);

  const ok = canGolemsBreed({
    a: { ...bramwell, hasPoppy: true },
    b: { ...marigold, hasPoppy: true },
    avoidInbreeding: true,
    ironCost: 18,
    ironInLedger: 36,
    useIronEconomy: true,
  });
  assert.equal(ok.allowed, true);
});

test('golem breeding fixes auto-assign gender, persist NBT, solve zero-iron deadlock, retry poppy pairing, wire parents, and use MC 26.2 Identifier/snapTo', () => {
  const files = generateGolemModFiles(DEFAULT_GOLEM_MOD_CONFIG);
  const golemMixin = files.find((f) => f.name === 'IronGolemMixin.java')!.content;
  const cmd = files.find((f) => f.name === 'GolemFamilyCommand.java')!.content;
  const ledger = files.find((f) => f.name === 'VillageResourceLedger.java')!.content;

  assert.ok(golemMixin.includes('gf$ensureInitialized'));
  assert.ok(golemMixin.includes('addAdditionalSaveData'));
  assert.ok(golemMixin.includes('readAdditionalSaveData'));
  assert.ok(golemMixin.includes('ValueOutput'));
  assert.ok(golemMixin.includes('ValueInput'));
  assert.ok(golemMixin.includes('gf$consumePlayerIron'));
  assert.ok(golemMixin.includes('POPPY_OFFERING_TICKS'));
  assert.ok(golemMixin.includes('isShiftKeyDown()'));
  assert.ok(golemMixin.includes('setParents(mother.getUUID(), fatherId)'));
  assert.ok(golemMixin.includes('.snapTo('));
  assert.ok(golemMixin.includes('gf$birthBaby(level, motherEntity, fatherEntity.getUUID())'));

  assert.ok(cmd.includes('Commands.literal("info")'));
  assert.ok(cmd.includes('Commands.literal("set")'));
  assert.ok(cmd.includes('Commands.literal("add")'));
  assert.ok(ledger.includes('ensureLoaded'));
  assert.ok(ledger.includes('saveIfBound'));

  const mainMod = files.find((f) => f.name === 'GolemFamilyMod.java')!.content;
  assert.ok(
    mainMod.includes('PREGNANCY_DURATION_TICKS = 2400;'),
    'Default golem pregnancy duration must be 2400 ticks (2 minutes)',
  );

  assert.ok(!golemMixin.includes('@Inject(method = "getName"'));
  const nameMixin = files.find((f) => f.name === 'GolemEntityNameMixin.java')!.content;
  assert.ok(nameMixin.includes('@Mixin(Entity.class)'));
  assert.ok(nameMixin.includes('getName()Lnet/minecraft/network/chat/Component;'));
  assert.ok(nameMixin.includes('instanceof IronGolem self'));
  const commonMixins = JSON.parse(files.find((f) => f.name === 'golemfamily.mixins.json')!.content);
  assert.ok(commonMixins.mixins.includes('GolemEntityNameMixin'));

  const rendererMixin = files.find((f) => f.name === 'IronGolemRendererMixin.java')!.content;
  assert.ok(rendererMixin.includes('stageScale = 0.55f;'));
  assert.ok(rendererMixin.includes('state.scale = stageScale * size.renderScale;'));
  assert.ok(rendererMixin.includes('require = 0'));
  assert.ok(rendererMixin.includes('state instanceof IronGolemRenderStateAccess'));

  // Baby golems must sync Attributes.MAX_HEALTH (45/45, never 45/100 cracked) and roll 50/50 male/female
  assert.ok(golemMixin.includes('Attributes.MAX_HEALTH'));
  assert.ok(golemMixin.includes('gf$applyMaxHealth'));
  assert.ok(golemMixin.includes('level.getRandom().nextDouble() < GolemFamilyMod.FEMALE_CHANCE'));
  assert.ok(cmd.includes('GolemFamilyMod.FEMALE_CHANCE'));
  assert.ok(cmd.includes('baby_female'));

  // Zero stale ResourceLocation, entity.moveTo, or pre-26.2 package/method references in MC 26.2 Java output
  for (const f of files) {
    if (f.language === 'java') {
      assert.equal(f.content.includes('ResourceLocation'), false, `Unexpected ResourceLocation in MC 26.2 file ${f.path}`);
      const withoutNavMoveTo = f.content.replaceAll('getNavigation().moveTo(', '');
      assert.equal(withoutNavMoveTo.includes('.moveTo('), false, `Unexpected .moveTo( in MC 26.2 file ${f.path}`);
      assert.equal(f.content.includes('net.minecraft.world.entity.animal.IronGolem'), false, `Unexpected old IronGolem import in ${f.path}`);
      assert.equal(f.content.includes('Lnet/minecraft/world/entity/animal/IronGolem;'), false, `Unexpected old IronGolem Mixin descriptor in ${f.path}`);
      assert.equal(f.content.includes('EntityType.IRON_GOLEM'), false, `Unexpected EntityType.IRON_GOLEM in ${f.path}`);
      assert.equal(f.content.includes('FarmBlock'), false, `Unexpected FarmBlock in ${f.path}`);
      assert.equal(f.content.includes('displayClientMessage'), false, `Unexpected displayClientMessage in ${f.path}`);
      assert.equal(f.content.includes('near.getCenter()'), false, `Unexpected BlockPos.getCenter() in ${f.path}`);
      assert.equal(f.content.includes('.isSolid()'), false, `Unexpected deprecated .isSolid() in ${f.path}`);
    }
  }
  const baton = files.find((f) => f.name === 'GolemCommandBatonItem.java')!.content;
  assert.ok(baton.includes('Vec3.atCenterOf(near)'));
  const safety = files.find((f) => f.name === 'GolemBlockSafety.java')!.content;
  assert.ok(safety.includes('state.blocksMotion()'));

  // Legacy MC 1.21.5 must still emit pre-26.2 imports/methods
  const legacyFiles = generateGolemModFiles({
    ...DEFAULT_GOLEM_MOD_CONFIG,
    targetMcVersion: '1.21.5',
    minecraftVersion: '1.21.5',
    fabricLoaderVersion: '0.16.14',
    loomVersion: '1.10.5',
    javaTarget: '21',
  });
  const legacyCmd = legacyFiles.find((f) => f.name === 'GolemFamilyCommand.java')!.content;
  assert.ok(legacyCmd.includes('import net.minecraft.world.entity.animal.IronGolem;'));
  assert.ok(legacyCmd.includes('EntityType.IRON_GOLEM.create'));
  const legacyFarm = legacyFiles.find((f) => f.name === 'FarmPostPlacementValidator.java')!.content;
  assert.ok(legacyFarm.includes('import net.minecraft.world.level.block.FarmBlock;'));
  const legacyMixin = legacyFiles.find((f) => f.name === 'IronGolemMixin.java')!.content;
  assert.ok(legacyMixin.includes('displayClientMessage'));
});

test('all 14 ores & mixed alloys and 4 size tiers exist, scale stats cleanly, preserve vine/flower saturation, and have 39 variant PNGs on disk', () => {
  assert.equal(GOLEM_ORES.length, 14);
  assert.equal(GOLEM_SIZES.length, 4);

  const expectedOres = [
    'iron', 'coal', 'copper', 'gold', 'redstone',
    'lapis', 'quartz', 'amethyst', 'emerald', 'diamond', 'netherite',
    'bronze', 'rose_gold', 'starforge',
  ];
  assert.deepEqual(GOLEM_ORES.map((o) => o.id), expectedOres);
  assert.deepEqual(GOLEM_SIZES.map((s) => s.id), ['small', 'regular', 'big', 'large']);
  assert.deepEqual(GOLEM_SIZES.map((s) => s.oreBlocks), [2, 4, 6, 9]);

  // Stats progression check: Large Netherite > Regular Iron > Small Coal HP
  const smallCoal = computeGolemStats('coal', 'small', 'ADULT', 'MALE');
  const regIron = computeGolemStats('iron', 'regular', 'ADULT', 'MALE');
  const largeNeth = computeGolemStats('netherite', 'large', 'ADULT', 'MALE');
  assert.ok(smallCoal.maxHealth < regIron.maxHealth);
  assert.ok(regIron.maxHealth < largeNeth.maxHealth);
  assert.equal(regIron.maxHealth, 100);
  assert.equal(largeNeth.fireImmune, true);
  assert.equal(regIron.fireImmune, false);
  assert.ok(smallCoal.moveSpeed > largeNeth.moveSpeed);

  // Recoloring modifies neutral iron pixels while preserving saturated poppy red & vine green pixels
  const pixels = new Uint8ClampedArray([
    190, 186, 180, 255, // neutral iron body
    210, 35, 35, 255,   // saturated red poppy
    55, 145, 50, 255,   // saturated green vine
  ]);
  recolorGolemImageData(pixels, 'diamond');
  // Neutral body shifted cyan/diamond (blue > red)
  assert.ok(pixels[2] > pixels[0], `expected diamond pixel blue(${pixels[2]}) > red(${pixels[0]})`);
  // Saturated poppy and vine untouched
  assert.deepEqual([pixels[4], pixels[5], pixels[6]], [210, 35, 35]);
  assert.deepEqual([pixels[8], pixels[9], pixels[10]], [55, 145, 50]);

  // Generated files include Size × Ore enums, summoner, and GolemFamilyMod registration
  const files = generateGolemModFiles(DEFAULT_GOLEM_MOD_CONFIG);
  const names = new Set(files.map((f) => f.name));
  assert.ok(names.has('GolemSize.java'));
  assert.ok(names.has('GolemOre.java'));
  assert.ok(names.has('GolemVariantSummoner.java'));
  assert.ok(names.has('GolemBuildPlacer.java'));
  const mainMod = files.find((f) => f.name === 'GolemFamilyMod.java')!.content;
  assert.ok(mainMod.includes('GolemVariantSummoner.register();'));
  const summoner = files.find((f) => f.name === 'GolemVariantSummoner.java')!.content;
  assert.ok(summoner.includes('matchLarge'));
  assert.ok(summoner.includes('matchBig'));
  assert.ok(summoner.includes('matchRegular'));
  assert.ok(summoner.includes('matchSmall'));
  assert.ok(summoner.includes('matchBaby'));
  assert.ok(summoner.includes('GolemLifeStage.BABY'));
  assert.ok(summoner.includes('hasClearance'));
  assert.ok(summoner.includes('GolemOre.IRON && match.size() == GolemSize.REGULAR'));

  const command = files.find((f) => f.name === 'GolemFamilyCommand.java')!.content;
  assert.ok(command.includes('Commands.literal("build")'));
  assert.ok(command.includes('GolemBuildPlacer.buildStatue'));
  assert.ok(command.includes('GolemBuildPlacer.buildSummonRig'));
  assert.ok(command.includes('GolemBuildPlacer.buildFoundryPad'));

  const registry = files.find((f) => f.name === 'BlueprintRegistry.java')!.content;
  assert.ok(registry.includes('"golem_statue_regular"'));
  assert.ok(registry.includes('"golem_statue_large"'));
  assert.ok(registry.includes('"golem_foundry_pad"'));

  // Regression guards for MC 26.2 Blocks API changes (WeatheringCopperCollection & removed RED_CARPET field)
  const generatedGolemOre = files.find((f) => f.name === 'GolemOre.java')!.content;
  assert.equal(generatedGolemOre.includes('Blocks.COPPER_BLOCK'), false, 'Generated GolemOre.java must resolve minecraft:copper_block via BuiltInRegistries.BLOCK');
  assert.ok(generatedGolemOre.includes('BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", "copper_block"))'));
  const diskGolemOre = fs.readFileSync(
    path.join(process.cwd(), 'golemfamily-26.2/src/main/java/com/example/golemfamily/data/GolemOre.java'),
    'utf8',
  );
  assert.equal(diskGolemOre.includes('Blocks.COPPER_BLOCK'), false, 'On-disk GolemOre.java must not use Blocks.COPPER_BLOCK');
  const diskBuilderRegistry = fs.readFileSync(
    path.join(process.cwd(), 'builder_villager-26.2/src/main/java/net/buildermod/villager/blueprint/BlueprintRegistry.java'),
    'utf8',
  );
  assert.equal(diskBuilderRegistry.includes('Blocks.RED_CARPET'), false, 'On-disk builder BlueprintRegistry.java must not use removed Blocks.RED_CARPET');

  // All 39 non-iron ore & mixed-alloy variant PNGs exist on disk in golemfamily-26.2/
  const variantDir = path.join(
    process.cwd(),
    'golemfamily-26.2/src/client/resources/assets/golemfamily/textures/entity/iron_golem/variants',
  );
  for (const ore of GOLEM_ORES) {
    if (ore.id === 'iron') continue;
    for (const v of ['male', 'female', 'baby']) {
      const p = path.join(variantDir, `${ore.id}_${v}.png`);
      assert.ok(fs.existsSync(p), `Missing variant PNG: ${p}`);
      assert.ok(fs.statSync(p).size > 200, `Variant PNG unexpectedly empty: ${p}`);
    }
  }
});

test('all 210 ore & alloy golem spawn eggs (70 core + 70 Male + 70 Female), Survival recipes, and 14 ore powers exist everywhere', () => {
  assert.equal(GOLEM_SPAWN_EGGS.length, 70);
  assert.equal(GOLEM_MALE_EGGS.length, 70);
  assert.equal(GOLEM_FEMALE_EGGS.length, 70);
  assert.equal(ALL_GOLEM_SPAWN_EGGS.length, 210);
  const uniqueIds = new Set(ALL_GOLEM_SPAWN_EGGS.map((e) => e.itemId));
  assert.equal(uniqueIds.size, 210, 'Spawn egg item IDs must be unique');

  // Verify 16×16 RGBA generation differs cleanly across random / male / female
  const coreRgba = buildGolemSpawnEggRgba('diamond', 'regular', 'random');
  const maleRgba = buildGolemSpawnEggRgba('diamond', 'regular', 'male');
  const femaleRgba = buildGolemSpawnEggRgba('diamond', 'regular', 'female');
  assert.equal(coreRgba.length, 16 * 16 * 4);
  assert.notDeepEqual(Array.from(maleRgba), Array.from(femaleRgba), 'Male and Female eggs must have distinct pixel art');
  assert.notDeepEqual(Array.from(coreRgba), Array.from(femaleRgba), 'Core and Female eggs must have distinct pixel art');

  // MC 26.2 generated project
  const files = generateGolemModFiles(DEFAULT_GOLEM_MOD_CONFIG);
  const fileMap = new Map(files.map((f) => [f.path, f.content]));
  assert.ok(fileMap.has('src/main/java/com/example/golemfamily/GolemSpawnEggItem.java'));
  assert.ok(fileMap.has('src/main/java/com/example/golemfamily/GolemSpawnEggs.java'));
  assert.ok(fileMap.has('src/main/java/com/example/golemfamily/GolemOrePowers.java'));

  const mainMod = fileMap.get('src/main/java/com/example/golemfamily/GolemFamilyMod.java')!;
  assert.ok(mainMod.includes('GolemSpawnEggs.register();'));

  const mixin = fileMap.get('src/main/java/com/example/golemfamily/mixin/IronGolemMixin.java')!;
  assert.ok(mixin.includes('GolemOrePowers.tickAndCombat'));

  const powers = fileMap.get('src/main/java/com/example/golemfamily/GolemOrePowers.java')!;
  assert.ok(powers.includes('net.minecraft.world.entity.npc.villager.Villager'));
  assert.ok(powers.includes('MobEffects.REGENERATION'));
  assert.ok(powers.includes('MobEffects.RESISTANCE'));
  assert.ok(powers.includes('MobEffects.SLOWNESS'));
  assert.ok(powers.includes('ParticleTypes.SOUL_FIRE_FLAME'));

  const eggItem = fileMap.get('src/main/java/com/example/golemfamily/GolemSpawnEggItem.java')!;
  assert.ok(eggItem.includes('EntitySpawnReason.SPAWN_ITEM_USE'));
  assert.equal(eggItem.includes('EntitySpawnReason.SPAWN_EGG'), false, 'Must use SPAWN_ITEM_USE, not removed SPAWN_EGG');
  assert.ok(eggItem.includes('forcedGender'));

  const eggsReg = fileMap.get('src/main/java/com/example/golemfamily/GolemSpawnEggs.java')!;
  assert.ok(eggsReg.includes('CreativeModeTabEvents.modifyOutputEvent'));
  assert.ok(eggsReg.includes('FabricCreativeModeTab.builder()'));
  assert.ok(eggsReg.includes('GENDERED_TAB'));
  assert.ok(eggsReg.includes('genderedEggItemId'));

  const langJson = JSON.parse(fileMap.get('src/main/resources/assets/golemfamily/lang/en_us.json')!);
  assert.ok(langJson['itemGroup.golemfamily.main']);
  assert.ok(langJson['itemGroup.golemfamily.gendered']);

  for (const egg of ALL_GOLEM_SPAWN_EGGS) {
    assert.ok(fileMap.has(`src/main/resources/assets/golemfamily/items/${egg.itemId}.json`), `Missing items/${egg.itemId}.json`);
    assert.ok(fileMap.has(`src/main/resources/assets/golemfamily/models/item/${egg.itemId}.json`), `Missing models/item/${egg.itemId}.json`);
    assert.ok(fileMap.has(`src/main/resources/data/golemfamily/recipe/${egg.itemId}.json`), `Missing recipe/${egg.itemId}.json`);
    assert.equal(langJson[`item.golemfamily.${egg.itemId}`], egg.label);
    const parsedRecipe = JSON.parse(fileMap.get(`src/main/resources/data/golemfamily/recipe/${egg.itemId}.json`)!);
    assert.equal(parsedRecipe.result.id, `golemfamily:${egg.itemId}`);
    assert.equal(parsedRecipe.type, getGolemEggRecipe(egg).type);
  }

  // Legacy MC 1.21.5 must emit FabricItemGroup / ItemGroupEvents and pre-26.2 Villager import
  const legacyFiles = generateGolemModFiles({
    ...DEFAULT_GOLEM_MOD_CONFIG,
    targetMcVersion: '1.21.5',
    minecraftVersion: '1.21.5',
    fabricLoaderVersion: '0.16.14',
    loomVersion: '1.10.5',
    javaTarget: '21',
  });
  const legacyEggsReg = legacyFiles.find((f) => f.name === 'GolemSpawnEggs.java')!.content;
  assert.ok(legacyEggsReg.includes('ItemGroupEvents.modifyEntriesEvent'));
  assert.ok(legacyEggsReg.includes('FabricItemGroup.builder()'));
  assert.equal(legacyEggsReg.includes('CreativeModeTabEvents'), false);
  const legacyPowers = legacyFiles.find((f) => f.name === 'GolemOrePowers.java')!.content;
  assert.ok(legacyPowers.includes('import net.minecraft.world.entity.npc.Villager;'));

  // On-disk assets & recipes in golemfamily-26.2/
  const diskRes = path.join(process.cwd(), 'golemfamily-26.2/src/main/resources');
  const diskLang = JSON.parse(fs.readFileSync(path.join(diskRes, 'assets/golemfamily/lang/en_us.json'), 'utf8'));
  assert.ok(diskLang['itemGroup.golemfamily.main']);
  assert.ok(diskLang['itemGroup.golemfamily.gendered']);
  assert.ok(fs.existsSync(path.join(process.cwd(), 'golemfamily-26.2/src/main/java/com/example/golemfamily/GolemOrePowers.java')));
  for (const egg of ALL_GOLEM_SPAWN_EGGS) {
    assert.ok(fs.existsSync(path.join(diskRes, 'assets/golemfamily/textures/item', `${egg.itemId}.png`)), `Missing disk PNG for ${egg.itemId}`);
    assert.ok(fs.existsSync(path.join(diskRes, 'assets/golemfamily/items', `${egg.itemId}.json`)), `Missing disk item def for ${egg.itemId}`);
    assert.ok(fs.existsSync(path.join(diskRes, 'assets/golemfamily/models/item', `${egg.itemId}.json`)), `Missing disk model for ${egg.itemId}`);
    assert.ok(fs.existsSync(path.join(diskRes, 'data/golemfamily/recipe', `${egg.itemId}.json`)), `Missing disk recipe for ${egg.itemId}`);
    assert.equal(diskLang[`item.golemfamily.${egg.itemId}`], egg.label);
  }

  // Verify worker roles, alloys, Command Baton, and atomic double-chest safety in both generated and on-disk MC 26.2 files
  const workerJavaFiles = [
    'GolemJobRole.java',
    'GolemAlloyRegistry.java',
    'GolemCommandBatonItem.java',
    'GolemBlockSafety.java',
    'GolemWorkerTaskManager.java',
    'GolemWorkerEngine.java',
    'GolemFamilyGuideBook.java',
  ];
  const generatedNames = new Set(files.map((f) => f.name));
  for (const name of workerJavaFiles) {
    assert.ok(generatedNames.has(name), `Missing generated worker/alloy Java file: ${name}`);
  }
  assert.ok(mixin.includes('ContainerHelper.saveAllItems'), 'IronGolemMixin must persist chest cargo with ContainerHelper.saveAllItems');
  assert.ok(mixin.includes('GolemWorkerEngine.tickWorker'), 'IronGolemMixin must tick GolemWorkerEngine');

  const diskJavaRoot = path.join(process.cwd(), 'golemfamily-26.2/src/main/java/com/example/golemfamily');
  for (const rel of [
    'data/GolemJobRole.java',
    'GolemAlloyRegistry.java',
    'GolemCommandBatonItem.java',
    'worker/GolemBlockSafety.java',
    'worker/GolemWorkerTaskManager.java',
    'worker/GolemWorkerEngine.java',
    'GolemFamilyGuideBook.java',
  ]) {
    assert.ok(fs.existsSync(path.join(diskJavaRoot, rel)), `Missing on-disk Java file: ${rel}`);
  }

  const diskRecipeCount = fs.readdirSync(path.join(diskRes, 'data/golemfamily/recipe')).filter((f) => f.endsWith('.json')).length;
  assert.equal(diskRecipeCount, 220, 'Expected 220 on-disk golemfamily recipes (210 eggs + 9 alloy recipes + Command Baton)');
});
