import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_WORKFORCE_MOD_CONFIG,
  SPECIALIST_SPECS,
  WORKFORCE_GUILDS,
  getSpecialistsByGuild,
  sanitizeWorkforceModId,
} from '../types/workforceMod';
import { WORKFORCE_TEXTURE_SPECS } from './workforceTextures';
import { generateWorkforceModFiles } from './workforceModGenerator';

test('Village Workforce defines all 18 specialist jobs across 4 guilds with unique IDs and controls', () => {
  assert.equal(WORKFORCE_GUILDS.length, 4);
  assert.equal(SPECIALIST_SPECS.length, 18);

  assert.equal(getSpecialistsByGuild('engineering').length, 5);
  assert.equal(getSpecialistsByGuild('logistics').length, 5);
  assert.equal(getSpecialistsByGuild('nature').length, 4);
  assert.equal(getSpecialistsByGuild('defense').length, 4);

  const ids = new Set(SPECIALIST_SPECS.map((s) => s.id));
  const workstations = new Set(SPECIALIST_SPECS.map((s) => s.workstationId));
  assert.equal(ids.size, 18);
  assert.equal(workstations.size, 18);

  for (const spec of SPECIALIST_SPECS) {
    assert.ok(spec.controls.length >= 2, `${spec.id} must have >= 2 GUI controls`);
    assert.equal(spec.recipePattern.length, 3, `${spec.id} recipe must be 3 rows`);
    assert.ok(Object.keys(spec.recipeKey).length >= 2, `${spec.id} recipe needs keys`);
    assert.ok(spec.primaryAction.length > 0, `${spec.id} needs primary action`);
    assert.ok(spec.summary.length > 20, `${spec.id} needs guide summary`);
  }

  assert.equal(sanitizeWorkforceModId('Village Workforce!'), 'villageworkforce');
});

test('WORKFORCE_TEXTURE_SPECS defines 56 crisp pixel assets (icon, codex, and 18x3)', () => {
  assert.equal(WORKFORCE_TEXTURE_SPECS.length, 56);
  const paths = new Set(WORKFORCE_TEXTURE_SPECS.map((t) => t.relPath));
  assert.equal(paths.size, 56);

  assert.ok(paths.has('icon.png'));
  assert.ok(paths.has('textures/item/workforce_codex.png'));

  for (const spec of SPECIALIST_SPECS) {
    assert.ok(paths.has(`textures/block/${spec.workstationId}_top.png`));
    assert.ok(paths.has(`textures/block/${spec.workstationId}_side.png`));
    assert.ok(paths.has(`textures/entity/villager/profession/${spec.id}.png`));
  }
});

test('generateWorkforceModFiles emits MC 26.2 standalone mod, 19 recipes, 8-page codex, GUIs, and GitHub CI', () => {
  const files = generateWorkforceModFiles(DEFAULT_WORKFORCE_MOD_CONFIG);
  const byPath = new Map(files.map((f) => [f.path, f.content]));

  // Build & CI hygiene
  const buildGradle = byPath.get('build.gradle') ?? '';
  assert.ok(buildGradle.length > 0);
  const activeBuildLines = buildGradle.split('\n').filter((l) => !l.trim().startsWith('//'));
  assert.ok(
    !activeBuildLines.some((l) => /^\s*mappings\b/.test(l)),
    'MC 26.2 unobfuscated Loom must not declare mappings',
  );
  assert.ok(byPath.get('.github/workflows/build.yml')?.includes('villageworkforce'));
  assert.ok(byPath.get('.github/workflows/build.yml')?.includes("java-version: '25'"));
  assert.ok(byPath.get('src/main/resources/fabric.mod.json')?.includes('"id": "villageworkforce"'));

  // Zero fragile static Blocks.*/Items.* references in generated Java
  for (const file of files) {
    if (file.path.endsWith('.java')) {
      assert.ok(!/\bBlocks\.[A-Z0-9_]+\b/.test(file.content), `Avoid static Blocks.* in ${file.path}`);
      assert.ok(!/\bItems\.[A-Z0-9_]+\b/.test(file.content), `Avoid static Items.* in ${file.path}`);
    }
  }

  // BlockItem description prefix, Creative tabs, first-join Codex grant, and safe erased mixin signature
  const modBlocks = byPath.get('src/main/java/com/example/villageworkforce/ModBlocks.java') ?? '';
  assert.ok(modBlocks.includes('.useBlockDescriptionPrefix()'));
  assert.ok(modBlocks.includes('CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS)'));
  assert.ok(modBlocks.includes('CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES)'));
  assert.ok(modBlocks.includes('grantCodexOnce'));
  assert.ok(
    byPath.get('src/main/java/com/example/villageworkforce/VillageWorkforceMod.java')?.includes('ServerPlayConnectionEvents.JOIN.register'),
  );
  assert.ok(
    byPath
      .get('src/main/java/com/example/villageworkforce/mixin/WorkforceVillagerOverlayMixin.java')
      ?.includes('LivingEntityRenderState'),
  );

  // Screens: Workstation GUI, Worker right-click GUI, and 13-page Workforce Codex
  const codexScreen = byPath.get('src/main/java/com/example/villageworkforce/WorkforceCodexScreen.java') ?? '';
  assert.ok(codexScreen.includes('PAGE_COUNT = 13'));
  assert.ok(byPath.has('src/main/java/com/example/villageworkforce/SpecialistWorkstationScreen.java'));
  assert.ok(byPath.has('src/main/java/com/example/villageworkforce/SpecialistWorkerScreen.java'));

  // Language entries cover every workstation block, item, and villager profession
  const lang = JSON.parse(byPath.get('src/main/resources/assets/villageworkforce/lang/en_us.json') ?? '{}');
  assert.ok(lang['item.villageworkforce.workforce_codex']);
  for (const spec of SPECIALIST_SPECS) {
    assert.ok(lang[`block.villageworkforce.${spec.workstationId}`], `missing block lang for ${spec.id}`);
    assert.ok(lang[`item.villageworkforce.${spec.workstationId}`], `missing item lang for ${spec.id}`);
    assert.ok(
      lang[`entity.minecraft.villager.villageworkforce.${spec.id}`] || lang[`entity.minecraft.villager.${spec.id}`],
      `missing villager profession lang for ${spec.id}`,
    );
  }

  // 19 crafting recipes (18 workstations + workforce_codex)
  const recipeFiles = files.filter((f) => f.path.includes('/data/villageworkforce/recipe/') && f.path.endsWith('.json'));
  assert.equal(recipeFiles.length, 19);
  assert.ok(byPath.has('src/main/resources/data/villageworkforce/recipe/workforce_codex.json'));
});

test('on-disk villageworkforce-26.2 mirror contains mod sources, Creative tabs, recipes, and CI workflow', () => {
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/java/com/example/villageworkforce/VillageWorkforceMod.java'));
  assert.ok(fs.existsSync('villageworkforce-26.2/.github/workflows/build.yml'));
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/resources/assets/villageworkforce/lang/en_us.json'));
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/resources/data/villageworkforce/recipe/workforce_codex.json'));
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/resources/data/villageworkforce/recipe/quarry_bench.json'));
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/resources/data/villageworkforce/recipe/arcane_lectern.json'));
  const diskModBlocks = fs.readFileSync('villageworkforce-26.2/src/main/java/com/example/villageworkforce/ModBlocks.java', 'utf8');
  assert.ok(diskModBlocks.includes('CreativeModeTabEvents.modifyOutputEvent'));
});
