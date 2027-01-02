import test from 'node:test';
import assert from 'node:assert/strict';
import { validateVillageLayout, VILLAGE_PLOTS } from './villageLayout';

test('88x62 village layout fits inside island bounds and maintains >= 1.6 blocks separation between every district plot', () => {
  const result = validateVillageLayout(VILLAGE_PLOTS, 1.6);
  assert.equal(result.valid, true, result.violations.join('; '));
  assert.ok(result.minGap >= 1.6, `Expected minimum gap >= 1.6, got ${result.minGap.toFixed(2)}`);
  assert.ok(VILLAGE_PLOTS.some((p) => p.id === 'workforce_engineering'));
  assert.ok(VILLAGE_PLOTS.some((p) => p.id === 'workforce_logistics'));
  assert.ok(VILLAGE_PLOTS.some((p) => p.id === 'workforce_nature'));
  assert.ok(VILLAGE_PLOTS.some((p) => p.id === 'workforce_defense'));
  assert.ok(VILLAGE_PLOTS.some((p) => p.id === 'biome_villagers'));
});
