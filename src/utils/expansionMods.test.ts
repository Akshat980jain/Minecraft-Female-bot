import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_CHARTER_MOD_CONFIG,
  DEFAULT_WATCH_MOD_CONFIG,
  DEFAULT_WORLD_MOD_CONFIG,
  evaluateCharterTier,
  evaluateWatchShift,
} from '../types/expansionMods';
import { generateCharterModFiles } from './charterModGenerator';
import { generateWorldModFiles } from './worldModGenerator';
import { generateWatchModFiles } from './watchModGenerator';
import { CHARTER_TEXTURE_SPECS, WATCH_TEXTURE_SPECS, WORLD_TEXTURE_SPECS } from './expansionTextures';

const YARN_PATTERNS = [
  /net\.minecraft\.util\.math\./,
  /net\.minecraft\.text\./,
  /net\.minecraft\.entity\.passive\./,
  /net\.minecraft\.registry\./,
  /net\.minecraft\.screen\./,
  /net\.minecraft\.item\.ItemGroup/,
  /net\.minecraft\.util\.Identifier/,
];

function assertValidGeneratedProject(
  label: string,
  files: ReturnType<typeof generateCharterModFiles>,
  expectedModId: string,
  forbiddenModIds: string[],
) {
  assert.ok(files.length >= 40, `${label} should generate a complete multi-file project`);

  for (const file of files) {
    assert.ok(
      !file.path.startsWith('src/java/') && !file.path.startsWith('src/resources/'),
      `${label} file ${file.path} must use src/main/ Gradle layout`,
    );

    if (file.path.endsWith('.json')) {
      assert.doesNotThrow(
        () => JSON.parse(file.content),
        `${label} JSON file ${file.path} must be valid JSON`,
      );
    }

    if (file.path.endsWith('.java')) {
      for (const pattern of YARN_PATTERNS) {
        assert.ok(
          !pattern.test(file.content),
          `${label} Java file ${file.path} must not use Yarn import matching ${pattern}`,
        );
      }
      assert.ok(
        !file.content.includes('Minecraft.getInstance().setScreen('),
        `${label} Java file ${file.path} must use MC 26.2 gui.setScreen(...)`,
      );
      assert.ok(
        !file.content.includes('.getDayTime('),
        `${label} Java file ${file.path} must use MC 26.2 getOverworldClockTime() instead of getDayTime()`,
      );
      assert.ok(
        !/EntityType\.(SHEEP|COW|CHICKEN|PIG|CAT|WOLF)\b/.test(file.content),
        `${label} Java file ${file.path} must use MC 26.2 EntityTypes.* constants`,
      );
      assert.ok(
        !file.content.includes('.setFilter('),
        `${label} Java file ${file.path} must not use removed MC 26.2 EditBox.setFilter(...)`,
      );
      assert.ok(
        !file.content.includes('PointOfInterestHelper'),
        `${label} Java file ${file.path} must use Fabric 26.2 PoiHelper instead of PointOfInterestHelper`,
      );
      if (file.content.includes('new VillagerProfession(')) {
        assert.ok(
          file.content.includes('Int2ObjectMaps.emptyMap()'),
          `${label} Java file ${file.path} must pass Int2ObjectMaps.emptyMap() to MC 26.2 7-arg VillagerProfession`,
        );
      }
    }
  }

  const buildGradle = files.find((f) => f.path === 'build.gradle')?.content ?? '';
  assert.ok(
    buildGradle.includes('https://maven.fabricmc.net/'),
    `${label} build.gradle must declare Fabric Maven`,
  );
  assert.ok(
    buildGradle.includes('net.fabricmc.fabric-loom'),
    `${label} build.gradle must apply Fabric Loom plugin`,
  );
  const gradleProps = files.find((f) => f.path === 'gradle.properties')?.content ?? '';
  assert.ok(
    gradleProps.includes('loom_version=1.17.1'),
    `${label} gradle.properties must pin loom_version=1.17.1`,
  );

  const fabricModRaw =
    files.find((f) => f.path === 'src/main/resources/fabric.mod.json')?.content ?? '{}';
  const fabricMod = JSON.parse(fabricModRaw) as {
    id: string;
    depends: Record<string, string>;
    entrypoints: Record<string, string[]>;
  };
  assert.equal(fabricMod.id, expectedModId);
  for (const otherId of forbiddenModIds) {
    assert.equal(
      fabricMod.depends[otherId],
      undefined,
      `${label} must have zero dependency on ${otherId}`,
    );
  }

  const workflow = files.find((f) => f.path === '.github/workflows/build.yml')?.content ?? '';
  assert.ok(workflow.includes('gradle wrapper --gradle-version 9.5.0'), `${label} workflow must pin Gradle 9.5.0`);
  assert.ok(workflow.includes(`name: ${expectedModId}-fabric-26.2-jar`), `${label} workflow artifact mismatch`);
}

function assertDiskProjectIntegrity(folderName: string, modId: string, expectedPngCount: number) {
  const root = path.resolve(process.cwd(), folderName);
  assert.ok(fs.existsSync(root), `${folderName}/ must exist on disk`);
  assert.ok(!fs.existsSync(path.join(root, 'src', 'java')), `${folderName}/src/java must not exist`);
  assert.ok(!fs.existsSync(path.join(root, 'src', 'resources')), `${folderName}/src/resources must not exist`);

  for (const required of [
    'gradlew',
    'gradlew.bat',
    'gradle/wrapper/gradle-wrapper.jar',
    'gradle/wrapper/gradle-wrapper.properties',
    'build.gradle',
    'settings.gradle',
    'gradle.properties',
    '.github/workflows/build.yml',
    'src/main/resources/fabric.mod.json',
  ]) {
    const full = path.join(root, required);
    assert.ok(fs.existsSync(full), `${folderName}/${required} must exist`);
    assert.ok(fs.statSync(full).size > 0, `${folderName}/${required} must be non-empty`);
  }

  // Validate fabric.mod.json entrypoints map to real .java files
  const fabricMod = JSON.parse(
    fs.readFileSync(path.join(root, 'src/main/resources/fabric.mod.json'), 'utf8'),
  ) as {
    entrypoints: Record<string, string[]>;
    mixins?: string[];
  };

  for (const classes of Object.values(fabricMod.entrypoints)) {
    for (const fqcn of classes) {
      const javaPath = path.join(root, 'src/main/java', `${fqcn.replace(/\./g, '/')}.java`);
      assert.ok(fs.existsSync(javaPath), `${folderName} entrypoint ${fqcn} missing at ${javaPath}`);
    }
  }

  // Validate mixins map to real .java files
  for (const mixinFile of fabricMod.mixins ?? []) {
    const mixinJson = JSON.parse(
      fs.readFileSync(path.join(root, 'src/main/resources', mixinFile), 'utf8'),
    ) as { package: string; mixins?: string[]; client?: string[] };
    const pkgDir = mixinJson.package.replace(/\./g, '/');
    for (const cls of [...(mixinJson.mixins ?? []), ...(mixinJson.client ?? [])]) {
      const javaPath = path.join(root, 'src/main/java', pkgDir, `${cls}.java`);
      assert.ok(fs.existsSync(javaPath), `${folderName} mixin ${cls} missing at ${javaPath}`);
    }
  }

  // Validate every model texture reference resolves to a non-empty PNG
  const assetsDir = path.join(root, 'src/main/resources/assets', modId);
  const modelsDir = path.join(assetsDir, 'models');
  let pngCount = 0;

  const walk = (dir: string, exts: string[], cb: (full: string) => void) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, exts, cb);
      else if (exts.some((ext) => entry.name.endsWith(ext))) cb(full);
    }
  };

  walk(assetsDir, ['.png'], (full) => {
    const stat = fs.statSync(full);
    assert.ok(stat.size > 0, `${full} PNG must be non-empty`);
    const sig = fs.readFileSync(full).subarray(0, 8);
    assert.deepEqual(
      Array.from(sig),
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      `${full} must have valid PNG magic header`,
    );
    pngCount++;
  });
  assert.equal(pngCount, expectedPngCount, `${folderName} PNG count mismatch`);

  walk(modelsDir, ['.json'], (full) => {
    const model = JSON.parse(fs.readFileSync(full, 'utf8')) as {
      textures?: Record<string, string>;
    };
    for (const ref of Object.values(model.textures ?? {})) {
      if (ref.startsWith(`${modId}:`)) {
        const rel = ref.slice(`${modId}:`.length);
        const pngPath = path.join(assetsDir, 'textures', `${rel}.png`);
        assert.ok(fs.existsSync(pngPath), `${full} references missing texture ${pngPath}`);
      }
    }
  });
}

test('evaluateCharterTier progresses from Hamlet through Village and Town to City', () => {
  assert.equal(evaluateCharterTier(1, 2).id, 'hamlet');
  assert.equal(evaluateCharterTier(6, 6).id, 'village');
  assert.equal(evaluateCharterTier(14, 14).id, 'town');
  assert.equal(evaluateCharterTier(26, 26).id, 'city');
  assert.ok(evaluateCharterTier(26, 26).radiusBonus > evaluateCharterTier(1, 2).radiusBonus);
});

test('villagecharter generator produces a standalone MC 26.2 Fabric project', () => {
  const files = generateCharterModFiles(DEFAULT_CHARTER_MOD_CONFIG);
  assertValidGeneratedProject('villagecharter', files, 'villagecharter', [
    'villagergender',
    'golemfamily',
    'builder_villager',
    'villageworld',
  ]);
  const charterBlocks = files.find((f) => f.path.endsWith('/ModBlocks.java'))?.content ?? '';
  assert.ok(charterBlocks.includes('.useBlockDescriptionPrefix()'));
  assert.ok(charterBlocks.includes('grantCharterBookOnce'));
  const charterScreen = files.find((f) => f.path.endsWith('/CharterScreen.java'))?.content ?? '';
  assert.ok(charterScreen.includes('PAGE_TITLES') && charterScreen.includes('drawCraftingGrid'));
  assert.ok(!charterScreen.includes('Items.BLUE_WOOL') && !charterScreen.includes('Items.RED_WOOL'));
  assert.ok(charterScreen.includes('BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path))'));
  assert.ok(files.some((f) => f.path.endsWith('patchouli_books/charter_book/book.json')));
  assert.ok(files.some((f) => f.path.endsWith('patchouli_books/charter_book/en_us/entries/overview/welcome.json')));
  assert.ok(files.some((f) => f.path.endsWith('patchouli_books/charter_book/en_us/entries/governance/festivals_and_commands.json')));
  const charterLang = JSON.parse(
    files.find((f) => f.path === 'src/main/resources/assets/villagecharter/lang/en_us.json')!.content,
  ) as Record<string, string>;
  assert.equal(charterLang['item.villagecharter.charter_lectern'], 'Charter Lectern');
});

test('villageworld generator produces a standalone MC 26.2 Fabric project with Barnkeeper POI tag', () => {
  const files = generateWorldModFiles(DEFAULT_WORLD_MOD_CONFIG);
  assertValidGeneratedProject('villageworld', files, 'villageworld', [
    'villagergender',
    'golemfamily',
    'builder_villager',
    'villagecharter',
  ]);
  const poiTagFile = files.find(
    (f) => f.path === 'src/main/resources/data/minecraft/tags/point_of_interest_type/acquirable_job_site.json',
  );
  assert.ok(poiTagFile, 'villageworld must register acquirable_job_site.json for barnkeeper_poi');
  const poiTag = JSON.parse(poiTagFile.content) as { values: string[] };
  assert.ok(poiTag.values.includes('villageworld:barnkeeper_poi'));
});

test('evaluateWatchShift resolves morning, market, patrol, hearth, and raid shifts', () => {
  assert.equal(evaluateWatchShift('morning').id, 'morning');
  assert.equal(evaluateWatchShift('market').id, 'market');
  assert.equal(evaluateWatchShift('patrol').id, 'patrol');
  assert.equal(evaluateWatchShift('hearth').id, 'hearth');
  assert.equal(evaluateWatchShift('raid').id, 'raid');
  assert.ok(evaluateWatchShift('raid').captainAction.toLowerCase().includes('watch horn'));
});

test('villagewatch generator produces a standalone MC 26.2 Fabric project with Guard and Innkeeper POI tags', () => {
  const files = generateWatchModFiles(DEFAULT_WATCH_MOD_CONFIG);
  assertValidGeneratedProject('villagewatch', files, 'villagewatch', [
    'villagergender',
    'golemfamily',
    'builder_villager',
    'villagecharter',
    'villageworld',
  ]);
  const poiTagFile = files.find(
    (f) => f.path === 'src/main/resources/data/minecraft/tags/point_of_interest_type/acquirable_job_site.json',
  );
  assert.ok(poiTagFile, 'villagewatch must register acquirable_job_site.json for its POIs');
  const poiTag = JSON.parse(poiTagFile.content) as { values: string[] };
  assert.ok(poiTag.values.includes('villagewatch:watch_captain_poi'));
  assert.ok(poiTag.values.includes('villagewatch:innkeeper_poi'));
  const watchBlocks = files.find((f) => f.path.endsWith('/ModBlocks.java'))?.content ?? '';
  assert.ok(watchBlocks.includes('.useBlockDescriptionPrefix()'));
  const overlayMixin = files.find((f) => f.path.endsWith('/WatchVillagerOverlayMixin.java'))?.content ?? '';
  assert.ok(
    overlayMixin.includes('Lnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V'),
    'WatchVillagerOverlayMixin must inject erased LivingEntityRenderState descriptor to prevent startup crash',
  );
  assert.ok(overlayMixin.includes('VillagerDataHolderRenderState'), 'WatchVillagerOverlayMixin must guard via VillagerDataHolderRenderState');
  assert.ok(!overlayMixin.includes('VillagerRenderState state'), 'WatchVillagerOverlayMixin must not inject erased VillagerRenderState directly');
  const watchLang = JSON.parse(
    files.find((f) => f.path === 'src/main/resources/assets/villagewatch/lang/en_us.json')!.content,
  ) as Record<string, string>;
  assert.equal(watchLang['item.villagewatch.guard_post'], 'Guard Post');
});

test('on-disk villagecharter-26.2, villageworld-26.2, and villagewatch-26.2 Gradle projects are complete and valid', () => {
  assertDiskProjectIntegrity('villagecharter-26.2', 'villagecharter', CHARTER_TEXTURE_SPECS.length);
  assertDiskProjectIntegrity('villageworld-26.2', 'villageworld', WORLD_TEXTURE_SPECS.length);
  assertDiskProjectIntegrity('villagewatch-26.2', 'villagewatch', WATCH_TEXTURE_SPECS.length);
});
