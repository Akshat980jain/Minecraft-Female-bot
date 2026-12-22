import type { GolemFemaleResolution } from '../types/golemMod';
import { loadImageFromUrl } from './proceduralTextures';

export interface RgbaImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface GolemUvBox {
  key: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Exact vanilla Minecraft IronGolemModel 128×128 UV face boxes. */
export const VANILLA_IRON_GOLEM_UV_BOXES: GolemUvBox[] = [
  // Head (8×10×8 at 0,0)
  { key: 'head_top', label: 'Head Top', x: 8, y: 0, w: 8, h: 8 },
  { key: 'head_bottom', label: 'Head Bottom', x: 16, y: 0, w: 8, h: 8 },
  { key: 'head_right', label: 'Head Right', x: 0, y: 8, w: 8, h: 10 },
  { key: 'head_front', label: 'Head Front', x: 8, y: 8, w: 8, h: 10 },
  { key: 'head_left', label: 'Head Left', x: 16, y: 8, w: 8, h: 10 },
  { key: 'head_back', label: 'Head Back', x: 24, y: 8, w: 8, h: 10 },
  // Nose (2×4×2 at 24,0)
  { key: 'nose_top', label: 'Nose Top', x: 26, y: 0, w: 4, h: 2 },
  { key: 'nose_sides', label: 'Nose Sides', x: 24, y: 2, w: 8, h: 4 },
  // Right Leg (6×16×5 at 37,0)
  { key: 'rleg_top', label: 'Right Leg Top', x: 42, y: 0, w: 12, h: 5 },
  { key: 'rleg_sides', label: 'Right Leg Sides', x: 37, y: 5, w: 22, h: 16 },
  // Left Leg (6×16×5 at 60,0)
  { key: 'lleg_top', label: 'Left Leg Top', x: 65, y: 0, w: 12, h: 5 },
  { key: 'lleg_sides', label: 'Left Leg Sides', x: 60, y: 5, w: 22, h: 16 },
  // Upper Torso / Chest (18×12×11 at 0,40)
  { key: 'chest_top', label: 'Chest Top/Bot', x: 11, y: 40, w: 36, h: 11 },
  { key: 'chest_sides', label: 'Chest Sides', x: 0, y: 51, w: 58, h: 12 },
  // Lower Torso / Waist (9×5×6 at 0,70)
  { key: 'waist_top', label: 'Waist Top/Bot', x: 6, y: 70, w: 18, h: 6 },
  { key: 'waist_sides', label: 'Waist Sides', x: 0, y: 76, w: 30, h: 5 },
  // Right Arm (4×30×6 at 60,21)
  { key: 'rarm_top', label: 'Right Arm Top/Bot', x: 66, y: 21, w: 8, h: 6 },
  { key: 'rarm_sides', label: 'Right Arm Sides', x: 60, y: 27, w: 20, h: 30 },
  // Left Arm (4×30×6 at 60,58)
  { key: 'larm_top', label: 'Left Arm Top/Bot', x: 66, y: 58, w: 8, h: 6 },
  { key: 'larm_sides', label: 'Left Arm Sides', x: 60, y: 64, w: 20, h: 30 },
];

export interface FemaleConvertOptions {
  /** Output integer scale factor relative to 128×128 (1 = 128px, 2 = 256px, 4 = 512px). */
  scale?: 1 | 2 | 4;
  /** Boosts flower crown, ruby eyes, eyelashes, blush, and blossom vines so they read clearly in-game. */
  enhanceFeatures?: boolean;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function setPx(
  img: RgbaImage,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): void {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const idx = (y * img.width + x) * 4;
  img.data[idx] = clampByte(r);
  img.data[idx + 1] = clampByte(g);
  img.data[idx + 2] = clampByte(b);
  img.data[idx + 3] = clampByte(a);
}

function blendPx(
  img: RgbaImage,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
): void {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const idx = (y * img.width + x) * 4;
  const inv = 1 - alpha;
  img.data[idx] = clampByte(img.data[idx] * inv + r * alpha);
  img.data[idx + 1] = clampByte(img.data[idx + 1] * inv + g * alpha);
  img.data[idx + 2] = clampByte(img.data[idx + 2] * inv + b * alpha);
  img.data[idx + 3] = 255;
}

function fillRectRgba(
  img: RgbaImage,
  x0: number,
  y0: number,
  w: number,
  h: number,
  r: number,
  g: number,
  b: number,
): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      setPx(img, x, y, r, g, b, 255);
    }
  }
}

/** Nearest-neighbor/area-safe resample from normalized 128/64 source rect onto destination rect, enforcing opaque alpha. */
function copyRectOpaque(
  src: RgbaImage,
  srcUnit: number,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dst: RgbaImage,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  fallback: [number, number, number] = [226, 214, 206],
): void {
  const sFactorX = src.width / srcUnit;
  const sFactorY = src.height / srcUnit;

  for (let oy = 0; oy < dh; oy++) {
    const v = (oy + 0.5) / dh;
    const srcPy = Math.min(src.height - 1, Math.max(0, Math.floor((sy + v * sh) * sFactorY)));
    for (let ox = 0; ox < dw; ox++) {
      const u = (ox + 0.5) / dw;
      const srcPx = Math.min(src.width - 1, Math.max(0, Math.floor((sx + u * sw) * sFactorX)));
      const si = (srcPy * src.width + srcPx) * 4;
      const a = src.data[si + 3];
      if (a > 24) {
        setPx(dst, dx + ox, dy + oy, src.data[si], src.data[si + 1], src.data[si + 2], 255);
      } else {
        setPx(dst, dx + ox, dy + oy, fallback[0], fallback[1], fallback[2], 255);
      }
    }
  }
}

/** Gently boosts saturation & clarity of vines, pink/yellow blossoms, and ruby accents without turning stone neon. */
function boostBotanicalAndFloralTone(img: RgbaImage, x0: number, y0: number, w: number, h: number): void {
  for (let y = y0; y < y0 + h; y++) {
    if (y < 0 || y >= img.height) continue;
    for (let x = x0; x < x0 + w; x++) {
      if (x < 0 || x >= img.width) continue;
      const i = (y * img.width + x) * 4;
      if (img.data[i + 3] < 20) continue;
      let r = img.data[i];
      let g = img.data[i + 1];
      let b = img.data[i + 2];

      const isGreenVine = g > r + 18 && g > b + 18 && g > 85;
      const isYellowFlower = r > 195 && g > 155 && b < 115 && r - b > 80;
      const isPinkBlossom = r > 195 && r - g > 36 && r - b > 26 && g < 180;
      const isRuby = r > 115 && g < 80 && b < 80 && r - g > 45;

      if (isGreenVine) {
        r = r * 0.8;
        g = Math.min(255, g * 1.1 + 8);
        b = b * 0.72;
      } else if (isYellowFlower) {
        r = Math.min(255, r * 1.05 + 8);
        g = Math.min(255, g * 1.02 + 4);
        b = b * 0.58;
      } else if (isPinkBlossom) {
        r = Math.min(255, r * 1.06 + 10);
        g = g * 0.84;
        b = Math.min(255, b * 0.94 + 4);
      } else if (isRuby) {
        r = Math.min(255, r * 1.2 + 24);
        g = g * 0.65;
        b = b * 0.72;
      } else {
        // Calm warm-ivory tone on stone plates so crown, eyes, blush, and floral vines pop cleanly
        const avg = (r + g + b) / 3;
        r = Math.min(255, r * 0.82 + avg * 0.18 + 3);
        g = Math.min(255, g * 0.84 + avg * 0.16 + 1);
        b = Math.min(255, b * 0.85 + avg * 0.15);
      }

      img.data[i] = clampByte(r);
      img.data[i + 1] = clampByte(g);
      img.data[i + 2] = clampByte(b);
      img.data[i + 3] = 255;
    }
  }
}

/** Paints crisp, unmistakable flower crown, ruby eyes, lashes, blush, and blossom accents in scaled vanilla coords. */
function paintProminentFemaleFeatures(dst: RgbaImage, s: number): void {
  const px = (vx: number, vy: number, r: number, g: number, b: number, w = 1, h = 1) =>
    fillRectRgba(dst, vx * s, vy * s, w * s, h * s, r, g, b);

  // Soft ivory-blossom hair framing around the head (wrap sides & back cleanly)
  for (let side of [
    { x: 0, w: 8 },
    { x: 16, w: 8 },
    { x: 24, w: 8 },
  ]) {
    // Upper vine crown wrapping smoothly around head sides & back
    for (let dx = 0; dx < side.w; dx++) {
      const gx = side.x + dx;
      // Dark leaf vine base at y=8..9
      if ((dx + 1) % 2 === 0) {
        px(gx, 8, 56, 138, 52);
        px(gx, 9, 76, 168, 62);
      } else {
        px(gx, 8, 76, 168, 62);
      }
    }
  }
  // Distinct blossoms wrapping around right, left, and back of head
  const drawFlower = (vx: number, vy: number, petal: [number, number, number], center: [number, number, number]) => {
    px(vx, vy, petal[0], petal[1], petal[2]);
    if (s >= 2) {
      // Crisp sub-pixel blossom center & petals at 256×256+
      const cx = vx * s;
      const cy = vy * s;
      fillRectRgba(dst, cx, cy, s, s, petal[0], petal[1], petal[2]);
      fillRectRgba(dst, cx + Math.floor(s / 2), cy + Math.floor(s / 2), Math.max(1, s - 1), Math.max(1, s - 1), center[0], center[1], center[2]);
    }
  };

  // Side & back flowers
  drawFlower(2, 8, [255, 112, 148], [255, 224, 92]);
  drawFlower(5, 9, [255, 214, 72], [255, 142, 66]);
  drawFlower(18, 8, [255, 112, 148], [255, 224, 92]);
  drawFlower(21, 9, [255, 214, 72], [255, 142, 66]);
  drawFlower(26, 8, [255, 112, 148], [255, 224, 92]);
  drawFlower(29, 8, [255, 214, 72], [255, 142, 66]);

  // --- Head Front (8..15, 8..17): Prominent Flower Crown, Bangs, Ruby Eyes & Blush ---
  // Clean warm-ivory face base on lower portion so features never look muddy
  for (let y = 10; y <= 17; y++) {
    for (let x = 8; x <= 15; x++) {
      blendPx(dst, x * s, y * s, 239, 226, 217, 0.22);
    }
  }

  // Lush emerald vine wreath across forehead (y = 8..9)
  px(8, 8, 52, 134, 48, 8, 1);
  px(9, 9, 72, 166, 62, 6, 1);
  px(8, 9, 246, 240, 235, 1, 1); // soft white side bangs
  px(15, 9, 246, 240, 235, 1, 1);

  // Prominent pink & golden flower crown across the front forehead
  drawFlower(8, 8, [255, 102, 142], [255, 228, 96]);
  drawFlower(10, 8, [255, 218, 74], [255, 126, 126]);
  drawFlower(12, 8, [255, 94, 136], [255, 230, 102]);
  drawFlower(14, 8, [255, 218, 74], [255, 138, 92]);
  drawFlower(11, 9, [255, 148, 174], [255, 236, 122]);
  drawFlower(13, 9, [255, 118, 152], [255, 232, 112]);

  // Soft white hair bangs framing forehead center & temples (y = 10..11)
  px(8, 10, 248, 243, 239, 1, 4);
  px(15, 10, 248, 243, 239, 1, 4);
  px(11, 10, 248, 243, 239, 2, 1);

  // Expressive ruby-rose eyes with crisp dark lashes & white sparkle highlights
  // Left eye (viewer left: x=9..10, y=12..13)
  px(9, 11, 56, 36, 36, 2, 1);   // dark curved upper lash
  px(8, 12, 46, 28, 30, 1, 1);   // winged outer lash
  px(9, 12, 34, 18, 22, 1, 2);   // deep iris/pupil outer
  px(10, 12, 206, 46, 78, 1, 2); // luminous ruby iris
  px(9, 12, 255, 252, 252, 1, 1); // sparkle glint (keeps top pixel bright)
  if (s >= 2) {
    // Finer iris gradient at 256×256+
    fillRectRgba(dst, 9 * s, 12 * s, s, s, 255, 250, 250);
    fillRectRgba(dst, 9 * s, 12 * s + 1, s, s, 42, 20, 26);
    fillRectRgba(dst, 9 * s, 13 * s, s, s, 184, 34, 68);
    fillRectRgba(dst, 10 * s, 12 * s, s, s * 2, 222, 48, 84);
    fillRectRgba(dst, 10 * s, 12 * s, Math.max(1, Math.floor(s / 2)), Math.max(1, Math.floor(s / 2)), 255, 255, 255);
  }

  // Right eye (viewer right: x=13..14, y=12..13)
  px(13, 11, 56, 36, 36, 2, 1);  // dark curved upper lash
  px(15, 12, 46, 28, 30, 1, 1);  // winged outer lash
  px(13, 12, 206, 46, 78, 1, 2); // luminous ruby iris
  px(14, 12, 34, 18, 22, 1, 2);  // deep iris/pupil outer
  px(13, 12, 255, 252, 252, 1, 1); // sparkle glint
  if (s >= 2) {
    fillRectRgba(dst, 13 * s, 12 * s, s, s * 2, 222, 48, 84);
    fillRectRgba(dst, 14 * s, 12 * s, s, s, 255, 250, 250);
    fillRectRgba(dst, 14 * s, 12 * s + 1, s, s, 42, 20, 26);
    fillRectRgba(dst, 14 * s, 13 * s, s, s, 184, 34, 68);
    fillRectRgba(dst, 13 * s, 12 * s, Math.max(1, Math.floor(s / 2)), Math.max(1, Math.floor(s / 2)), 255, 255, 255);
  }

  // Rosy cheek blush right below the eyes (y = 14)
  px(8, 14, 245, 148, 152, 2, 1);
  px(14, 14, 245, 148, 152, 2, 1);

  // Clean gentle ivory-rose nose (2×4×2 at UV 24,0)
  fillRectRgba(dst, 24 * s, 0, 8 * s, 6 * s, 224, 206, 196);
  fillRectRgba(dst, 26 * s, 0, 2 * s, 2 * s, 236, 222, 214);
  fillRectRgba(dst, 26 * s, 5 * s, 2 * s, 1 * s, 232, 168, 168); // soft blush nose tip

  // Matching rose-blossom anklets on Right Leg (42..47, 17..19) and Left Leg (65..70, 17..19)
  px(42, 18, 62, 148, 56, 6, 1);
  px(43, 18, 255, 114, 152);
  px(46, 18, 255, 220, 78);
  px(65, 18, 62, 148, 56, 6, 1);
  px(66, 18, 255, 220, 78);
  px(69, 18, 255, 114, 152);

  // Chest front subtle rose blossom brooch / collar accents (chest front x=11..28, y=51..62)
  drawFlower(14, 52, [255, 108, 148], [255, 228, 92]);
  drawFlower(25, 52, [255, 218, 76], [255, 128, 116]);
  drawFlower(19, 55, [255, 98, 138], [255, 232, 102]);
  drawFlower(20, 56, [255, 216, 72], [255, 118, 148]);
}

/**
 * Converts the uploaded hybrid Blockbench female golem sheet (final_female_golem_1d01dd30.png)
 * into a 100% vanilla-Minecraft IronGolemModel UV sheet with zero transparent holes.
 */
export function convertFemaleGolemToVanillaUv(
  src: RgbaImage,
  options: FemaleConvertOptions = {},
): RgbaImage {
  const s = options.scale ?? 2;
  const enhance = options.enhanceFeatures ?? true;
  const w = 128 * s;
  const h = 128 * s;
  const dst: RgbaImage = {
    data: new Uint8ClampedArray(w * h * 4),
    width: w,
    height: h,
  };

  const c = (
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ) => copyRectOpaque(src, 128, sx, sy, sw, sh, dst, dx * s, dy * s, dw * s, dh * s);

  // Head (16×16×16 source -> vanilla 8×10×8 at 0,0)
  c(16, 0, 16, 16, 8, 0, 8, 8);   // Top
  c(32, 0, 16, 16, 16, 0, 8, 8);  // Bottom
  c(0, 16, 16, 16, 0, 8, 8, 10);  // Right
  c(16, 16, 16, 16, 8, 8, 8, 10); // Front
  c(32, 16, 16, 16, 16, 8, 8, 10); // Left
  c(48, 16, 16, 16, 24, 8, 8, 10); // Back

  // Nose base (warm ivory stone from source face)
  c(22, 26, 4, 4, 24, 0, 8, 6);

  // Chest / Upper Torso (exact 100% opaque vanilla coordinates 0,40)
  c(11, 40, 18, 11, 11, 40, 18, 11); // Top
  c(29, 40, 18, 11, 29, 40, 18, 11); // Bottom
  c(0, 51, 58, 12, 0, 51, 58, 12);   // Sides (R, F, L, B)

  // Waist / Lower Torso (exact 100% opaque vanilla coordinates 0,70)
  c(6, 70, 9, 6, 6, 70, 9, 6);   // Top
  c(15, 70, 9, 6, 15, 70, 9, 6); // Bottom
  c(0, 76, 30, 5, 0, 76, 30, 5); // Sides

  // Right Arm (vanilla 4×30×6 at 60,21) — mapped from 100% opaque floral arm strips
  c(66, 58, 4, 6, 66, 21, 4, 6);   // Top
  c(70, 58, 4, 6, 70, 21, 4, 6);   // Bottom
  c(88, 64, 6, 30, 60, 27, 6, 30); // Right
  c(94, 64, 4, 30, 66, 27, 4, 30); // Front (pink+yellow flower vines!)
  c(98, 64, 6, 30, 70, 27, 6, 30); // Left
  c(104, 64, 4, 30, 76, 27, 4, 30); // Back

  // Left Arm (vanilla 4×30×6 at 60,58) — mapped from 100% opaque lush pink+yellow floral strip
  c(94, 58, 4, 6, 66, 58, 4, 6);   // Top
  c(98, 58, 4, 6, 70, 58, 4, 6);   // Bottom
  c(88, 64, 6, 30, 60, 64, 6, 30); // Right
  c(94, 64, 4, 30, 66, 64, 4, 30); // Front (pink+yellow flower vines!)
  c(98, 64, 6, 30, 70, 64, 6, 30); // Left
  c(104, 64, 4, 30, 76, 64, 4, 30); // Back

  // Right Leg (source 8×24×8 at 32,96 -> vanilla 6×16×5 at 37,0)
  c(40, 96, 8, 8, 42, 0, 6, 5);    // Top
  c(48, 96, 8, 8, 48, 0, 6, 5);    // Bottom
  c(32, 104, 8, 24, 37, 5, 5, 16); // Right
  c(40, 104, 8, 24, 42, 5, 6, 16); // Front
  c(48, 104, 8, 24, 48, 5, 5, 16); // Left
  c(56, 104, 8, 24, 53, 5, 6, 16); // Back

  // Left Leg (source 8×24×8 at 64,96 -> vanilla 6×16×5 at 60,0)
  c(72, 96, 8, 8, 65, 0, 6, 5);    // Top
  c(80, 96, 8, 8, 71, 0, 6, 5);    // Bottom
  c(64, 104, 8, 24, 60, 5, 5, 16); // Right
  c(72, 104, 8, 24, 65, 5, 6, 16); // Front
  c(80, 104, 8, 24, 71, 5, 5, 16); // Left
  c(88, 104, 8, 24, 76, 5, 6, 16); // Back

  if (enhance) {
    boostBotanicalAndFloralTone(dst, 0, 0, w, h);
    paintProminentFemaleFeatures(dst, s);
  }

  return dst;
}

/**
 * Converts the uploaded 64×64 Player-UV Baby Iron Golem sheet (Baby_iron_golem_9783a9c1.png)
 * into a 100% vanilla-Minecraft IronGolemModel 128×128 UV sheet with zero transparent holes.
 */
export function convertBabyGolemToVanillaUv(src: RgbaImage, scale: 1 | 2 = 1): RgbaImage {
  const w = 128 * scale;
  const h = 128 * scale;
  const dst: RgbaImage = {
    data: new Uint8ClampedArray(w * h * 4),
    width: w,
    height: h,
  };

  const c = (
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ) => copyRectOpaque(src, 64, sx, sy, sw, sh, dst, dx * scale, dy * scale, dw * scale, dh * scale);

  // Head (64×64 player head 8×8×8 at 0,0 -> vanilla 8×10×8 at 0,0)
  c(8, 0, 8, 8, 8, 0, 8, 8);    // Top
  c(16, 0, 8, 8, 16, 0, 8, 8);  // Bottom
  c(0, 8, 8, 8, 0, 8, 8, 10);   // Right
  c(8, 8, 8, 8, 8, 8, 8, 10);   // Front (bright blue eyes!)
  c(16, 8, 8, 8, 16, 8, 8, 10); // Left
  c(24, 8, 8, 8, 24, 8, 8, 10); // Back

  // Nose from the baby's brown nose swatch at (43, 13)
  c(42, 12, 4, 4, 24, 0, 8, 6);

  // Chest (player body 8×12×4 at 16,16 -> vanilla 18×12×11 at 0,40)
  c(20, 16, 8, 4, 11, 40, 18, 11); // Top
  c(28, 16, 8, 4, 29, 40, 18, 11); // Bottom
  c(16, 20, 4, 12, 0, 51, 11, 12); // Right
  c(20, 20, 8, 12, 11, 51, 18, 12); // Front
  c(28, 20, 4, 12, 29, 51, 11, 12); // Left
  c(32, 20, 8, 12, 40, 51, 18, 12); // Back

  // Waist (lower band of baby body -> vanilla 9×5×6 at 0,70)
  c(20, 28, 8, 4, 6, 70, 9, 6);
  c(28, 28, 8, 4, 15, 70, 9, 6);
  c(16, 27, 4, 5, 0, 76, 6, 5);
  c(20, 27, 8, 5, 6, 76, 9, 5);
  c(28, 27, 4, 5, 15, 76, 6, 5);
  c(32, 27, 8, 5, 21, 76, 9, 5);

  // Right Arm (player right arm 4×12×4 at 0,16 -> vanilla 4×30×6 at 60,21)
  c(4, 16, 4, 4, 66, 21, 4, 6);
  c(8, 16, 4, 4, 70, 21, 4, 6);
  c(0, 20, 4, 12, 60, 27, 6, 30);
  c(4, 20, 4, 12, 66, 27, 4, 30);
  c(8, 20, 4, 12, 70, 27, 6, 30);
  c(12, 20, 4, 12, 76, 27, 4, 30);

  // Left Arm (player left arm 4×12×4 at 40,16 -> vanilla 4×30×6 at 60,58)
  c(44, 16, 4, 4, 66, 58, 4, 6);
  c(48, 16, 4, 4, 70, 58, 4, 6);
  c(40, 20, 4, 12, 60, 64, 6, 30);
  c(44, 20, 4, 12, 66, 64, 4, 30);
  c(48, 20, 4, 12, 70, 64, 6, 30);
  c(52, 20, 4, 12, 76, 64, 4, 30);

  // Right Leg (player right leg 4×12×4 at 16,48 -> vanilla 6×16×5 at 37,0)
  c(20, 48, 4, 4, 42, 0, 6, 5);
  c(24, 48, 4, 4, 48, 0, 6, 5);
  c(16, 52, 4, 12, 37, 5, 5, 16);
  c(20, 52, 4, 12, 42, 5, 6, 16);
  c(24, 52, 4, 12, 48, 5, 5, 16);
  c(28, 52, 4, 12, 53, 5, 6, 16);

  // Left Leg (player left leg 4×12×4 at 32,48 -> vanilla 6×16×5 at 60,0)
  c(36, 48, 4, 4, 65, 0, 6, 5);
  c(40, 48, 4, 4, 71, 0, 6, 5);
  c(32, 52, 4, 12, 60, 5, 5, 16);
  c(36, 52, 4, 12, 65, 5, 6, 16);
  c(40, 52, 4, 12, 71, 5, 5, 16);
  c(44, 52, 4, 12, 76, 5, 6, 16);

  // Sharpen Baby Iron Golem's signature brown brow & bright teal-cyan eyes (#00919f / #00a8ba)
  // so they stay crisp beside the vanilla 2×4×2 nose in both Studio and Minecraft.
  const bpx = (vx: number, vy: number, r: number, g: number, b: number, bw = 1, bh = 1) =>
    fillRectRgba(dst, vx * scale, vy * scale, bw * scale, bh * scale, r, g, b);

  // Gentle baby brow line (y = 11)
  bpx(8, 11, 89, 68, 54, 8, 1);
  // Left eye (viewer left: x=9..10, y=12..13) — dark pupil + bright cyan outer iris
  bpx(9, 12, 20, 22, 26, 2, 1);
  bpx(9, 13, 0, 168, 186, 1, 1);
  bpx(10, 13, 18, 22, 28, 1, 1);
  // Right eye (viewer right: x=13..14, y=12..13)
  bpx(13, 12, 20, 22, 26, 2, 1);
  bpx(13, 13, 18, 22, 28, 1, 1);
  bpx(14, 13, 0, 168, 186, 1, 1);

  return dst;
}

/** Verifies opaque coverage inside every vanilla IronGolemModel UV box (0..100%). */
export function validateVanillaGolemUv(img: RgbaImage): {
  allOpaque: boolean;
  minPct: number;
  parts: Array<{ key: string; label: string; opaquePct: number }>;
} {
  const sx = img.width / 128;
  const sy = img.height / 128;
  const parts = VANILLA_IRON_GOLEM_UV_BOXES.map((box) => {
    let op = 0;
    let tot = 0;
    const x0 = Math.floor(box.x * sx);
    const y0 = Math.floor(box.y * sy);
    const x1 = Math.floor((box.x + box.w) * sx);
    const y1 = Math.floor((box.y + box.h) * sy);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        tot++;
        if (img.data[(y * img.width + x) * 4 + 3] >= 250) op++;
      }
    }
    const opaquePct = tot > 0 ? Math.round((op / tot) * 100) : 0;
    return { key: box.key, label: box.label, opaquePct };
  });
  const minPct = parts.reduce((m, p) => Math.min(m, p.opaquePct), 100);
  return { allOpaque: minPct === 100, minPct, parts };
}

export function resolveFemaleScale(size: GolemFemaleResolution): 1 | 2 | 4 {
  if (size === '128') return 1;
  if (size === '512' || size === 'original') return 4;
  return 2; // crisp 256×256 default
}

function imageToRgba(img: HTMLImageElement): RgbaImage {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { data: id.data, width: canvas.width, height: canvas.height };
}

function rgbaToCanvas(img: RgbaImage): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  const clamped = new Uint8ClampedArray(img.data);
  ctx.putImageData(new ImageData(clamped, img.width, img.height), 0, 0);
  return canvas;
}

export async function buildConvertedFemaleGolemCanvas(
  url: string,
  targetSize: GolemFemaleResolution = '256',
): Promise<{ canvas: HTMLCanvasElement; dataUrl: string; dimensions: string }> {
  const img = await loadImageFromUrl(url);
  const srcRgba = imageToRgba(img);
  const scale = resolveFemaleScale(targetSize);
  const converted = convertFemaleGolemToVanillaUv(srcRgba, { scale, enhanceFeatures: true });
  const canvas = rgbaToCanvas(converted);
  return {
    canvas,
    dataUrl: canvas.toDataURL('image/png'),
    dimensions: `${converted.width}×${converted.height} px (vanilla UV fixed)`,
  };
}

export async function buildConvertedBabyGolemCanvas(
  url: string,
  scale: 1 | 2 = 1,
): Promise<{ canvas: HTMLCanvasElement; dataUrl: string; dimensions: string }> {
  const img = await loadImageFromUrl(url);
  const srcRgba = imageToRgba(img);
  const converted = convertBabyGolemToVanillaUv(srcRgba, scale);
  const canvas = rgbaToCanvas(converted);
  return {
    canvas,
    dataUrl: canvas.toDataURL('image/png'),
    dimensions: `${converted.width}×${converted.height} px (vanilla UV fixed)`,
  };
}
