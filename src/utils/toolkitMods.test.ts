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
