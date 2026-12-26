import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MOD_CONFIG,
  generateModFiles,
  sanitizeModId,
  sanitizePackage,
} from './modGenerator';

test('sanitizeModId enforces valid lowercase Fabric mod IDs', () => {
  assert.equal(sanitizeModId('My Villager Mod!'), 'myvillagermod');
  assert.equal(sanitizeModId('123mod'), 'mod_123mod');
  assert.equal(sanitizeModId(''), 'villagergender');
});

test('sanitizePackage produces safe Java package names', () => {
  assert.equal(sanitizePackage('Org.My Mod.Test'), 'org.mymod.test');
  assert.equal(sanitizePackage('invalid'), 'com.example.villagergender');
});

test('generateModFiles emits MC 26.2 ValueInput/ValueOutput and RenderState mixins', () => {
  const files = generateModFiles({
    ...DEFAULT_MOD_CONFIG,
    modId: 'testgender',
    javaTarget: '25',
    renderStrategy: 'humanoid',
  });

  const villagerMixin = files.find((f) => f.name === 'VillagerMixin.java')!;
  assert.ok(villagerMixin.content.includes('ValueOutput'));
  assert.ok(villagerMixin.content.includes('ValueInput'));
  assert.ok(villagerMixin.content.includes('EntityDataAccessor<Integer>'));
  assert.ok(villagerMixin.content.includes('finalizeSpawn'));

  const rendererMixin = files.find((f) => f.name === 'VillagerRendererMixin.java')!;
  assert.ok(rendererMixin.content.includes('extractRenderState'));
  assert.ok(rendererMixin.content.includes('getTextureLocation'));

  const humanoidModel = files.find((f) => f.name === 'FemaleVillagerModel.java');
  assert.ok(humanoidModel, 'humanoid strategy must include FemaleVillagerModel.java');

  const manifest = JSON.parse(files.find((f) => f.name === 'fabric.mod.json')!.content);
  assert.equal(manifest.id, 'testgender');
  assert.equal(manifest.depends.java, '>=25');
});

test('generateModFiles defaults to classic villager body, adds Fabric Maven repo, omits mappings, and includes verification checklist', () => {
  assert.equal(DEFAULT_MOD_CONFIG.renderStrategy, 'vanilla_converted');
  assert.equal(DEFAULT_MOD_CONFIG.hideFemaleProfessionOverlays, true);

  const files = generateModFiles(DEFAULT_MOD_CONFIG);
  const buildGradle = files.find((f) => f.name === 'build.gradle')!.content;
  assert.ok(buildGradle.includes('https://maven.fabricmc.net/'), 'build.gradle must declare Fabric Maven repo');
  assert.ok(!/^\s*mappings\s+/m.test(buildGradle), 'MC 26.2 build.gradle must not include a mappings dependency line');

  assert.equal(files.find((f) => f.name === 'FemaleVillagerModel.java'), undefined);

  const layerMixin = files.find((f) => f.name === 'VillagerProfessionLayerMixin.java');
  assert.ok(layerMixin, 'hideFemaleProfessionOverlays must generate VillagerProfessionLayerMixin.java');
  assert.ok(layerMixin!.content.includes('SubmitNodeCollector'));

  const clientMixins = JSON.parse(files.find((f) => f.name === 'villagergender.client.mixins.json')!.content);
  assert.ok(clientMixins.client.includes('VillagerProfessionLayerMixin'));

  const verifyDoc = files.find((f) => f.name === 'MC26_VERIFICATION.md');
  assert.ok(verifyDoc, 'MC26_VERIFICATION.md must be included');
  assert.ok(verifyDoc!.content.includes('VillagerProfessionLayer#submit'));
  assert.ok(verifyDoc!.content.includes('ValueOutput'));
});

test('generateModFiles omits VillagerProfessionLayerMixin when hideFemaleProfessionOverlays is false', () => {
  const files = generateModFiles({
    ...DEFAULT_MOD_CONFIG,
    renderStrategy: 'vanilla_converted',
    hideFemaleProfessionOverlays: false,
    nametagMode: 'hidden',
    enableCustomNames: false,
  });
  assert.equal(files.find((f) => f.name === 'FemaleVillagerModel.java'), undefined);
  assert.equal(files.find((f) => f.name === 'VillagerProfessionLayerMixin.java'), undefined);
  const clientMixins = JSON.parse(files.find((f) => f.name === 'villagergender.client.mixins.json')!.content);
  assert.ok(!clientMixins.client.includes('VillagerProfessionLayerMixin'));
  const villagerMixin = files.find((f) => f.name === 'VillagerMixin.java')!;
  assert.ok(!villagerMixin.content.includes('@Inject(method = "getName"'));
  assert.ok(!villagerMixin.content.includes('@Inject(method = "getVoicePitch"'));
  assert.equal(files.find((f) => f.name === 'VillagerEntityNameMixin.java'), undefined);
});

test('generateModFiles includes VillagerGenderCommand, GitHub Actions workflow, and BUILD_AND_INSTALL.md by default', () => {
  assert.equal(DEFAULT_MOD_CONFIG.includeTestCommand, true);
  assert.equal(DEFAULT_MOD_CONFIG.includeBiomeVariants, true);

  const files = generateModFiles({ ...DEFAULT_MOD_CONFIG, modId: 'myvillagers' });

  const cmd = files.find((f) => f.name === 'VillagerGenderCommand.java');
  assert.ok(cmd, 'VillagerGenderCommand.java must be included when includeTestCommand is true');
  assert.ok(cmd!.content.includes('Commands.literal("myvillagers")'));
  assert.ok(cmd!.content.includes('reportNearbyCounts'));

  const mainMod = files.find((f) => f.name === 'VillagerGenderMod.java')!;
  assert.ok(mainMod.content.includes('VillagerGenderCommand.register();'));

  const workflow = files.find((f) => f.path === '.github/workflows/build.yml');
  assert.ok(workflow, 'GitHub Actions build workflow must be bundled');
  assert.ok(workflow!.content.includes('actions/setup-java@v4'));
  assert.ok(workflow!.content.includes('actions/upload-artifact@v4'));

  const guide = files.find((f) => f.name === 'BUILD_AND_INSTALL.md');
  assert.ok(guide, 'BUILD_AND_INSTALL.md must be included');
  assert.ok(guide!.content.includes('/myvillagers info'));
  assert.ok(guide!.content.includes('desert.png'));

  const withoutCmd = generateModFiles({ ...DEFAULT_MOD_CONFIG, includeTestCommand: false });
  assert.equal(withoutCmd.find((f) => f.name === 'VillagerGenderCommand.java'), undefined);
  assert.ok(
    !withoutCmd.find((f) => f.name === 'VillagerGenderMod.java')!.content.includes('VillagerGenderCommand.register'),
  );
});

test('generateModFiles wires automatic biome switching, custom names, voice pitch, and breeding check by default', () => {
  const files = generateModFiles(DEFAULT_MOD_CONFIG);

  const client = files.find((f) => f.name === 'VillagerGenderClient.java')!.content;
  assert.ok(client.includes('FEMALE_BIOME_TEXTURES'));
  assert.ok(client.includes('getFemaleTexture'));
  assert.ok(client.includes('biome/desert.png'));
  assert.ok(client.includes('biome/snow.png'));

  const rendererMixin = files.find((f) => f.name === 'VillagerRendererMixin.java')!.content;
  assert.ok(rendererMixin.includes('getVillagerData().type()'));
  assert.ok(rendererMixin.includes('VillagerGenderClient.getFemaleTexture'));

  const namesHelper = files.find((f) => f.name === 'VillagerGenderNames.java');
  assert.ok(namesHelper && namesHelper.content.includes('FEMALE_NAMES') && namesHelper.content.includes('MALE_NAMES'));

  const villagerMixin = files.find((f) => f.name === 'VillagerMixin.java')!.content;
  assert.ok(villagerMixin.includes('FIRST_NAME_DATA'));
  assert.ok(!villagerMixin.includes('@Inject(method = "getName"'));
  assert.ok(!villagerMixin.includes('@Inject(method = "getVoicePitch"'));

  const nameMixin = files.find((f) => f.name === 'VillagerEntityNameMixin.java')!.content;
  assert.ok(nameMixin.includes('@Mixin(Entity.class)'));
  assert.ok(nameMixin.includes('getName()Lnet/minecraft/network/chat/Component;'));
  assert.ok(nameMixin.includes('instanceof Villager villager'));

  const voiceMixin = files.find((f) => f.name === 'LivingEntityVoiceMixin.java')!.content;
  assert.ok(voiceMixin.includes('@Mixin(LivingEntity.class)'));
  assert.ok(voiceMixin.includes('getVoicePitch()F'));
  assert.ok(voiceMixin.includes('FEMALE_VOICE_PITCH_SCALE'));

  const layerMixin = files.find((f) => f.name === 'VillagerProfessionLayerMixin.java')!.content;
  assert.ok(layerMixin.includes('LivingEntityRenderState state'));
  assert.ok(!layerMixin.includes('VillagerRenderState state'));
  assert.ok(layerMixin.includes('state instanceof VillagerGenderStateAccess access'));

  const soundsJson = files.find((f) => f.name === 'sounds.json')!.content;
  assert.deepEqual(JSON.parse(soundsJson), {});

  const breedingHelper = files.find((f) => f.name === 'VillagerGenderBreeding.java');
  const breedingMixin = files.find((f) => f.name === 'VillagerBreedingMixin.java');
  const cmd = files.find((f) => f.name === 'VillagerGenderCommand.java')!;
  assert.ok(breedingHelper?.content.includes('canPairBreed'));
  assert.ok(breedingMixin?.content.includes('getBreedOffspring(Lnet/minecraft/server/level/ServerLevel;Lnet/minecraft/world/entity/AgeableMob;)Lnet/minecraft/world/entity/npc/villager/Villager;'));
  assert.ok(breedingMixin?.content.includes('ThreadLocal<Boolean>'));
  assert.ok(breedingMixin?.content.includes('sendOverlayMessage'));
  assert.ok(breedingMixin?.content.includes('baby.setAge(-24000)'));
  assert.ok(breedingMixin?.content.includes('eraseMemory(MemoryModuleType.BREED_TARGET)'));
  assert.ok(breedingMixin?.content.includes('catch (Throwable ex)'));
  assert.ok(cmd.content.includes('Commands.literal("breed")'));
  assert.ok(cmd.content.includes('forceBreedPair'));
  const cfgFile = files.find((f) => f.name === 'VillagerGenderConfig.java');
  if (cfgFile) assert.ok(cfgFile.content.includes('if (loaded != null)'));

  const commonMixins = JSON.parse(files.find((f) => f.name === 'villagergender.mixins.json')!.content);
  assert.ok(commonMixins.mixins.includes('VillagerEntityNameMixin'));
  assert.ok(commonMixins.mixins.includes('LivingEntityVoiceMixin'));
  assert.ok(commonMixins.mixins.includes('VillagerBreedingMixin'));

  const stripped = generateModFiles({
    ...DEFAULT_MOD_CONFIG,
    enableBiomeTextureSwitching: false,
    enableCustomNames: false,
    enableSurnames: false,
    enableFemaleVoicePitch: false,
    enableBabyVoice: false,
    enableVoicePitchJitter: false,
    enableGenderedBreeding: false,
  });
  assert.ok(!stripped.find((f) => f.name === 'VillagerGenderClient.java')!.content.includes('FEMALE_BIOME_TEXTURES'));
  assert.equal(stripped.find((f) => f.name === 'VillagerGenderNames.java'), undefined);
  assert.equal(stripped.find((f) => f.name === 'VillagerBreedingMixin.java'), undefined);
  assert.equal(stripped.find((f) => f.name === 'LivingEntityVoiceMixin.java'), undefined);
});

test('villager breeding fixes prevent /summon MALE-lock, check siblings, spawn real twins, and use MC 26.2 Identifier/snapTo', () => {
  const files = generateModFiles(DEFAULT_MOD_CONFIG);
  const access = files.find((f) => f.name === 'VillagerGenderAccess.java')!.content;
  const mixin = files.find((f) => f.name === 'VillagerMixin.java')!.content;
  const breeding = files.find((f) => f.name === 'VillagerGenderBreeding.java')!.content;
  const breedMixin = files.find((f) => f.name === 'VillagerBreedingMixin.java')!.content;
  const familyData = files.find((f) => f.name === 'VillagerFamilyData.java')!.content;
  const cmd = files.find((f) => f.name === 'VillagerGenderCommand.java')!.content;

  assert.ok(access.includes('ensureGenderInitialized'));
  assert.ok(mixin.includes('ensureGenderInitialized'));
  assert.ok(breeding.includes('resolveGender'));
  assert.ok(breeding.includes('getBreedBlockReason'));
  assert.ok(breeding.includes('classifyOutcome'));
  assert.ok(breeding.includes('assignBabyAppearance'));
  assert.ok(breeding.includes('linkFamilyTree'));
  assert.ok(breeding.includes('VillagerGenderConfig.get().requireOppositeGenderToBreed'));
  assert.ok(familyData.includes('shareParentA'));
  assert.ok(familyData.includes('selfUuid.equals(otherUuid)'));
  assert.ok(breedMixin.includes('ANGRY_VILLAGER'));
  assert.ok(breedMixin.includes('VillagerGenderBreeding.resolveGender'));
  assert.ok(breedMixin.includes('VillagerGenderBreeding.assignBabyAppearance'));
  assert.ok(breedMixin.includes('VillagerGenderBreeding.linkFamilyTree'));
  assert.ok(breedMixin.includes('LOGGER.debug('));
  assert.ok(breedMixin.includes('outcome=twin-spawned'));
  assert.ok(breedMixin.includes('twin.finalizeSpawn('));
  assert.ok(breedMixin.includes('level.addFreshEntity(twin);'));
  assert.ok(breedMixin.includes('EntityTypes.VILLAGER.create(level, EntitySpawnReason.BREEDING)'));
  assert.ok(breedMixin.includes('.snapTo('));
  assert.ok(cmd.includes('VillagerGenderBreeding.resolveGender'));
  assert.ok(cmd.includes('baby.finalizeSpawn('));
  assert.ok(cmd.includes('Commands.hasPermission(Commands.LEVEL_GAMEMASTERS)'));
  assert.ok(cmd.includes('final String summary = String.format('));
  assert.ok(cmd.includes('breedstatus'));

  // Zero stale pre-26.2 package/method references on MC 26.2
  for (const f of files) {
    if (f.language === 'java') {
      assert.equal(f.content.includes('net.minecraft.util.Identifier'), false, `Unexpected net.minecraft.util.Identifier in ${f.path}`);
      assert.equal(f.content.includes('net.minecraft.world.entity.npc.Villager'), false, `Unexpected old Villager import in ${f.path}`);
      assert.equal(f.content.includes('net.minecraft.world.entity.npc.AbstractVillager'), false, `Unexpected old AbstractVillager import in ${f.path}`);
      assert.equal(f.content.includes('net.minecraft.world.entity.npc.WanderingTrader'), false, `Unexpected old WanderingTrader import in ${f.path}`);
      assert.equal(f.content.includes('net.minecraft.world.entity.monster.ZombieVillager'), false, `Unexpected old ZombieVillager import in ${f.path}`);
      assert.equal(f.content.includes('net.minecraft.world.entity.animal.IronGolem'), false, `Unexpected old IronGolem import in ${f.path}`);
      assert.equal(f.content.includes('EntityType.VILLAGER'), false, `Unexpected EntityType.VILLAGER in ${f.path}`);
      assert.equal(f.content.includes('displayClientMessage'), false, `Unexpected displayClientMessage in ${f.path}`);
      assert.equal(f.content.includes('source.hasPermission(2)'), false, `Unexpected source.hasPermission(2) in ${f.path}`);
      assert.equal(f.content.includes('Lnet/minecraft/world/entity/npc/Villager;'), false, `Unexpected old Villager Mixin descriptor in ${f.path}`);
    }
  }

  // Legacy MC 1.21.5 must still emit pre-26.2 imports/methods
  const legacyFiles = generateModFiles({ ...DEFAULT_MOD_CONFIG, targetMcVersion: '1.21.5', minecraftVersion: '1.21.5', javaTarget: '21' });
  const legacyCmd = legacyFiles.find((f) => f.name === 'VillagerGenderCommand.java')!.content;
  assert.ok(legacyCmd.includes('import net.minecraft.world.entity.npc.Villager;'));
  assert.ok(legacyCmd.includes('source -> source.hasPermission(2)'));
  assert.ok(legacyCmd.includes('EntityType.VILLAGER.create'));
  const legacyBreed = legacyFiles.find((f) => f.name === 'VillagerBreedingMixin.java')!.content;
  assert.ok(legacyBreed.includes('displayClientMessage'));
});

test('generateModFiles wires crisp boy and girl baby textures for all baby villagers and guards humanoid model swap', () => {
  const classicFiles = generateModFiles({ ...DEFAULT_MOD_CONFIG, renderStrategy: 'vanilla_converted', enableBabySkins: true });
  const classicClient = classicFiles.find((f) => f.name === 'VillagerGenderClient.java')!.content;
  assert.ok(classicClient.includes('FEMALE_BABY_TEXTURE'));
  assert.ok(classicClient.includes('MALE_BABY_TEXTURE'));
  assert.ok(classicClient.includes('textures/entity/villager/female/baby.png'));
  assert.ok(classicClient.includes('textures/entity/villager/male/baby.png'));
  assert.ok(classicClient.includes('hasTextureResource('));

  const classicRenderer = classicFiles.find((f) => f.name === 'VillagerRendererMixin.java')!.content;
  const babyCheckIdx = classicRenderer.indexOf('if (state.isBaby)');
  const femaleCheckIdx = classicRenderer.indexOf('if (stateAccess.villagergender$isFemale())');
  assert.ok(babyCheckIdx > 0 && femaleCheckIdx > babyCheckIdx, 'state.isBaby must run before adult female biome/base swap so both boy and girl babies swap textures');
  assert.ok(classicRenderer.includes('VillagerGenderClient.FEMALE_BABY_TEXTURE'));
  assert.ok(classicRenderer.includes('VillagerGenderClient.MALE_BABY_TEXTURE'));

  const layerMixin = classicFiles.find((f) => f.name === 'VillagerProfessionLayerMixin.java')!.content;
  assert.ok(layerMixin.includes('if (state.isBaby)'), 'VillagerProfessionLayerMixin must skip adult profession overlays on baby villagers');

  const humanoidFiles = generateModFiles({ ...DEFAULT_MOD_CONFIG, renderStrategy: 'humanoid', enableBabySkins: true });
  const humanoidRenderer = humanoidFiles.find((f) => f.name === 'VillagerRendererMixin.java')!.content;
  assert.ok(humanoidRenderer.includes('isFemale && !entity.isBaby()'), 'humanoid strategy must keep vanilla baby mesh for Tiny Takeover UVs');
  assert.ok(humanoidRenderer.includes('VillagerGenderClient.MALE_BABY_TEXTURE'));
  assert.ok(humanoidRenderer.includes('VillagerGenderClient.FEMALE_BABY_TEXTURE'));

  const disabledFiles = generateModFiles({ ...DEFAULT_MOD_CONFIG, enableBabySkins: false });
  assert.ok(!disabledFiles.find((f) => f.name === 'VillagerGenderClient.java')!.content.includes('MALE_BABY_TEXTURE'));
  assert.ok(!disabledFiles.find((f) => f.name === 'VillagerRendererMixin.java')!.content.includes('if (state.isBaby)'));
});
