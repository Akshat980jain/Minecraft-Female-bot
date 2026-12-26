import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getAllModFiles, getBundledBinaryAssets } from './projectBuilder';
import { DEFAULT_MOD_OPTIONS } from './types';
import { WORKSTATION_TEXTURE_SPECS } from './workstationTextures';

test('getAllModFiles produces valid JSON across all generated JSON resources', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  assert.ok(files.length >= 40, `expected >=40 files, got ${files.length}`);

  const jsonFiles = files.filter((f) => f.language === 'json');
  assert.ok(jsonFiles.length >= 20, 'expected at least 20 JSON files');

  for (const jf of jsonFiles) {
    assert.doesNotThrow(() => JSON.parse(jf.content), `invalid JSON in ${jf.path}`);
  }
});

test('generated mod includes required Fabric 26.2 entrypoints, mixins, POIs, and both PNG skins', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  const paths = new Set(files.map((f) => f.path));

  assert.ok(paths.has('build.gradle'));
  assert.ok(paths.has('gradle.properties'));
  assert.ok(paths.has('src/main/resources/fabric.mod.json'));
  const fabricModJson = JSON.parse(
    files.find((f) => f.path === 'src/main/resources/fabric.mod.json')!.content
  ) as { depends: { fabricloader: string } };
  assert.equal(fabricModJson.depends.fabricloader, '>=0.18.4');
  assert.ok(paths.has('src/main/resources/builder_villager.mixins.json'));
  const mixinsConfig = JSON.parse(
    files.find((f) => f.path === 'src/main/resources/builder_villager.mixins.json')!.content
  ) as { mixins: string[]; client: string[] };
  assert.deepEqual(mixinsConfig.mixins, ['VillagerEntityMixin']);
  assert.deepEqual(mixinsConfig.client, ['VillagerEntityRendererMixin', 'VillagerProfessionLayerMixin']);
  assert.ok(paths.has('src/main/java/net/buildermod/villager/state/VillagerAccessor.java'));
  assert.ok(!paths.has('src/main/java/net/buildermod/villager/mixin/VillagerAccessor.java'));
  assert.ok(paths.has('src/main/resources/data/minecraft/tags/point_of_interest_type/acquirable_job_site.json'));
  assert.ok(paths.has('src/main/java/net/buildermod/villager/mixin/VillagerEntityMixin.java'));
  assert.ok(paths.has('src/main/java/net/buildermod/villager/mixin/VillagerEntityRendererMixin.java'));
  assert.ok(paths.has('src/main/java/net/buildermod/villager/mixin/VillagerProfessionLayerMixin.java'));

  // Guide book should remain strictly Builder/Leader only
  const guideFiles = files.filter((f) => f.path.includes('patchouli_books'));
  assert.ok(guideFiles.length >= 10);
  for (const gf of guideFiles) {
    assert.equal(/golem|gender|breeding/i.test(gf.content), false, `unexpected out-of-scope topic in ${gf.path}`);
  }

  const assets = getBundledBinaryAssets(DEFAULT_MOD_OPTIONS);
  assert.ok(assets.length >= 2);
});

test('custom workstation block models define valid multi-element geometry and reference bundled textures', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  const byPath = new Map(files.map((f) => [f.path, f.content]));
  const textureNames = new Set(WORKSTATION_TEXTURE_SPECS.map((s) => s.fileName.replace(/\.png$/, '')));

  for (const slug of ['builders_workbench', 'foremans_desk']) {
    const raw = byPath.get(`src/main/resources/assets/builder_villager/models/block/${slug}.json`);
    assert.ok(raw, `missing block model for ${slug}`);
    const model = JSON.parse(raw) as {
      textures: Record<string, string>;
      elements: Array<{ from: [number, number, number]; to: [number, number, number] }>;
    };
    assert.ok(Array.isArray(model.elements) && model.elements.length >= 3, `${slug} should have >=3 elements`);
    for (const el of model.elements) {
      for (const v of [...el.from, ...el.to]) {
        assert.ok(v >= -16 && v <= 32, `element coord ${v} out of Minecraft bounds in ${slug}`);
      }
    }
    for (const ref of Object.values(model.textures)) {
      const name = ref.split('/').pop()!;
      assert.ok(textureNames.has(name), `model ${slug} references unbundled texture ${ref}`);
    }
  }
});

test('all 3 crafting recipes and Stage A/B worker guide exist in JSON, Patchouli, and Java BuilderGuideScreen', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  const byPath = new Map(files.map((f) => [f.path, f.content]));

  for (const slug of ['builders_workbench', 'foremans_desk', 'builder_guide']) {
    assert.ok(byPath.has(`src/main/resources/data/builder_villager/recipe/${slug}.json`), `missing recipe ${slug}`);
  }

  const guideScreen = byPath.get('src/main/java/net/buildermod/villager/gui/BuilderGuideScreen.java');
  assert.ok(guideScreen, 'missing BuilderGuideScreen.java');
  assert.ok(guideScreen.includes('BUILDERS_WORKBENCH_ITEM'), 'workbench recipe missing in Java book');
  assert.ok(guideScreen.includes('FOREMANS_DESK_ITEM'), 'foremans desk recipe missing in Java book');
  assert.ok(guideScreen.includes('BUILDER_GUIDE_BOOK'), 'builder guide recipe missing in Java book');
  assert.ok(guideScreen.includes('Stage A: Make a Builder Worker'), 'Stage A missing in Java book');
  assert.ok(guideScreen.includes('Stage B: Foreman & Crew Roster'), 'Stage B missing in Java book');

  const workerPatchouli = byPath.get(
    'src/main/resources/data/builder_villager/patchouli_books/builder_guide/en_us/entries/profession/worker_and_crew_guide.json'
  );
  assert.ok(workerPatchouli, 'missing Patchouli worker_and_crew_guide.json');
  assert.ok(workerPatchouli.includes('Stage A'));
  assert.ok(workerPatchouli.includes('Stage B'));
  assert.ok(workerPatchouli.includes('Nitwits'));
});

test('bundles GitHub Actions cloud build workflow, Gradle 9.5.0 wrapper, .gitignore, and Gradle speedups', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  const byPath = new Map(files.map((f) => [f.path, f.content]));

  const workflow = byPath.get('.github/workflows/build.yml');
  assert.ok(workflow, 'missing .github/workflows/build.yml');
  assert.ok(workflow.includes("java-version: '25'"), 'workflow must target Java 25');
  assert.ok(workflow.includes('workflow_dispatch'), 'workflow must support manual trigger');
  assert.ok(workflow.includes('permissions:\n  contents: write'), 'workflow must declare contents: write');
  assert.ok(workflow.includes('gradle/actions/setup-gradle@v4'), 'workflow must use setup-gradle@v4');
  assert.ok(workflow.includes("gradle-version: '9.5.0'"), 'workflow must pin Gradle 9.5.0');
  assert.ok(workflow.includes('if [ ! -f gradle/wrapper/gradle-wrapper.jar ]; then'), 'workflow must check binary gradle-wrapper.jar');
  assert.ok(workflow.includes('chmod +x gradlew'), 'workflow must chmod +x gradlew');
  assert.ok(workflow.includes('./gradlew build --no-daemon'), 'workflow must run ./gradlew build --no-daemon');
  assert.ok(workflow.includes('actions/upload-artifact@v4'), 'workflow must upload artifact');
  assert.ok(workflow.includes('name: builder_villager-fabric-26.2-jar'), 'artifact name must be builder_villager-fabric-26.2-jar');
  assert.ok(workflow.includes('!build/libs/*-sources.jar'), 'workflow must exclude sources jar');
  assert.ok(workflow.includes('commit-wrapper:'), 'workflow must support auto-committing generated wrapper');
  assert.ok(workflow.includes('[skip ci]'), 'wrapper commit must include [skip ci]');
  assert.ok(workflow.includes('publish-release:'), 'workflow must publish GitHub Releases');
  assert.ok(workflow.includes('softprops/action-gh-release@v2'), 'workflow must use action-gh-release@v2');

  const gitattributes = byPath.get('.gitattributes');
  assert.ok(gitattributes, 'missing .gitattributes');
  assert.ok(gitattributes.includes('gradlew text eol=lf'), '.gitattributes must enforce LF on gradlew');

  const wrapperProps = byPath.get('gradle/wrapper/gradle-wrapper.properties');
  assert.ok(wrapperProps, 'missing gradle/wrapper/gradle-wrapper.properties');
  assert.ok(wrapperProps.includes('gradle-9.5.0-bin.zip'), 'wrapper must pin Gradle 9.5.0 for Loom 1.17.1 & Java 25');
  assert.ok(
    wrapperProps.includes('distributionSha256Sum=553c78f50dafcd54d65b9a444649057857469edf836431389695608536d6b746'),
    'wrapper properties must include verified SHA-256'
  );

  const binaryAssets = getBundledBinaryAssets(DEFAULT_MOD_OPTIONS);
  const assetByPath = new Map(binaryAssets.map((a) => [a.path, a]));
  assert.equal(assetByPath.get('gradlew')?.executable, true, 'gradlew must be marked executable');
  assert.ok(assetByPath.has('gradlew.bat'), 'gradlew.bat must be bundled');
  assert.ok(assetByPath.has('gradle/wrapper/gradle-wrapper.jar'), 'gradle-wrapper.jar must be bundled');

  const buildGradle = byPath.get('build.gradle');
  assert.ok(buildGradle, 'missing build.gradle');
  assert.ok(buildGradle.includes("id 'net.fabricmc.fabric-loom' version '1.17.1'"), 'build.gradle must use unobfuscated net.fabricmc.fabric-loom plugin');
  assert.ok(!buildGradle.includes('${project.loom_version}'), 'plugins block must not reference ${project.loom_version}');
  assert.ok(!buildGradle.includes('net.fabricmc:yarn'), 'Minecraft 26.2 is unobfuscated and must not declare Yarn mappings');
  assert.ok(buildGradle.includes('implementation "net.fabricmc.fabric-api:fabric-api:'), 'must use implementation for unobfuscated Loom');

  const gradleProps = byPath.get('gradle.properties');
  assert.ok(gradleProps, 'missing gradle.properties');
  assert.ok(gradleProps.includes('fabric_version=0.161.2+26.2'), 'must pin published Fabric API 0.161.2+26.2');
  assert.ok(gradleProps.includes('org.gradle.daemon=true'), 'daemon should be enabled');
  assert.ok(gradleProps.includes('org.gradle.parallel=true'), 'parallel should be enabled');
  assert.ok(gradleProps.includes('org.gradle.caching=true'), 'caching should be enabled');

  const gitignore = byPath.get('.gitignore');
  assert.ok(gitignore, 'missing .gitignore');
  assert.ok(gitignore.includes('build/'));
  assert.ok(gitignore.includes('.gradle/'));
  assert.ok(!/^gradle\/?$/m.test(gitignore), '.gitignore must not exclude gradle/');
  assert.ok(!/^gradlew(\.bat)?$/m.test(gitignore), '.gitignore must not exclude gradlew scripts');
  assert.ok(gitignore.includes('!gradle/wrapper/gradle-wrapper.jar'));
  assert.ok(gitignore.includes('!gradlew'));
});

test('all generated Java files use unobfuscated Minecraft 26.2 Mojang and Fabric API 0.161.2+26.2 APIs (zero Yarn imports)', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  const javaFiles = files.filter((f) => f.language === 'java');
  assert.equal(javaFiles.length, 27, `expected 27 Java files, got ${javaFiles.length}`);

  const yarnPattern =
    /\b(net\.minecraft\.(block|entity\.(passive|player|damage|ai\.goal)|inventory|item\.(Item|Items|BlockItem|ItemGroup)|nbt|registry|screen|sound|text|util\.(Identifier|ActionResult|Hand|BlockRotation|math)|village|world\.(World|poi))|DrawContext|HandledScreen|ItemGroupEvents|PointOfInterestHelper|ExtendedScreenHandlerType|NbtCompound|NbtList|BlockSoundGroup|PacketCodec|RegistryByteBuf|playC2S|shouldPause)\b/;

  for (const jf of javaFiles) {
    assert.equal(yarnPattern.test(jf.content), false, `found legacy Yarn reference in ${jf.path}`);
  }

  const byPath = new Map(javaFiles.map((f) => [f.path, f.content]));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/registry/ModProfessions.java')?.includes('PoiHelper.register'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/registry/ModProfessions.java')?.includes('1, 1,'));
  assert.ok(!byPath.get('src/main/java/net/buildermod/villager/registry/ModProfessions.java')?.includes('1, 48,'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/registry/ModProfessions.java')?.includes('Int2ObjectMaps.emptyMap()'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/registry/ModScreenHandlers.java')?.includes('ExtendedMenuType'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/registry/ModBlocks.java')?.includes('CreativeModeTabEvents'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/registry/ModBlocks.java')?.includes('useBlockDescriptionPrefix()'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/registry/ModBlocks.java')?.includes('public void setPlacedBy('));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/net/ModPayloads.java')?.includes('serverboundPlay()'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/gui/BuilderGuideScreen.java')?.includes('GuiGraphicsExtractor'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/gui/BuildOrderScreen.java')?.includes('super(handler, inventory, title, 176, 274)'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/blueprint/FarmPostPlacementValidator.java')?.includes('BlockStateProperties.MOISTURE'));
  assert.ok(!byPath.get('src/main/java/net/buildermod/villager/blueprint/FarmPostPlacementValidator.java')?.includes('FarmBlock'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/registry/ModBlocks.java')?.includes('!player.addTag("builder_guide_granted")'));
  assert.ok(!byPath.get('src/main/java/net/buildermod/villager/registry/ModBlocks.java')?.includes('getTags()'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/mixin/VillagerEntityMixin.java')?.includes('addAdditionalSaveData'));
  assert.ok(byPath.get('src/main/java/net/buildermod/villager/mixin/VillagerEntityRendererMixin.java')?.includes('getTextureLocation'));
});

test('includes Minecraft 26.2 client item definition JSONs for both blocks and the guide book', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  const byPath = new Map(files.map((f) => [f.path, f.content]));
  const expected: Array<[string, string]> = [
    ['src/main/resources/assets/builder_villager/items/builders_workbench.json', 'builder_villager:block/builders_workbench'],
    ['src/main/resources/assets/builder_villager/items/foremans_desk.json', 'builder_villager:block/foremans_desk'],
    ['src/main/resources/assets/builder_villager/items/builder_guide.json', 'builder_villager:item/builder_guide'],
  ];
  for (const [path, model] of expected) {
    const raw = byPath.get(path);
    assert.ok(raw, `missing client item definition ${path}`);
    const parsed = JSON.parse(raw) as { model: { type: string; model: string } };
    assert.equal(parsed.model.type, 'minecraft:model');
    assert.equal(parsed.model.model, model);
  }
});

test('command panel is Leader-only with 27-slot persistent storage, overflow safety, and villager-UV textures', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  const byPath = new Map(files.map((f) => [f.path, f.content]));

  const mainMod = byPath.get('src/main/java/net/buildermod/villager/BuilderVillagerMod.java') ?? '';
  assert.ok(mainMod.includes('UseEntityCallback.EVENT.register'));
  assert.ok(mainMod.includes('if (isBuilder)'));
  assert.ok(mainMod.includes('Builders take orders from a Foreman'));
  assert.ok(mainMod.includes('openMenu(new ExtendedMenuProvider'));
  assert.ok(mainMod.includes('ModProfessions.LEADER_KEY'));
  assert.ok(mainMod.includes('ModProfessions.BUILDER_KEY'));

  const handler = byPath.get('src/main/java/net/buildermod/villager/gui/BuildOrderScreenHandler.java') ?? '';
  assert.ok(handler.includes('STORAGE_SIZE'));
  assert.ok(handler.includes('moveItemStackTo(stack, 0, STORAGE_SLOTS, false)'));
  assert.ok(handler.includes('isStorageFull()'));

  const screen = byPath.get('src/main/java/net/buildermod/villager/gui/BuildOrderScreen.java') ?? '';
  assert.ok(screen.includes('Check Site'));
  assert.ok(screen.includes('Recruit'));
  assert.ok(screen.includes('Start Build'));
  assert.ok(screen.includes('Cancel'));
  assert.ok(screen.includes('Materials'));
  assert.ok(screen.includes('Dismiss All'));
  assert.ok(screen.includes('Oak Cottage (M · 3)'));
  assert.ok(screen.includes('isCreative()'));
  assert.ok(screen.includes('FULL (27/27)'));
  assert.ok(screen.includes('ClientPlayNetworking.send'));

  const payloads = byPath.get('src/main/java/net/buildermod/villager/net/ModPayloads.java') ?? '';
  for (const name of [
    'CheckLocationC2S',
    'StartOrderC2S',
    'CancelOrderC2S',
    'RecruitNearestC2S',
    'DismissCrewC2S',
    'ShowMaterialsC2S',
  ]) {
    assert.ok(payloads.includes(name), `missing payload ${name}`);
  }
  assert.ok(payloads.includes('player.isCreative()'));
  assert.ok(payloads.includes('addItemWithOverflow'));

  const inv = byPath.get('src/main/java/net/buildermod/villager/state/BuilderInventory.java') ?? '';
  assert.ok(inv.includes('ContainerHelper.saveAllItems'));
  assert.ok(inv.includes('ContainerHelper.loadAllItems'));
  assert.ok(inv.includes('addItemWithOverflow'));
  assert.ok(inv.includes('dropAll'));

  const leaderData = byPath.get('src/main/java/net/buildermod/villager/state/LeaderData.java') ?? '';
  assert.ok(leaderData.includes('inventory.writeItems'));
  assert.ok(leaderData.includes('inventory::readItems'));

  const dispatch = byPath.get('src/main/java/net/buildermod/villager/ai/LeaderDispatchService.java') ?? '';
  assert.ok(dispatch.includes('ld.inventory.dropAll'));

  const binaryAssets = getBundledBinaryAssets(DEFAULT_MOD_OPTIONS);
  const leaderAsset = binaryAssets.find((a) => a.path.endsWith('textures/entity/leader_builder.png'));
  const builderAsset = binaryAssets.find((a) => a.path.endsWith('textures/entity/bob_builder.png'));
  assert.equal(leaderAsset?.sourceUrl, '/assets/aistudio/leader_builder_villager.png');
  assert.equal(builderAsset?.sourceUrl, '/assets/aistudio/bob_builder_villager.png');
});

test('builder panel provides X/Y/Z coordinate EditBoxes + Direction and builders actually place blocks via Brain tick', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  const byPath = new Map(files.map((f) => [f.path, f.content]));

  const screen = byPath.get('src/main/java/net/buildermod/villager/gui/BuildOrderScreen.java') ?? '';
  assert.ok(screen.includes('EditBox xBox;'));
  assert.ok(screen.includes('EditBox yBox;'));
  assert.ok(screen.includes('EditBox zBox;'));
  assert.ok(screen.includes('parseInputCoords()'));
  assert.ok(!screen.includes('.setFilter('), 'MC 26.2 removed EditBox#setFilter');
  assert.ok(screen.includes('val.replaceAll("[^0-9-]", "")'), 'EditBox setResponder must sanitize integer coordinates');
  assert.ok(screen.includes('"Pos"'));
  assert.ok(screen.includes('Dir: '));
  assert.ok(!screen.includes('this.minecraft.player.blockPosition(),\n                        DIRECTIONS[directionIndex]'));

  const goal = byPath.get('src/main/java/net/buildermod/villager/ai/BuilderBuildGoal.java') ?? '';
  assert.ok(goal.includes('public static void tickWorker('));
  assert.ok(goal.includes('level.setBlock(pos, target, 3)'));
  assert.ok(goal.includes('DoubleBlockHalf.UPPER'));
  assert.ok(goal.includes('eraseMemory(MemoryModuleType.WALK_TARGET)'));
  assert.ok(goal.includes('LeaderDispatchService.onWorkerZoneCompleted'));

  const mixin = byPath.get('src/main/java/net/buildermod/villager/mixin/VillagerEntityMixin.java') ?? '';
  assert.ok(mixin.includes('customServerAiStep'));
  assert.ok(mixin.includes('BuilderBuildGoal.tickWorker'));

  const registry = byPath.get('src/main/java/net/buildermod/villager/blueprint/BlueprintRegistry.java') ?? '';
  assert.ok(registry.includes('buildPlacementPlan('));
  assert.ok(registry.includes('import java.util.Collection;'));
  for (const bp of ['small_house', 'oak_cottage', 'wheat_farmstead', 'watchtower', 'village_hall', 'storage_barn']) {
    assert.ok(registry.includes(`case "${bp}"`), `missing block generator for ${bp}`);
  }

  const dispatch = byPath.get('src/main/java/net/buildermod/villager/ai/LeaderDispatchService.java') ?? '';
  assert.ok(dispatch.includes('refreshCrewStates'));
  assert.ok(dispatch.includes('onWorkerZoneCompleted'));
  assert.ok(dispatch.includes('FarmPostPlacementValidator.validateAndRepair'));
  assert.ok(dispatch.includes('ReservationManager.releaseByOrder'));

  const builderData = byPath.get('src/main/java/net/buildermod/villager/state/BuilderData.java') ?? '';
  assert.ok(builderData.includes('BlueprintId'));
  assert.ok(builderData.includes('OriginX'));
  assert.ok(builderData.includes('ZoneMinX'));
  assert.ok(builderData.includes('resetOrder()'));
});

test('builder_villager-26.2 uses standard Gradle src/main layout with every entrypoint, mixin, model, and texture intact', () => {
  const files = getAllModFiles(DEFAULT_MOD_OPTIONS);
  for (const f of files) {
    assert.ok(!f.path.startsWith('src/java/'), `generated file must not use src/java/: ${f.path}`);
    assert.ok(!f.path.startsWith('src/resources/'), `generated file must not use src/resources/: ${f.path}`);
    if (f.language === 'java') {
      assert.ok(f.path.startsWith('src/main/java/'), `Java file must live under src/main/java/: ${f.path}`);
    }
  }

  const rootDir = 'builder_villager-26.2';
  assert.equal(fs.existsSync(path.join(rootDir, 'src/java')), false, 'stale src/java must not exist');
  assert.equal(fs.existsSync(path.join(rootDir, 'src/resources')), false, 'stale src/resources must not exist');
  assert.equal(fs.existsSync(path.join(rootDir, 'src/main/java')), true, 'src/main/java must exist');
  assert.equal(fs.existsSync(path.join(rootDir, 'src/main/resources')), true, 'src/main/resources must exist');

  // Verify Fabric Maven repository is declared in both generated and on-disk build.gradle
  const genBuildGradle = files.find((f) => f.path === 'build.gradle')!.content;
  const diskBuildGradle = fs.readFileSync(path.join(rootDir, 'build.gradle'), 'utf8');
  assert.ok(genBuildGradle.includes('https://maven.fabricmc.net/'), 'generated build.gradle must include Fabric Maven');
  assert.ok(diskBuildGradle.includes('https://maven.fabricmc.net/'), 'on-disk build.gradle must include Fabric Maven');

  // Verify every generated text file exists on disk under src/main/
  for (const f of files) {
    assert.ok(fs.existsSync(path.join(rootDir, f.path)), `missing on-disk file ${rootDir}/${f.path}`);
  }

  // Verify all fabric.mod.json entrypoints map to real .java files
  const fabricMod = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src/main/resources/fabric.mod.json'), 'utf8')
  ) as { entrypoints: Record<string, string[]>; mixins: string[] };
  for (const list of Object.values(fabricMod.entrypoints)) {
    for (const cls of list) {
      const javaPath = path.join(rootDir, 'src/main/java', cls.replace(/\./g, '/') + '.java');
      assert.ok(fs.existsSync(javaPath), `entrypoint missing Java file: ${javaPath}`);
    }
  }

  // Verify all mixin classes declared in builder_villager.mixins.json map to real .java files
  for (const mixinFile of fabricMod.mixins) {
    const mixinJson = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'src/main/resources', mixinFile), 'utf8')
    ) as { package: string; mixins?: string[]; client?: string[] };
    for (const cls of [...(mixinJson.mixins ?? []), ...(mixinJson.client ?? [])]) {
      const javaPath = path.join(rootDir, 'src/main/java', mixinJson.package.replace(/\./g, '/'), `${cls}.java`);
      assert.ok(fs.existsSync(javaPath), `mixin missing Java file: ${javaPath}`);
    }
  }

  // Verify every texture referenced by block & item models exists as a non-empty PNG
  const resBase = path.join(rootDir, 'src/main/resources/assets/builder_villager');
  for (const folder of ['models/block', 'models/item']) {
    const dir = path.join(resBase, folder);
    for (const file of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
      const model = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as {
        textures?: Record<string, string>;
      };
      for (const texRef of Object.values(model.textures ?? {})) {
        if (!texRef.startsWith('builder_villager:')) continue;
        const rel = texRef.slice('builder_villager:'.length);
        const pngPath = path.join(resBase, 'textures', `${rel}.png`);
        assert.ok(fs.existsSync(pngPath), `model ${folder}/${file} references missing texture ${pngPath}`);
        assert.ok(fs.statSync(pngPath).size > 0, `texture ${pngPath} is empty`);
      }
    }
  }

  // Verify acquirable_job_site.json registers both POIs
  const poiTag = JSON.parse(
    fs.readFileSync(
      path.join(rootDir, 'src/main/resources/data/minecraft/tags/point_of_interest_type/acquirable_job_site.json'),
      'utf8'
    )
  ) as { values: string[] };
  assert.ok(poiTag.values.includes('builder_villager:builder_poi'));
  assert.ok(poiTag.values.includes('builder_villager:leader_poi'));

  // Verify entity skins and guide book icon exist
  for (const rel of [
    'textures/entity/bob_builder.png',
    'textures/entity/leader_builder.png',
    'textures/item/builder_guide.png',
  ]) {
    const p = path.join(resBase, rel);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 0, `missing or empty texture ${p}`);
  }
});
