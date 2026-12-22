import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSimulationStats,
  formatVillagerDisplayName,
  simulateBreedingPair,
  simulateSaveAndReload,
  spawnVillagerBatch,
} from './simulator';

const cfg = {
  femaleChance: 50,
  nametagMode: 'hover' as const,
  maleSymbol: '♂',
  femaleSymbol: '♀',
};

test('spawnVillagerBatch yields roughly 50/50 split on large sample', () => {
  const batch = spawnVillagerBatch(400, cfg, 0, 42);
  const stats = computeSimulationStats(batch, 50);
  assert.equal(stats.total, 400);
  assert.ok(stats.femalePct >= 42 && stats.femalePct <= 58, `expected ~50%, got ${stats.femalePct}%`);
});

test('simulateSaveAndReload preserves 100% of genders when NBT persistence is enabled', () => {
  const initial = spawnVillagerBatch(60, cfg, 0, 777);
  const reloaded = simulateSaveAndReload(initial, cfg, 888, false);
  const stats = computeSimulationStats(reloaded, 50);
  assert.equal(stats.mismatches, 0);
  for (let i = 0; i < initial.length; i++) {
    assert.equal(reloaded[i].gender, initial[i].gender);
  }
});

test('simulateSaveAndReload detects mismatches when bug mode re-randomizes on load', () => {
  const initial = spawnVillagerBatch(80, cfg, 0, 123);
  const reloaded = simulateSaveAndReload(initial, cfg, 456, true);
  const stats = computeSimulationStats(reloaded, 50);
  assert.ok(stats.mismatches > 10, 'bug mode should cause gender flips on reload');
});

test('formatVillagerDisplayName respects nametagMode, custom symbols, and first names', () => {
  assert.equal(formatVillagerDisplayName('Farmer', 'FEMALE', cfg), 'Farmer ♀');
  assert.equal(formatVillagerDisplayName('Librarian', 'MALE', cfg), 'Librarian ♂');
  assert.equal(
    formatVillagerDisplayName('Farmer', 'FEMALE', { ...cfg, enableCustomNames: true }, 'Clara'),
    'Clara ♀',
  );
  assert.equal(
    formatVillagerDisplayName('Cleric', 'FEMALE', { ...cfg, nametagMode: 'hidden' }),
    'Cleric',
  );
});

test('simulateBreedingPair enforces opposite-gender pairing and produces gender-aware babies', () => {
  const sameFemale = simulateBreedingPair(
    { gender: 'FEMALE', biome: 'Desert', firstName: 'Clara' },
    { gender: 'FEMALE', biome: 'Desert', firstName: 'Nora' },
    { ...cfg, enableCustomNames: true, enableGenderedBreeding: true },
    0,
    99,
  );
  assert.equal(sameFemale.allowed, false);
  assert.equal(sameFemale.baby, null);

  const mixed = simulateBreedingPair(
    { gender: 'FEMALE', biome: 'Desert', firstName: 'Clara' },
    { gender: 'MALE', biome: 'Desert', firstName: 'Arthur' },
    { ...cfg, enableCustomNames: true, enableGenderedBreeding: true },
    5,
    101,
  );
  assert.equal(mixed.allowed, true);
  assert.ok(mixed.baby);
  assert.equal(mixed.baby!.isBaby, true);
  assert.equal(mixed.baby!.biome, 'Desert');
  assert.ok(mixed.baby!.firstName.length > 0);
});
