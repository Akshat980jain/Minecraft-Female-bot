import assert from 'node:assert/strict';
import test from 'node:test';
import { BIOME_VARIANT_SPECS, buildBiomePalette } from './biomeVariants.ts';
import { DEFAULT_SKIN_PALETTE, recolorSkinRgba } from './skinRecolor.ts';

test('BIOME_VARIANT_SPECS covers all 7 vanilla villager biomes with valid hex colors', () => {
  const ids = BIOME_VARIANT_SPECS.map((b) => b.id);
  assert.deepEqual(ids, ['plains', 'desert', 'jungle', 'savanna', 'snow', 'swamp', 'taiga']);
  for (const spec of BIOME_VARIANT_SPECS) {
    assert.match(spec.clothColor, /^#[0-9a-f]{6}$/i);
    assert.match(spec.skinColor, /^#[0-9a-f]{6}$/i);
    assert.match(spec.bootColor, /^#[0-9a-f]{6}$/i);
  }
});

test('buildBiomePalette preserves hair preferences and produces distinct biome cloth colors', () => {
  const desert = BIOME_VARIANT_SPECS.find((b) => b.id === 'desert')!;
  const snow = BIOME_VARIANT_SPECS.find((b) => b.id === 'snow')!;

  const desertPal = buildBiomePalette(
    { ...DEFAULT_SKIN_PALETTE, recolorHair: true, hairColor: '#6e472b' },
    desert,
  );
  assert.equal(desertPal.enabled, true);
  assert.equal(desertPal.recolorHair, true);
  assert.equal(desertPal.hairColor, '#6e472b');
  assert.equal(desertPal.clothColor, desert.clothColor);

  const buf = new Uint8ClampedArray(64 * 64 * 4);
  const idx = (24 * 64 + 22) * 4;
  buf[idx] = 0x1a;
  buf[idx + 1] = 0x7a;
  buf[idx + 2] = 0x25;
  buf[idx + 3] = 255;

  const dOut = recolorSkinRgba(buf, 64, 64, desertPal);
  const sOut = recolorSkinRgba(buf, 64, 64, buildBiomePalette(DEFAULT_SKIN_PALETTE, snow));
  assert.notEqual(dOut[idx], sOut[idx], 'desert and snow biome sheets must have distinct cloth tones');
});
