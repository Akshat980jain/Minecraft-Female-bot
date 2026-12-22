import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  convertBabyGolemToVanillaUv,
  convertFemaleGolemToVanillaUv,
  type RgbaImage,
  validateVanillaGolemUv,
} from './golemUvConverter';

function decodePngFile(filePath: string): RgbaImage {
  const buf = fs.readFileSync(filePath);
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat: Buffer[] = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const chunk = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      colorType = chunk[9];
    } else if (type === 'IDAT') {
      idat.push(chunk);
    }
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const stride = width * bpp;
  const out = new Uint8ClampedArray(width * height * 4);
  const prev = Buffer.alloc(stride);
  let i = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[i++];
    const row = Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? row[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = raw[i++];
      if (filter === 1) v = (v + a) & 255;
      else if (filter === 2) v = (v + b) & 255;
      else if (filter === 3) v = (v + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
      row[x] = v;
    }
    row.copy(prev);
    for (let x = 0; x < width; x++) {
      const oi = (y * width + x) * 4;
      if (colorType === 6) {
        out[oi] = row[x * 4];
        out[oi + 1] = row[x * 4 + 1];
        out[oi + 2] = row[x * 4 + 2];
        out[oi + 3] = row[x * 4 + 3];
      } else {
        out[oi] = row[x * 3];
        out[oi + 1] = row[x * 3 + 1];
        out[oi + 2] = row[x * 3 + 2];
        out[oi + 3] = 255;
      }
    }
  }
  return { data: out, width, height };
}

test('convertFemaleGolemToVanillaUv produces 100% opaque vanilla IronGolemModel UVs with prominent crown & ruby eyes', () => {
  const src = decodePngFile('public/assets/aistudio/final_female_golem_1d01dd30.png');
  const converted = convertFemaleGolemToVanillaUv(src, { scale: 2, enhanceFeatures: true });
  assert.equal(converted.width, 256);
  assert.equal(converted.height, 256);

  const report = validateVanillaGolemUv(converted);
  assert.equal(report.allOpaque, true, `Expected 100% opaque UV boxes, got min ${report.minPct}%`);

  // Verify flower crown pink/yellow pixels exist across head front forehead (y=16..19, x=16..31)
  let crownAccentPixels = 0;
  for (let y = 16; y < 20; y++) {
    for (let x = 16; x < 32; x++) {
      const i = (y * converted.width + x) * 4;
      const r = converted.data[i];
      const g = converted.data[i + 1];
      const b = converted.data[i + 2];
      if ((r > 230 && g < 155) || (r > 230 && g > 200 && b < 130)) crownAccentPixels++;
    }
  }
  assert.ok(crownAccentPixels >= 16, `Expected prominent flower crown pixels, found ${crownAccentPixels}`);

  // Verify ruby eye pixels exist on head front (y=24..27, x=18..29)
  let rubyEyePixels = 0;
  for (let y = 24; y < 28; y++) {
    for (let x = 18; x < 30; x++) {
      const i = (y * converted.width + x) * 4;
      const r = converted.data[i];
      const g = converted.data[i + 1];
      const b = converted.data[i + 2];
      if (r > 170 && g < 75 && b < 110) rubyEyePixels++;
    }
  }
  assert.ok(rubyEyePixels >= 8, `Expected crisp ruby eye pixels, found ${rubyEyePixels}`);
});

test('convertBabyGolemToVanillaUv produces 100% opaque vanilla IronGolemModel UVs from 64x64 player skin', () => {
  const src = decodePngFile('public/assets/aistudio/Baby_iron_golem_9783a9c1.png');
  const converted = convertBabyGolemToVanillaUv(src, 1);
  assert.equal(converted.width, 128);
  assert.equal(converted.height, 128);

  const report = validateVanillaGolemUv(converted);
  assert.equal(report.allOpaque, true, `Expected 100% opaque baby UV boxes, got min ${report.minPct}%`);
});
