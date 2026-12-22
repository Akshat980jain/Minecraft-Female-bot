import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTextureUv, convertPlayerSkinToVillagerUv } from './uvAnalyzer';

function fillBox(
  buf: Uint8ClampedArray,
  w: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rgba: [number, number, number, number],
) {
  for (let y = y1; y < y2; y++) {
    for (let x = x1; x < x2; x++) {
      const i = (y * w + x) * 4;
      buf[i] = rgba[0];
      buf[i + 1] = rgba[1];
      buf[i + 2] = rgba[2];
      buf[i + 3] = rgba[3];
    }
  }
}

test('analyzeTextureUv detects 64x64 player skin layout accurately', () => {
  const buf = new Uint8ClampedArray(64 * 64 * 4);
  // Populate player skin regions
  fillBox(buf, 64, 8, 0, 24, 8, [220, 180, 140, 255]);
  fillBox(buf, 64, 0, 8, 32, 16, [220, 180, 140, 255]);
  fillBox(buf, 64, 0, 16, 56, 32, [40, 120, 60, 255]);
  fillBox(buf, 64, 16, 48, 32, 64, [30, 30, 30, 255]); // player left leg
  fillBox(buf, 64, 32, 48, 48, 64, [210, 170, 130, 255]); // player left arm

  const res = analyzeTextureUv(buf, 64, 64);
  assert.equal(res.detectedLayout, 'player-skin-64x64');
});

test('convertPlayerSkinToVillagerUv produces valid villager UV regions including nose and robe', () => {
  const src = new Uint8ClampedArray(64 * 64 * 4);
  fillBox(src, 64, 8, 0, 24, 8, [230, 195, 130, 255]);
  fillBox(src, 64, 0, 8, 32, 16, [225, 185, 155, 255]);
  fillBox(src, 64, 16, 16, 40, 32, [28, 124, 52, 255]);
  fillBox(src, 64, 0, 16, 16, 32, [35, 30, 28, 255]);
  fillBox(src, 64, 40, 16, 56, 32, [225, 185, 155, 255]);

  const dst = convertPlayerSkinToVillagerUv(src, 64);
  const res = analyzeTextureUv(dst, 64, 64);
  assert.equal(res.detectedLayout, 'villager-64x64');

  const nose = res.regions.find((r) => r.key === 'v_nose')!;
  assert.ok(nose.opaquePixels > 20, 'nose region should be synthesized');
  const robe = res.regions.find((r) => r.key === 'v_robe')!;
  assert.ok(robe.opaquePixels > 200, 'outer robe region should be populated');
});

test('analyzeTextureUv flags non-64x64 texture dimensions', () => {
  const buf = new Uint8ClampedArray(32 * 32 * 4);
  const res = analyzeTextureUv(buf, 32, 32);
  assert.equal(res.detectedLayout, 'invalid-size');
});
