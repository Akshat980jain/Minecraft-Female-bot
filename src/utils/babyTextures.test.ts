import test from 'node:test';
import assert from 'node:assert/strict';
import { resampleBabyRgbaNearest } from './babyTextures';

test('resampleBabyRgbaNearest downscales crisp high-res blocks without bilinear blur and clamps alpha', () => {
  // Build a 4x4 synthetic texture representing 2x2 pixel blocks (left red opaque, right blue semi-transparent/clear)
  const src = new Uint8ClampedArray(4 * 4 * 4);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const idx = (y * 4 + x) * 4;
      if (x < 2) {
        src[idx] = 220;
        src[idx + 1] = 40;
        src[idx + 2] = 60;
        src[idx + 3] = 255;
      } else if (y < 2) {
        src[idx] = 20;
        src[idx + 1] = 180;
        src[idx + 2] = 80;
        src[idx + 3] = 190; // above 128 threshold -> opaque 255
      } else {
        src[idx] = 255;
        src[idx + 1] = 255;
        src[idx + 2] = 255;
        src[idx + 3] = 64; // below 128 threshold -> fully transparent 0
      }
    }
  }

  const out = resampleBabyRgbaNearest(src, 4, 4, 2);
  assert.equal(out.length, 2 * 2 * 4);

  // (0,0) -> opaque red
  assert.deepEqual(Array.from(out.slice(0, 4)), [220, 40, 60, 255]);
  // (1,0) -> quantized opaque green
  assert.deepEqual(Array.from(out.slice(4, 8)), [20, 180, 80, 255]);
  // (0,1) -> opaque red
  assert.deepEqual(Array.from(out.slice(8, 12)), [220, 40, 60, 255]);
  // (1,1) -> fully cleared transparent pixel
  assert.deepEqual(Array.from(out.slice(12, 16)), [0, 0, 0, 0]);
});

test('resampleBabyRgbaNearest rejects invalid dimensions', () => {
  assert.throws(() => resampleBabyRgbaNearest(new Uint8ClampedArray(4), 0, 64, 64));
  assert.throws(() => resampleBabyRgbaNearest(new Uint8ClampedArray(4), 64, 0, 64));
});
