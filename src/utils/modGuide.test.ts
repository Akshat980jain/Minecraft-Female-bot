import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MOD_GUIDE_CHAPTERS } from '../data/modGuideCatalog';
import { MOD_GUIDE_RECIPES, TOTAL_GUIDE_RECIPE_COUNT } from '../data/modGuideRecipes';
import { TOP_NAV_ITEMS } from './navigation';
import { resolveModRecipeVisual } from './recipeIconMap';

const MOD_IDS = [
  'villagergender',
  'golemfamily',
  'builder_villager',
  'grandarchitect',
  'villageworkforce',
  'villagerrelations',
  'villagecharter',
  'villageworld',
  'villagewatch',
  'builderkit',
  'trailkit',
] as const;

test('TOP_NAV_ITEMS stays at exactly 12 destinations', () => {
  assert.equal(TOP_NAV_ITEMS.length, 12);
});

test('MOD_GUIDE_RECIPES matches all 302 on-disk MC 26.2 recipe JSON files verbatim', () => {
  assert.equal(TOTAL_GUIDE_RECIPE_COUNT, 302);
  let verifiedCount = 0;

  for (const modId of MOD_IDS) {
    const recipeDir = path.join(`${modId}-26.2`, 'src/main/resources/data', modId, 'recipe');
    const diskFiles = fs.existsSync(recipeDir)
      ? fs.readdirSync(recipeDir).filter((f) => f.endsWith('.json')).sort()
      : [];
    const guideRecipes = MOD_GUIDE_RECIPES[modId] ?? [];
    assert.equal(guideRecipes.length, diskFiles.length, `Recipe count mismatch for ${modId}`);

    for (const r of guideRecipes) {
      const jsonPath = path.join(recipeDir, `${r.id}.json`);
      assert.ok(fs.existsSync(jsonPath), `Missing JSON file: ${jsonPath}`);
      const disk = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      const expectedType = disk.type === 'minecraft:crafting_shapeless' ? 'shapeless' : 'shaped';
      assert.equal(r.type, expectedType, `Type mismatch for ${modId}/${r.id}`);
      assert.equal(r.resultId, disk.result.id, `Result ID mismatch for ${modId}/${r.id}`);
      assert.equal(r.resultCount, disk.result.count ?? 1, `Result count mismatch for ${modId}/${r.id}`);
      if (expectedType === 'shaped') {
        assert.deepEqual(r.pattern, disk.pattern, `Pattern mismatch for ${modId}/${r.id}`);
        assert.deepEqual(r.key, disk.key, `Key mismatch for ${modId}/${r.id}`);
      } else {
        assert.deepEqual(r.ingredients, disk.ingredients, `Ingredients mismatch for ${modId}/${r.id}`);
      }
      verifiedCount++;
    }
  }

  assert.equal(verifiedCount, 302);
});

test('MOD_GUIDE_CHAPTERS covers intro + all 11 mods with valid recipeId and in-game book entries', () => {
  assert.equal(MOD_GUIDE_CHAPTERS.length, 12);
  assert.equal(MOD_GUIDE_CHAPTERS[0].id, 'intro');

  const ids = new Set(MOD_GUIDE_CHAPTERS.map((c) => c.id));
  for (const modId of MOD_IDS) {
    assert.ok(ids.has(modId), `Missing guide chapter for ${modId}`);
  }

  for (const ch of MOD_GUIDE_CHAPTERS) {
    assert.ok(ch.inGameBook.title.length > 0, `Missing inGameBook title in ${ch.id}`);
    assert.ok(ch.inGameBook.howToGet.length > 0, `Missing inGameBook howToGet in ${ch.id}`);
    assert.ok(ch.inGameBook.pageCount >= 6, `Unexpected low pageCount in ${ch.id}`);
    for (const prof of ch.professions) {
      if (prof.recipeId) {
        const list = MOD_GUIDE_RECIPES[ch.modId] ?? [];
        assert.ok(
          list.some((r) => r.id === prof.recipeId),
          `Chapter ${ch.id} references missing recipeId '${prof.recipeId}'`,
        );
      }
    }
  }
});

test('OverviewView removes Village Workforce Directory and links the Guide Book cleanly', () => {
  const src = fs.readFileSync('src/components/OverviewView.tsx', 'utf8');
  assert.ok(!src.includes('Village Workforce Directory'), 'Village Workforce Directory must be removed from Home');
  assert.ok(src.includes('onOpenGuideBook'), 'OverviewView must expose Guide Book launch links');
  assert.ok(src.includes('Complete Mod Guide Book'), 'OverviewView must render the Guide Book banner');
});

test('All 6 newly added in-game WrittenBookContent guides and /<modid> guide commands exist', () => {
  const checks = [
    ['villagergender-26.2/src/main/java/com/example/villagergender/VillagerGenderGuideBook.java', 'villagergender-26.2/src/main/java/com/example/villagergender/VillagerGenderCommand.java'],
    ['golemfamily-26.2/src/main/java/com/example/golemfamily/GolemFamilyGuideBook.java', 'golemfamily-26.2/src/main/java/com/example/golemfamily/GolemFamilyCommand.java'],
    ['villageworld-26.2/src/main/java/com/example/villageworld/VillageWorldGuideBook.java', 'villageworld-26.2/src/main/java/com/example/villageworld/VillageWorldCommand.java'],
    ['villagewatch-26.2/src/main/java/com/example/villagewatch/VillageWatchGuideBook.java', 'villagewatch-26.2/src/main/java/com/example/villagewatch/VillageWatchCommand.java'],
    ['builderkit-26.2/src/main/java/com/example/builderkit/BuilderKitGuideBook.java', 'builderkit-26.2/src/main/java/com/example/builderkit/BuilderKitCommand.java'],
    ['trailkit-26.2/src/main/java/com/example/trailkit/TrailKitGuideBook.java', 'trailkit-26.2/src/main/java/com/example/trailkit/TrailKitCommand.java'],
  ];

  for (const [bookFile, cmdFile] of checks) {
    assert.ok(fs.existsSync(bookFile), `Missing guide book file: ${bookFile}`);
    const bookSrc = fs.readFileSync(bookFile, 'utf8');
    assert.ok(bookSrc.includes('WrittenBookContent'), `${bookFile} must use WrittenBookContent`);
    assert.ok(bookSrc.includes('ServerPlayConnectionEvents.JOIN'), `${bookFile} must give book on first join`);
    const cmdSrc = fs.readFileSync(cmdFile, 'utf8');
    assert.ok(cmdSrc.includes('Commands.literal("guide")'), `${cmdFile} must register /<modid> guide`);
  }
});

test('Upgraded existing in-game books match studio guide fixes', () => {
  const arch = fs.readFileSync('grandarchitect-26.2/src/main/java/com/example/grandarchitect/ArchitectCodexScreen.java', 'utf8');
  assert.ok(arch.includes('grandarchitect:blueprint_scroll'), 'ArchitectCodexScreen must render Blueprint Scroll in recipe');
  assert.ok(arch.includes('No job block needed!'), 'ArchitectCodexScreen must clarify Architect Mason has no job block');
  assert.ok(arch.includes('drawCraftingGrid'), 'ArchitectCodexScreen must draw beveled 3x3 crafting grids');
  assert.ok(arch.includes('g.item('), 'ArchitectCodexScreen must render real ItemStack textures');

  const wf = fs.readFileSync('villageworkforce-26.2/src/main/java/com/example/villageworkforce/WorkforceCodexScreen.java', 'utf8');
  assert.ok(wf.includes('PAGE_COUNT = 13'), 'WorkforceCodexScreen must be upgraded to 13 pages');
  assert.ok(wf.includes('"Quarry Bench"'), 'WorkforceCodexScreen must include workstation recipe pages');
  assert.ok(wf.includes('drawCraftingGrid'), 'WorkforceCodexScreen must draw beveled 3x3 crafting grids');
  assert.ok(wf.includes('g.item('), 'WorkforceCodexScreen must render real ItemStack textures');

  const rel = fs.readFileSync('villagerrelations-26.2/src/main/java/com/yourname/villagerrelations/item/GuideBookItem.java', 'utf8');
  assert.ok(rel.includes('Double Beds'), 'GuideBookItem must document couple-only Double Beds');
  assert.ok(rel.includes('Key Crafting Recipes'), 'GuideBookItem must include crafting recipes page');
});

test('All 5 new in-game visual 3x3 recipe screens exist and render real ItemStack images', () => {
  const screens = [
    'villagerrelations-26.2/src/client/java/com/yourname/villagerrelations/screen/RelationsRecipeScreen.java',
    'villageworld-26.2/src/main/java/com/example/villageworld/WorldGuideScreen.java',
    'villagewatch-26.2/src/main/java/com/example/villagewatch/WatchGuideScreen.java',
    'builderkit-26.2/src/main/java/com/example/builderkit/BuilderKitGuideScreen.java',
    'trailkit-26.2/src/main/java/com/example/trailkit/TrailKitGuideScreen.java',
  ];

  for (const screenPath of screens) {
    assert.ok(fs.existsSync(screenPath), `Missing visual recipe screen: ${screenPath}`);
    const src = fs.readFileSync(screenPath, 'utf8');
    assert.ok(src.includes('drawCraftingGrid'), `${screenPath} must include drawCraftingGrid`);
    assert.ok(src.includes('.item('), `${screenPath} must render ItemStack textures`);
    assert.ok(src.includes('setTooltipForNextFrame'), `${screenPath} must provide hover tooltips`);
  }
});

test('All 302 web Guide Book recipes resolve to real copied PNG textures or double bed specs', () => {
  for (const modId of MOD_IDS) {
    for (const r of MOD_GUIDE_RECIPES[modId] ?? []) {
      const vis = resolveModRecipeVisual(r.resultId);
      assert.ok(vis, `Missing visual mapping for recipe output: ${r.resultId}`);
      if (vis.kind === 'sprite') {
        assert.ok(fs.existsSync(`public${vis.url}`), `Missing sprite texture: public${vis.url}`);
      } else if (vis.kind === 'cube') {
        assert.ok(fs.existsSync(`public${vis.topUrl}`), `Missing cube top texture: public${vis.topUrl}`);
        assert.ok(fs.existsSync(`public${vis.sideUrl}`), `Missing cube side texture: public${vis.sideUrl}`);
        if (vis.frontUrl) {
          assert.ok(fs.existsSync(`public${vis.frontUrl}`), `Missing cube front texture: public${vis.frontUrl}`);
        }
      }
    }
  }
});
