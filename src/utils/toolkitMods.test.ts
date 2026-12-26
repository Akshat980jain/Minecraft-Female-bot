import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_BUILDER_KIT_CONFIG,
  DEFAULT_TRAIL_KIT_CONFIG,
  computeMeasure,
  evaluateDurabilitySwap,
} from '../types/toolkitMods';
import { generateBuilderKitFiles } from './builderKitGenerator';
import { generateTrailKitFiles } from './trailKitGenerator';
import { BUILDER_KIT_TEXTURE_SPECS, TRAIL_KIT_TEXTURE_SPECS } from './toolkitTextures';

const FORBIDDEN_26_2_PATTERNS = [
  /\.getDayTime\s*\(/,
  /\bEntityType\.(SHEEP|COW|CHICKEN|PIG|CAT|WOLF|VILLAGER|IRON_GOLEM)\b/,
  /\bPointOfInterestHelper\b/,
  /\.setFilter\s*\(/,
  /\.location\s*\(/,
  /Direction\.getNearest\s*\(/,
  /net\.minecraft\.util\.Identifier/,
];

test('computeMeasure returns accurate spans and symmetry hints', () => {
  const m = computeMeasure(0, 0, 0, 3, 4, 0, 'circle');
  assert.equal(m.dx, 3);
  assert.equal(m.dy, 4);
  assert.equal(m.dz, 0);
  assert.equal(m.manhattan, 7);
  assert.equal(m.euclidean, 5);
  assert.ok(m.symmetryHint.includes('Circle guide radius 3'));
});

test('evaluateDurabilitySwap protects low-durability pickaxes when a backup exists', () => {
  assert.equal(evaluateDurabilitySwap(12, 5, true).swapped, false);
  assert.equal(evaluateDurabilitySwap(4, 5, false).swapped, false);
  assert.equal(evaluateDurabilitySwap(4, 5, true).swapped, true);
});

for (const [label, dir, files, specs, modId] of [
  ["Builder's Field Kit", 'builderkit-26.2', generateBuilderKitFiles(DEFAULT_BUILDER_KIT_CONFIG), BUILDER_KIT_TEXTURE_SPECS, 'builderkit'],
  ['Trail & Camp Kit', 'trailkit-26.2', generateTrailKitFiles(DEFAULT_TRAIL_KIT_CONFIG), TRAIL_KIT_TEXTURE_SPECS, 'trailkit'],
] as const) {
  test(`${label} generates valid JSON, MC 26.2 compliant Java, zero cross-mod deps, and complete disk mirror`, () => {
    const manifestFile = files.find((f) => f.path === 'src/main/resources/fabric.mod.json');
    assert.ok(manifestFile, 'fabric.mod.json missing');
    const manifest = JSON.parse(manifestFile.content);
    assert.equal(manifest.id, modId);
    assert.deepEqual(Object.keys(manifest.depends).sort(), ['fabric-api', 'fabricloader', 'java', 'minecraft']);

    const gradleFile = files.find((f) => f.path === 'build.gradle');
    assert.ok(gradleFile);
    assert.ok(!/mappings\s+loom\.officialMojangMappings/.test(gradleFile.content), 'Must not include mappings line on MC 26.2');

    for (const f of files) {
      if (f.language === 'json') {
        assert.doesNotThrow(() => JSON.parse(f.content), `Invalid JSON in ${f.path}`);
      }
      if (f.language === 'java') {
        for (const pat of FORBIDDEN_26_2_PATTERNS) {
          assert.ok(!pat.test(f.content), `Forbidden MC 26.2 pattern ${pat} found in ${f.path}`);
        }
      }
    }

    const modBlocks = files.find((f) => f.path.endsWith('/ModBlocks.java'))?.content ?? '';
    assert.ok(modBlocks.includes('.useBlockDescriptionPrefix()'), `${label} registerBlockItem must call useBlockDescriptionPrefix()`);

    const langFile = files.find((f) => f.path === `src/main/resources/assets/${modId}/lang/en_us.json`);
    assert.ok(langFile, `${label} en_us.json missing`);
    const lang = JSON.parse(langFile.content) as Record<string, string>;
    for (const [k, v] of Object.entries(lang)) {
      if (k.startsWith(`block.${modId}.`)) {
        const itemKey = k.replace(`block.${modId}.`, `item.${modId}.`);
        assert.equal(lang[itemKey], v, `${label} must define matching ${itemKey} translation alias`);
      }
    }

    if (modId === 'builderkit') {
      assert.equal(lang['item.builderkit.lantern_pole'], 'Lantern Pole');
      const bkMod = files.find((f) => f.path.endsWith('/BuilderKitMod.java'))?.content ?? '';
      assert.ok(bkMod.includes('addChalkMarker') && bkMod.includes('removeChalkMarkerNear'));
      const torch = files.find((f) => f.path.endsWith('/TorchLauncherItem.java'))?.content ?? '';
      assert.ok(torch.includes('hasTorch(sp)') && torch.includes('resolveTorchState('));
      assert.ok(torch.indexOf('hasTorch(sp)') < torch.indexOf('consumeTorch(sp)'), 'TorchLauncher must not consume torches on miss');
      const wand = files.find((f) => f.path.endsWith('/SymmetryWandItem.java'))?.content ?? '';
      assert.ok(wand.includes('BuilderKitMod.getActiveGuide(player.getUUID())'), 'SymmetryWand setMode must update active anchor');
      const tape = files.find((f) => f.path.endsWith('/TapeMeasureItem.java'))?.content ?? '';
      assert.ok(tape.includes('canBeReplaced()'), 'TapeMeasure scaffold ladders must allow replaceable blocks');
      const brush = files.find((f) => f.path.endsWith('/MossBrushItem.java'))?.content ?? '';
      assert.ok(brush.includes('vanillaBlock("exposed_copper")'));
    }

    assert.ok(fs.existsSync(path.join(dir, 'gradlew')), `${dir}/gradlew missing`);
    assert.ok(fs.existsSync(path.join(dir, 'gradlew.bat')), `${dir}/gradlew.bat missing`);
    assert.ok(fs.existsSync(path.join(dir, 'gradle/wrapper/gradle-wrapper.jar')), `${dir}/gradle-wrapper.jar missing`);
    for (const spec of specs) {
      const pngPath = path.join(dir, spec.zipPath);
      assert.ok(fs.existsSync(pngPath), `Missing PNG ${pngPath}`);
      const buf = fs.readFileSync(pngPath);
      assert.deepEqual([...buf.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `Invalid PNG header ${pngPath}`);
    }
  });
}
