import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SKIN_PALETTE,
  SKIN_PALETTE_PRESETS,
  hexToRgb,
  recolorSkinRgba,
} from './skinRecolor.ts';
import { convertPlayerSkinToVillagerUv } from './uvAnalyzer.ts';

function setRgba(
  buf: Uint8ClampedArray,
  w: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255,
) {
  const i = (y * w + x) * 4;
  buf[i] = r;
  buf[i + 1] = g;
  buf[i + 2] = b;
  buf[i + 3] = a;
}

function getRgba(buf: Uint8ClampedArray, w: number, x: number, y: number) {
  const i = (y * w + x) * 4;
  return [buf[i], buf[i + 1], buf[i + 2], buf[i + 3]] as const;
}

test('hexToRgb parses 6-digit and 3-digit hex strings cleanly', () => {
  assert.deepEqual(hexToRgb('#bd8b72'), [189, 139, 114]);
  assert.deepEqual(hexToRgb('#6d4c33'), [109, 76, 51]);
  assert.deepEqual(hexToRgb('#fff'), [255, 255, 255]);
});

test('recolorSkinRgba maps peach skin, green dress, and dark boots to vanilla villager palette while keeping eyes and blonde hair', () => {
  const buf = new Uint8ClampedArray(64 * 64 * 4);
  // Base peach skin on face cheek
  setRgba(buf, 64, 11, 14, 0xfb, 0xe4, 0xd5);
  // Shaded skin on arm underside
  setRgba(buf, 64, 42, 22, 0xcc, 0xb4, 0xa5);
  // Main green dress on torso
  setRgba(buf, 64, 22, 24, 0x1a, 0x7a, 0x25);
  // Dark boot on leg
  setRgba(buf, 64, 4, 30, 0x14, 0x14, 0x14);
  // Blonde hair on top of head
  setRgba(buf, 64, 10, 2, 0xed, 0xcc, 0x87);
  // Eye pixels on front face (must stay untouched)
  setRgba(buf, 64, 9, 13, 0xff, 0xff, 0xff); // white sclera
  setRgba(buf, 64, 10, 13, 0x33, 0x56, 0x2c); // green iris
  setRgba(buf, 64, 10, 12, 0x00, 0x00, 0x00); // eyelash

  const out = recolorSkinRgba(buf, 64, 64, DEFAULT_SKIN_PALETTE);

  const skin = getRgba(out, 64, 11, 14);
  assert.ok(skin[0] > skin[1] && skin[1] > skin[2], 'recolored skin should stay warm brown/tan');
  assert.ok(Math.abs(skin[0] - 0xbd) < 25, `expected skin red near 189, got ${skin[0]}`);

  const shade = getRgba(out, 64, 42, 22);
  assert.ok(shade[0] < skin[0], 'shaded skin must stay darker than base skin');

  const dress = getRgba(out, 64, 22, 24);
  assert.ok(dress[0] > dress[1] && dress[1] > dress[2], 'dress should shift from green to vanilla brown');

  const boot = getRgba(out, 64, 4, 30);
  assert.ok(boot[0] > boot[2], 'boot should shift to warm dark brown leather');

  const hair = getRgba(out, 64, 10, 2);
  assert.deepEqual(hair, [0xed, 0xcc, 0x87, 255], 'blonde hair should stay untouched by default');

  assert.deepEqual(getRgba(out, 64, 9, 13), [255, 255, 255, 255], 'eye white must be preserved');
  assert.deepEqual(getRgba(out, 64, 10, 13), [0x33, 0x56, 0x2c, 255], 'eye iris must be preserved');
  assert.deepEqual(getRgba(out, 64, 10, 12), [0, 0, 0, 255], 'eyelash must be preserved');
});

test('recolorSkinRgba respects enabled=false and recolorHair=true', () => {
  const buf = new Uint8ClampedArray(64 * 64 * 4);
  setRgba(buf, 64, 10, 2, 0xed, 0xcc, 0x87);
  setRgba(buf, 64, 22, 24, 0x1a, 0x7a, 0x25);

  const original = recolorSkinRgba(buf, 64, 64, { ...DEFAULT_SKIN_PALETTE, enabled: false });
  assert.deepEqual(getRgba(original, 64, 22, 24), [0x1a, 0x7a, 0x25, 255]);

  const plains = SKIN_PALETTE_PRESETS.find((p) => p.id === 'plains-robe')!;
  const recolored = recolorSkinRgba(buf, 64, 64, {
    enabled: true,
    presetId: 'plains-robe',
    skinColor: plains.skinColor,
    clothColor: plains.clothColor,
    bootColor: plains.bootColor,
    hairColor: plains.hairColor,
    recolorHair: plains.recolorHair,
  });
  const hair = getRgba(recolored, 64, 10, 2);
  assert.ok(hair[0] < 160, 'hair should darken to chestnut brown when recolorHair is true');
});

test('recolored skin flows cleanly into convertPlayerSkinToVillagerUv nose color', () => {
  const buf = new Uint8ClampedArray(64 * 64 * 4);
  for (let y = 11; y <= 15; y++) {
    for (let x = 9; x <= 14; x++) {
      setRgba(buf, 64, x, y, 0xfb, 0xe4, 0xd5);
    }
  }
  const recolored = recolorSkinRgba(buf, 64, 64, DEFAULT_SKIN_PALETTE);
  const converted = convertPlayerSkinToVillagerUv(recolored, 64);
  const nose = getRgba(converted, 64, 26, 2);
  assert.ok(nose[0] > nose[1] && nose[1] > nose[2], 'villager nose should adopt vanilla warm skin tone');
  assert.ok(Math.abs(nose[0] - 0xbd) < 25, `expected nose red near 189, got ${nose[0]}`);
});
