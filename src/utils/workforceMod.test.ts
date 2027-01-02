import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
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

  const stationScreen = byPath.get('src/main/java/com/example/villageworkforce/SpecialistWorkstationScreen.java') ?? '';
  const workerScreen = byPath.get('src/main/java/com/example/villageworkforce/SpecialistWorkerScreen.java') ?? '';
  assert.ok(stationScreen.includes('applySync('), 'Workstation screen must update in-place via applySync');
  assert.ok(workerScreen.includes('applySync('), 'Worker screen must update in-place via applySync');
  assert.ok(stationScreen.includes('titleLabelY = -9999') && stationScreen.includes('inventoryLabelY = -9999'));
  assert.ok(workerScreen.includes('titleLabelY = -9999') && workerScreen.includes('inventoryLabelY = -9999'));
  assert.ok(stationScreen.includes('Component.empty()') && workerScreen.includes('Component.empty()'));
  assert.ok(stationScreen.includes('this.font.split(') && workerScreen.includes('this.font.split('));

  // S2C in-place GUI sync (prevents reopening menu and resetting cursor position on +/- clicks)
  const modPayloads = byPath.get('src/main/java/com/example/villageworkforce/ModPayloads.java') ?? '';
  assert.ok(modPayloads.includes('WorkstationSyncS2C') && modPayloads.includes('WorkerSyncS2C'));
  const clientEntry = byPath.get('src/main/java/com/example/villageworkforce/VillageWorkforceClient.java') ?? '';
  assert.ok(clientEntry.includes('WorkstationSyncS2C.ID') && clientEntry.includes('WorkerSyncS2C.ID'));
  assert.ok(clientEntry.includes('gui.screen()'), 'Use MC 26.2 gui.screen() instead of Minecraft.screen');
  assert.ok(!clientEntry.includes('.client().screen'), 'Minecraft.screen does not exist in MC 26.2');
  const taskEngine = byPath.get('src/main/java/com/example/villageworkforce/WorkforceTaskEngine.java') ?? '';
  assert.ok(!taskEngine.includes('openWorkstationGui('), 'Do not reopen Workstation GUI on button click');
  assert.ok(!taskEngine.includes('openWorkerGui('), 'Do not reopen Worker GUI on button click');
  assert.ok(taskEngine.includes('tickWorkerActivity('), 'Workers must actively move and animate toward targets');
  assert.ok(taskEngine.includes('level.getRandom()'), 'Use public level.getRandom() instead of protected level.random');
  assert.ok(!taskEngine.includes('level.random.'), 'level.random has protected access in MC 26.2 Level');

  // Worker animation mixins & duck interfaces
  assert.ok(byPath.has('src/main/java/com/example/villageworkforce/WorkforceWorkerAccess.java'));
  assert.ok(byPath.has('src/main/java/com/example/villageworkforce/WorkforceRenderStateAccess.java'));
  assert.ok(byPath.has('src/main/java/com/example/villageworkforce/mixin/WorkforceVillagerEntityMixin.java'));
  assert.ok(byPath.has('src/main/java/com/example/villageworkforce/mixin/WorkforceVillagerRenderStateMixin.java'));
  assert.ok(byPath.has('src/main/java/com/example/villageworkforce/mixin/WorkforceVillagerRendererMixin.java'));
  const mixinsJson = byPath.get('src/main/resources/villageworkforce.mixins.json') ?? '';
  assert.ok(mixinsJson.includes('WorkforceVillagerEntityMixin'));
  assert.ok(mixinsJson.includes('WorkforceVillagerRenderStateMixin'));
  assert.ok(mixinsJson.includes('WorkforceVillagerRendererMixin'));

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

test('on-disk villageworkforce-26.2 mirror matches generated mod files cleanly', () => {
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/java/com/example/villageworkforce/VillageWorkforceMod.java'));
  assert.ok(fs.existsSync('villageworkforce-26.2/.github/workflows/build.yml'));
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/resources/assets/villageworkforce/lang/en_us.json'));
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/resources/data/villageworkforce/recipe/workforce_codex.json'));
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/resources/data/villageworkforce/recipe/quarry_bench.json'));
  assert.ok(fs.existsSync('villageworkforce-26.2/src/main/resources/data/villageworkforce/recipe/arcane_lectern.json'));

  const generatedFiles = generateWorkforceModFiles(DEFAULT_WORKFORCE_MOD_CONFIG);
  assert.equal(new Set(generatedFiles.map((f) => f.path)).size, generatedFiles.length, 'Duplicate generated paths');

  for (const file of generatedFiles) {
    const diskPath = `villageworkforce-26.2/${file.path}`;
    assert.ok(fs.existsSync(diskPath), `Missing on-disk mirror file: ${diskPath}`);
    assert.equal(fs.readFileSync(diskPath, 'utf8'), file.content, `On-disk mirror out of sync: ${file.path}`);
  }

  // Verify every specialist PNG on disk has full 64x64 UV coverage (hat, legs, inner, outer, upper/forearms) & .mcmeta
  const decodePngAlpha = (filePath: string) => {
    const buf = fs.readFileSync(filePath);
    let pos = 8;
    let w = 0;
    let h = 0;
    let ct = 6;
    const idats: Buffer[] = [];
    while (pos < buf.length) {
      const len = buf.readUInt32BE(pos);
      const type = buf.toString('ascii', pos + 4, pos + 8);
      const data = buf.subarray(pos + 8, pos + 8 + len);
      if (type === 'IHDR') {
        w = data.readUInt32BE(0);
        h = data.readUInt32BE(4);
        ct = data[9];
      } else if (type === 'IDAT') idats.push(data);
      else if (type === 'IEND') break;
      pos += 12 + len;
    }
    const bpp = ct === 6 ? 4 : 3;
    const raw = zlib.inflateSync(Buffer.concat(idats));
    const stride = w * bpp;
    const out = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
      const f = raw[y * (stride + 1)];
      const row = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
      for (let x = 0; x < w; x++) {
        for (let c = 0; c < bpp; c++) {
          const i = x * bpp + c;
          const a = x > 0 ? out[(y * w + (x - 1)) * 4 + c] : 0;
          const b = y > 0 ? out[((y - 1) * w + x) * 4 + c] : 0;
          const cc = x > 0 && y > 0 ? out[((y - 1) * w + (x - 1)) * 4 + c] : 0;
          let v = row[i];
          if (f === 1) v = (v + a) & 255;
          else if (f === 2) v = (v + b) & 255;
          else if (f === 3) v = (v + ((a + b) >> 1)) & 255;
          else if (f === 4) {
            const p = a + b - cc;
            const pa = Math.abs(p - a);
            const pb = Math.abs(p - b);
            const pc = Math.abs(p - cc);
            v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : cc)) & 255;
          }
          out[(y * w + x) * 4 + c] = v;
        }
        if (bpp === 3) out[(y * w + x) * 4 + 3] = 255;
      }
    }
    return { w, h, data: out };
  };

  for (const spec of SPECIALIST_SPECS) {
    const base = `villageworkforce-26.2/src/main/resources/assets/villageworkforce/textures/entity/villager/profession/${spec.id}`;
    assert.ok(fs.existsSync(`${base}.png`), `Missing profession PNG for ${spec.id}`);
    assert.ok(fs.existsSync(`${base}.png.mcmeta`), `Missing profession mcmeta for ${spec.id}`);
    const { w, h, data } = decodePngAlpha(`${base}.png`);
    assert.equal(w, 64);
    assert.equal(h, 64);
    const countAlpha = (x0: number, y0: number, rw: number, rh: number) => {
      let n = 0;
      for (let y = y0; y < y0 + rh; y++) {
        for (let x = x0; x < x0 + rw; x++) {
          if (data[(y * w + x) * 4 + 3] > 0) n++;
        }
      }
      return n;
    };
    assert.ok(countAlpha(40, 0, 8, 8) === 64, `${spec.id} hatTop incomplete`);
    assert.ok(countAlpha(40, 8, 8, 10) >= 16, `${spec.id} hatFront incomplete`);
    assert.ok(countAlpha(0, 22, 16, 16) === 256, `${spec.id} legs UV incomplete`);
    assert.ok(countAlpha(16, 20, 28, 18) === 504, `${spec.id} inner torso UV incomplete`);
    assert.ok(countAlpha(0, 38, 28, 26) >= 600, `${spec.id} outer robe UV incomplete`);
    assert.ok(countAlpha(44, 22, 16, 12) === 192, `${spec.id} upperArms UV incomplete`);
    assert.ok(countAlpha(40, 38, 20, 8) === 160, `${spec.id} foreArms UV incomplete`);
  }
});
