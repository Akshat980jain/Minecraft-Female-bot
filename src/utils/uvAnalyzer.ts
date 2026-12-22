import type { RegionCoverage, UvAnalysisResult } from '../types/mod';

interface RegionDef {
  key: string;
  label: string;
  layout: 'player' | 'villager';
  x: number;
  y: number;
  w: number;
  h: number;
}

export const PLAYER_UV_REGIONS: RegionDef[] = [
  { key: 'p_head', label: 'Head (8×8×8)', layout: 'player', x: 0, y: 0, w: 32, h: 16 },
  { key: 'p_hat', label: 'Hat Layer', layout: 'player', x: 32, y: 0, w: 32, h: 16 },
  { key: 'p_rleg', label: 'Right Leg (4×12×4)', layout: 'player', x: 0, y: 16, w: 16, h: 16 },
  { key: 'p_body', label: 'Torso (8×12×4)', layout: 'player', x: 16, y: 16, w: 24, h: 16 },
  { key: 'p_rarm', label: 'Right Arm (4×12×4)', layout: 'player', x: 40, y: 16, w: 16, h: 16 },
  { key: 'p_lleg', label: 'Left Leg (4×12×4)', layout: 'player', x: 16, y: 48, w: 16, h: 16 },
  { key: 'p_larm', label: 'Left Arm (4×12×4)', layout: 'player', x: 32, y: 48, w: 16, h: 16 },
];

export const VILLAGER_UV_REGIONS: RegionDef[] = [
  { key: 'v_head', label: 'Head (8×10×8)', layout: 'villager', x: 0, y: 0, w: 32, h: 18 },
  { key: 'v_nose', label: 'Nose (2×4×2)', layout: 'villager', x: 24, y: 0, w: 8, h: 8 },
  { key: 'v_hat', label: 'Hat / Rim', layout: 'villager', x: 32, y: 0, w: 32, h: 18 },
  { key: 'v_legs', label: 'Legs (4×12×4)', layout: 'villager', x: 0, y: 22, w: 16, h: 16 },
  { key: 'v_body', label: 'Torso (8×12×6)', layout: 'villager', x: 16, y: 20, w: 28, h: 18 },
  { key: 'v_arms', label: 'Folded Arms', layout: 'villager', x: 40, y: 22, w: 20, h: 16 },
  { key: 'v_robe', label: 'Outer Robe (8×20×6)', layout: 'villager', x: 0, y: 38, w: 36, h: 20 },
];

function measureRegion(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  region: RegionDef,
): RegionCoverage {
  let opaque = 0;
  let total = 0;
  const maxX = Math.min(width, region.x + region.w);
  const maxY = Math.min(height, region.y + region.h);

  for (let y = region.y; y < maxY; y++) {
    for (let x = region.x; x < maxX; x++) {
      total++;
      const alpha = rgba[(y * width + x) * 4 + 3];
      if (alpha > 16) opaque++;
    }
  }

  const coveragePct = total > 0 ? Math.round((opaque / total) * 1000) / 10 : 0;
  const status: RegionCoverage['status'] =
    opaque === 0 ? 'empty' : coveragePct >= 65 ? 'populated' : 'partial';

  return {
    ...region,
    opaquePixels: opaque,
    totalPixels: total,
    coveragePct,
    status,
  };
}

export function analyzeTextureUv(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): UvAnalysisResult {
  let totalOpaquePixels = 0;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] > 16) totalOpaquePixels++;
  }

  const playerRegions = PLAYER_UV_REGIONS.map((r) => measureRegion(rgba, width, height, r));
  const villagerRegions = VILLAGER_UV_REGIONS.map((r) => measureRegion(rgba, width, height, r));
  const allRegions = [...playerRegions, ...villagerRegions];

  if (width !== 64 || height !== 64) {
    return {
      width,
      height,
      detectedLayout: 'invalid-size',
      confidenceLabel: 'Non-standard dimensions',
      totalOpaquePixels,
      hasBakedClothing: false,
      regions: allRegions,
      summary: `Texture is ${width}×${height} px. Vanilla villager and modern player textures must be exactly 64×64 px.`,
    };
  }

  const getCov = (key: string) => allRegions.find((r) => r.key === key)?.coveragePct ?? 0;

  const leftLegPlayer = getCov('p_lleg');
  const leftArmPlayer = getCov('p_larm');
  const robeEmptyRow = measureRegion(rgba, width, height, {
    key: 'robe_gap',
    label: 'Robe Top Gap',
    layout: 'villager',
    x: 0,
    y: 38,
    w: 28,
    h: 8,
  }).coveragePct;
  const noseCov = getCov('v_nose');
  const rightArmEdge = measureRegion(rgba, width, height, {
    key: 'p_arm_gap',
    label: 'Right Arm Upper',
    layout: 'player',
    x: 44,
    y: 16,
    w: 8,
    h: 4,
  }).coveragePct;

  const isPlayerSkin =
    leftLegPlayer > 70 &&
    leftArmPlayer > 70 &&
    robeEmptyRow < 5 &&
    noseCov < 5 &&
    rightArmEdge > 70;

  const isVillagerSkin =
    robeEmptyRow > 40 &&
    noseCov > 40 &&
    getCov('v_body') > 65;

  // Detect baked clothing by measuring color variance across torso/legs
  const torsoColors = new Set<string>();
  for (let y = 20; y < 32; y++) {
    for (let x = 16; x < 36; x++) {
      const idx = (y * width + x) * 4;
      if (rgba[idx + 3] > 128) {
        torsoColors.add(`${rgba[idx] >> 4},${rgba[idx + 1] >> 4},${rgba[idx + 2] >> 4}`);
      }
    }
  }
  const hasBakedClothing = torsoColors.size >= 4;

  if (isPlayerSkin) {
    return {
      width,
      height,
      detectedLayout: 'player-skin-64x64',
      confidenceLabel: 'Confirmed Player Skin UV (64×64)',
      totalOpaquePixels,
      hasBakedClothing,
      regions: allRegions,
      summary:
        'This PNG uses standard Minecraft Player Skin UVs (left arm at 32,48 and left leg at 16,48, with empty robe rows 32–47 and empty villager nose region 24,0–32,8). Placing it directly on the vanilla Villager model will scramble the face, torso, and robe.',
    };
  }

  if (isVillagerSkin) {
    return {
      width,
      height,
      detectedLayout: 'villager-64x64',
      confidenceLabel: 'Confirmed Villager UV (64×64)',
      totalOpaquePixels,
      hasBakedClothing,
      regions: allRegions,
      summary:
        'This PNG matches the vanilla Minecraft Villager UV map (populated nose at 24,0 and outer robe at 0,38). It can be used directly with VillagerRenderer.',
    };
  }

  return {
    width,
    height,
    detectedLayout: 'ambiguous',
    confidenceLabel: 'Mixed or custom UV layout',
    totalOpaquePixels,
    hasBakedClothing,
    regions: allRegions,
    summary:
      'The populated pixels do not strictly match either the standard 64×64 Player Skin layout or the vanilla Villager layout. Inspect the overlay boxes carefully before exporting.',
  };
}

function getPixel(
  src: Uint8ClampedArray,
  w: number,
  x: number,
  y: number,
): [number, number, number, number] {
  const cx = Math.max(0, Math.min(w - 1, x));
  const cy = Math.max(0, Math.min(w - 1, y));
  const i = (cy * w + cx) * 4;
  return [src[i], src[i + 1], src[i + 2], src[i + 3]];
}

function setPixel(
  dst: Uint8ClampedArray,
  w: number,
  x: number,
  y: number,
  rgba: [number, number, number, number],
) {
  if (x < 0 || x >= w || y < 0 || y >= w) return;
  const i = (y * w + x) * 4;
  dst[i] = rgba[0];
  dst[i + 1] = rgba[1];
  dst[i + 2] = rgba[2];
  dst[i + 3] = rgba[3];
}

function blitRectScaled(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  size: number,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  for (let y = 0; y < dh; y++) {
    const sampleY = sy + Math.floor((y * sh) / Math.max(1, dh));
    for (let x = 0; x < dw; x++) {
      const sampleX = sx + Math.floor((x * sw) / Math.max(1, dw));
      const p = getPixel(src, size, sampleX, sampleY);
      if (p[3] > 0) setPixel(dst, size, dx + x, dy + y, p);
    }
  }
}

function sampleSkinTone(src: Uint8ClampedArray, size: number): [number, number, number, number] {
  // Sample warm peach/skin pixels on player front face (x=9..14, y=12..15), filtering out dark eyes/hair
  const candidates: [number, number, number][] = [];
  for (let y = 11; y <= 15; y++) {
    for (let x = 9; x <= 14; x++) {
      const p = getPixel(src, size, x, y);
      if (p[3] < 200) continue;
      const [r, g, b] = p;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      // Skin tends to have R >= G >= B and moderate-to-high luminance
      if (luma > 135 && r >= g && g >= b - 10 && r - b >= 12) {
        candidates.push([r, g, b]);
      }
    }
  }
  if (candidates.length === 0) return [236, 200, 178, 255];
  // Sort by warmth/brightness and take median to avoid eye whites or shadows
  candidates.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  const mid = candidates[Math.floor(candidates.length * 0.55)];
  return [mid[0], mid[1], mid[2], 255];
}

function darken(
  c: [number, number, number, number],
  factor: number,
): [number, number, number, number] {
  return [
    Math.max(0, Math.min(255, Math.round(c[0] * factor))),
    Math.max(0, Math.min(255, Math.round(c[1] * factor))),
    Math.max(0, Math.min(255, Math.round(c[2] * factor))),
    c[3],
  ];
}

/**
 * Converts a 64x64 Minecraft Player Skin RGBA buffer into a valid 64x64 Vanilla Villager UV texture.
 * Works purely on byte arrays so it is 100% deterministic and unit-testable in Node.
 */
export function convertPlayerSkinToVillagerUv(
  src: Uint8ClampedArray,
  size = 64,
): Uint8ClampedArray {
  const dst = new Uint8ClampedArray(size * size * 4);
  if (size !== 64) return dst;

  // 1. Head (Player 8x8x8 at 0,0 -> Villager 8x10x8 at 0,0)
  blitRectScaled(src, dst, size, 8, 0, 8, 8, 8, 0, 8, 8);
  blitRectScaled(src, dst, size, 16, 0, 8, 8, 16, 0, 8, 8);
  blitRectScaled(src, dst, size, 0, 8, 32, 8, 0, 8, 32, 10);

  // 2. Nose (Villager 2x4x2 at u=24, v=0) — synthesized cleanly from face skin tone
  const skin = sampleSkinTone(src, size);
  const noseShade = darken(skin, 0.91);
  const noseDark = darken(skin, 0.80);
  blitFill(dst, size, 26, 0, 2, 2, skin);
  blitFill(dst, size, 28, 0, 2, 2, noseDark);
  blitFill(dst, size, 24, 2, 2, 4, noseShade);
  blitFill(dst, size, 26, 2, 2, 4, skin);
  blitFill(dst, size, 28, 2, 2, 4, noseShade);
  blitFill(dst, size, 30, 2, 2, 4, noseDark);

  // 3. Body (Player 8x12x4 at 16,16 -> Villager inner torso 8x12x6 at 16,20)
  blitRectScaled(src, dst, size, 20, 16, 8, 4, 22, 20, 8, 6);
  blitRectScaled(src, dst, size, 28, 16, 8, 4, 30, 20, 8, 6);
  blitRectScaled(src, dst, size, 16, 20, 4, 12, 16, 26, 6, 12);
  blitRectScaled(src, dst, size, 20, 20, 8, 12, 22, 26, 8, 12);
  blitRectScaled(src, dst, size, 28, 20, 4, 12, 30, 26, 6, 12);
  blitRectScaled(src, dst, size, 32, 20, 8, 12, 36, 26, 8, 12);

  // 4. Legs (Player right leg 4x12x4 at 0,16 -> Villager legs 4x12x4 at 0,22)
  blitRectScaled(src, dst, size, 4, 16, 8, 4, 4, 22, 8, 4);
  blitRectScaled(src, dst, size, 0, 20, 16, 12, 0, 26, 16, 12);

  // 5. Outer Robe / Dress Skirt (Player torso -> Villager robe 8x20x6 at 0,38)
  blitRectScaled(src, dst, size, 20, 16, 8, 4, 6, 38, 8, 6);
  blitRectScaled(src, dst, size, 28, 16, 8, 4, 14, 38, 8, 6);
  // Upper 12px from torso
  blitRectScaled(src, dst, size, 16, 20, 4, 12, 0, 44, 6, 12);
  blitRectScaled(src, dst, size, 20, 20, 8, 12, 6, 44, 8, 12);
  blitRectScaled(src, dst, size, 28, 20, 4, 12, 14, 44, 6, 12);
  blitRectScaled(src, dst, size, 32, 20, 8, 12, 20, 44, 8, 12);
  // Lower skirt extension cleanly from upper leg/dress skirt band (Player right leg y=20..26, no blonde hair bleed)
  blitRectScaled(src, dst, size, 0, 20, 4, 6, 0, 56, 6, 8);
  blitRectScaled(src, dst, size, 4, 20, 4, 6, 6, 56, 8, 8);
  blitRectScaled(src, dst, size, 8, 20, 4, 6, 14, 56, 6, 8);
  blitRectScaled(src, dst, size, 12, 20, 4, 6, 20, 56, 8, 8);

  // 6. Folded Arms (Villager arms 4x8x4 at 44,22 and middle bridge 8x4x4 at 40,38)
  blitRectScaled(src, dst, size, 44, 16, 8, 4, 48, 22, 8, 4);
  blitRectScaled(src, dst, size, 40, 20, 16, 8, 44, 26, 16, 8);
  // Crossed middle forearm bridge (40,38) — use torso sleeve color + skin hands
  blitRectScaled(src, dst, size, 44, 16, 8, 4, 44, 38, 16, 4);
  blitRectScaled(src, dst, size, 40, 24, 16, 4, 40, 42, 24, 4);

  return dst;
}

function blitFill(
  dst: Uint8ClampedArray,
  size: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  color: [number, number, number, number],
) {
  for (let y = dy; y < dy + dh; y++) {
    for (let x = dx; x < dx + dw; x++) {
      setPixel(dst, size, x, y, color);
    }
  }
}

export function buildConversionMappingSummary() {
  return [
    { source: 'Head (0,0 – 32,16)', dest: 'Villager Head (0,0 – 32,18)', method: 'Stretch height 8 → 10 px, keep top/bottom caps' },
    { source: 'Cheek Skin Tone (10,13)', dest: 'Villager Nose (24,0 – 32,8)', method: 'Synthesize shaded 2×4×2 nose box' },
    { source: 'Torso (16,16 – 40,32)', dest: 'Inner Body (16,20 – 44,38)', method: 'Expand depth 4 → 6 px across sides' },
    { source: 'Right Leg (0,16 – 16,32)', dest: 'Villager Legs (0,22 – 16,38)', method: 'Direct offset (+6 px Y)' },
    { source: 'Torso + Hem (16,20 – 40,32)', dest: 'Outer Robe (0,38 – 28,64)', method: 'Extend skirt 12 → 20 px height' },
    { source: 'Right Arm (40,16 – 56,32)', dest: 'Folded Arms (44,22 & 40,38)', method: 'Map sleeve & forearm bridge' },
  ];
}
