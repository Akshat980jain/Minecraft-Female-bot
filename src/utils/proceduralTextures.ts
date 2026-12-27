import type { FemaleSkinPalette, ProfessionOverlay } from '../types/mod';
import { recolorSkinRgba } from './skinRecolor';
import { convertPlayerSkinToVillagerUv } from './uvAnalyzer';

function fillRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/**
 * Generates an authentic procedural 64x64 Vanilla Minecraft Male Villager base texture.
 * Uses exact vanilla Villager box-UV coordinates (no external URLs / zero 404s).
 */
export function createMaleVillagerTextureCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  const skin = '#bd8b72';
  const skinShade = '#a6745b';
  const skinDark = '#8a5d47';
  const skinHighlight = '#cfa087';
  const brow = '#473022';
  const robeBase = '#6d4c33';
  const robeDark = '#563b26';
  const robeLight = '#825c3e';
  const belt = '#3d281a';
  const emerald = '#1ca04f';
  const shoe = '#32261e';

  // Head (8x10x8 at 0,0) -> Top (8,0,8,8), Bottom (16,0,8,8), Sides (0,8,32,10)
  fillRect(ctx, 8, 0, 8, 8, skinHighlight);
  fillRect(ctx, 16, 0, 8, 8, skinDark);
  // Right (0,8), Front (8,8), Left (16,8), Back (24,8)
  fillRect(ctx, 0, 8, 8, 10, skinShade);
  fillRect(ctx, 8, 8, 8, 10, skin);
  fillRect(ctx, 16, 8, 8, 10, skinShade);
  fillRect(ctx, 24, 8, 8, 10, skinDark);
  // Subtle forehead texture
  fillRect(ctx, 9, 9, 6, 1, skinHighlight);
  fillRect(ctx, 8, 16, 8, 2, skinShade);
  // Classic unibrow & green villager eyes on front face (u=8..15, v=8..17)
  fillRect(ctx, 9, 12, 6, 1, brow);
  fillRect(ctx, 9, 13, 2, 1, '#f0f0f0');
  fillRect(ctx, 10, 13, 1, 1, emerald);
  fillRect(ctx, 13, 13, 2, 1, '#f0f0f0');
  fillRect(ctx, 13, 13, 1, 1, emerald);
  // Mouth crease
  fillRect(ctx, 10, 16, 4, 1, skinDark);

  // Nose (2x4x2 at 24,0): Top (26,0), Bottom (28,0), Sides (24,2,8,4)
  fillRect(ctx, 26, 0, 2, 2, skinHighlight);
  fillRect(ctx, 28, 0, 2, 2, skinDark);
  fillRect(ctx, 24, 2, 2, 4, skinShade);
  fillRect(ctx, 26, 2, 2, 4, skin);
  fillRect(ctx, 28, 2, 2, 4, skinShade);
  fillRect(ctx, 30, 2, 2, 4, skinDark);
  fillRect(ctx, 26, 5, 2, 1, skinDark);

  // Legs (4x12x4 at 0,22)
  fillRect(ctx, 4, 22, 8, 4, robeDark);
  fillRect(ctx, 0, 26, 16, 12, robeBase);
  fillRect(ctx, 0, 35, 16, 3, shoe);

  // Body (8x12x6 at 16,20)
  fillRect(ctx, 22, 20, 16, 6, robeDark);
  fillRect(ctx, 16, 26, 28, 12, robeBase);
  fillRect(ctx, 22, 26, 8, 12, robeLight);

  // Outer Robe (8x20x6 at 0,38)
  fillRect(ctx, 6, 38, 16, 6, robeDark);
  fillRect(ctx, 0, 44, 28, 20, robeBase);
  // Subtle folds and highlights
  fillRect(ctx, 2, 44, 2, 18, robeDark);
  fillRect(ctx, 7, 44, 6, 18, robeLight);
  fillRect(ctx, 16, 44, 2, 18, robeDark);
  fillRect(ctx, 22, 44, 4, 18, robeDark);
  // Belt / sash
  fillRect(ctx, 0, 52, 28, 2, belt);
  fillRect(ctx, 9, 52, 2, 2, '#9c9c9c'); // buckle
  // Bottom trim
  fillRect(ctx, 0, 61, 28, 3, robeDark);

  // Folded Arms (4x8x4 at 44,22 and middle bridge 8x4x4 at 40,38)
  fillRect(ctx, 48, 22, 8, 4, robeDark);
  fillRect(ctx, 44, 26, 16, 8, robeBase);
  fillRect(ctx, 44, 32, 16, 2, robeDark);
  // Middle forearms
  fillRect(ctx, 44, 38, 16, 4, robeLight);
  fillRect(ctx, 40, 42, 24, 4, robeBase);
  fillRect(ctx, 44, 42, 8, 4, skinShade); // folded hands
  fillRect(ctx, 46, 43, 4, 2, skin);

  return canvas;
}

/**
 * Generates procedural 64x64 Villager profession overlay texture matching vanilla UVs.
 * Helps demonstrate how overlays layer over a female base texture (and where baked dresses may clip).
 */
export function createProfessionOverlayCanvas(
  profession: ProfessionOverlay,
): HTMLCanvasElement | null {
  if (profession === 'none') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  if (profession === 'farmer') {
    // Straw hat band on hat layer (32,0..64,18)
    fillRect(ctx, 40, 0, 8, 8, '#d9ba57');
    fillRect(ctx, 32, 8, 32, 4, '#c7a440');
    fillRect(ctx, 32, 11, 32, 1, '#a64d36'); // red band
    // Wide straw brim (rendered on dedicated brim mesh in 3D)
    // Apron & tool belt on robe (0,38..28,64)
    fillRect(ctx, 6, 46, 8, 15, '#c4a46a');
    fillRect(ctx, 7, 47, 6, 13, '#d4b87f');
    fillRect(ctx, 0, 51, 28, 2, '#5c3c22');
    fillRect(ctx, 13, 52, 2, 3, '#d9c445'); // golden clasp
  } else if (profession === 'librarian') {
    // Book cap on hat layer
    fillRect(ctx, 40, 0, 8, 8, '#8a2d2d');
    fillRect(ctx, 32, 8, 32, 3, '#6b2020');
    fillRect(ctx, 40, 9, 8, 2, '#e3d5b8'); // pages
    // Spectacles on front face (u=40..48, v=12..15)
    fillRect(ctx, 40, 12, 8, 1, '#d4a644');
    fillRect(ctx, 40, 13, 3, 2, 'rgba(180,225,255,0.45)');
    fillRect(ctx, 45, 13, 3, 2, 'rgba(180,225,255,0.45)');
    fillRect(ctx, 40, 14, 3, 1, '#d4a644');
    fillRect(ctx, 45, 14, 3, 1, '#d4a644');
    // Cream scarf & red apron
    fillRect(ctx, 6, 44, 8, 16, '#8a2d2d');
    fillRect(ctx, 8, 44, 4, 15, '#f0e6d2');
    fillRect(ctx, 0, 52, 28, 2, '#3b2c20');
  } else if (profession === 'blacksmith') {
    // Dark headband + smithing visor
    fillRect(ctx, 32, 10, 32, 2, '#363b42');
    fillRect(ctx, 42, 9, 4, 3, '#7b8794');
    // Heavy leather apron
    fillRect(ctx, 6, 45, 8, 18, '#3f2e24');
    fillRect(ctx, 7, 46, 6, 16, '#523b2f');
    fillRect(ctx, 0, 52, 28, 2, '#292524');
    fillRect(ctx, 6, 46, 2, 3, '#78716c'); // buckle strap
    fillRect(ctx, 12, 46, 2, 3, '#78716c');
  } else if (profession === 'cleric') {
    // Deep purple hood & gold trim
    fillRect(ctx, 40, 0, 8, 8, '#5b2d7a');
    fillRect(ctx, 32, 8, 32, 3, '#492263');
    fillRect(ctx, 32, 10, 32, 1, '#d9a441');
    // Purple stole/apron with gold cross-stripe
    fillRect(ctx, 6, 44, 8, 19, '#5b2d7a');
    fillRect(ctx, 9, 44, 2, 18, '#d9a441');
    fillRect(ctx, 7, 49, 6, 2, '#d9a441');
    fillRect(ctx, 0, 59, 28, 2, '#d9a441');
  }

  return canvas;
}

const imageCache = new Map<string, HTMLImageElement>();

export async function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load texture: ${url}`));
    img.src = url;
  });
}

export function extractRgbaFromImage(img: HTMLImageElement): {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
} {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { rgba: data.data, width: canvas.width, height: canvas.height };
}

export function rgbaToCanvas(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imgData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

export function createRecoloredSkinCanvas(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette?: FemaleSkinPalette,
): { rgba: Uint8ClampedArray; canvas: HTMLCanvasElement; dataUrl: string } {
  const recolored = palette ? recolorSkinRgba(rgba, width, height, palette) : new Uint8ClampedArray(rgba);
  const canvas = rgbaToCanvas(recolored, width, height);
  return { rgba: recolored, canvas, dataUrl: canvas.toDataURL('image/png') };
}

export function createConvertedVillagerDataUrl(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette?: FemaleSkinPalette,
): { dataUrl: string; canvas: HTMLCanvasElement; recoloredSourceCanvas: HTMLCanvasElement } {
  const sourceRgba = palette
    ? recolorSkinRgba(rgba, width, height, palette)
    : rgba;
  const recoloredSourceCanvas = rgbaToCanvas(sourceRgba, width, height);
  const convertedRgba = convertPlayerSkinToVillagerUv(
    sourceRgba,
    width === 64 && height === 64 ? 64 : 64,
  );
  const canvas = rgbaToCanvas(convertedRgba, 64, 64);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    canvas,
    recoloredSourceCanvas,
  };
}

export async function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode PNG blob'));
    }, 'image/png');
  });
}

/**
 * Generates a crisp 64x64 Blockbench-ready Vanilla Villager UV guide PNG.
 * Each box face region matches exact Minecraft villager UV coordinates for direct painting.
 */
export function createBlockbenchVillagerGuideCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  const paintBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    border: string,
  ) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = border;
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
  };

  // Head (8x10x8 at 0,0)
  paintBox(8, 0, 8, 8, 'rgba(244, 194, 159, 0.55)', 'rgba(180, 90, 40, 0.95)'); // top
  paintBox(16, 0, 8, 8, 'rgba(218, 165, 130, 0.55)', 'rgba(150, 75, 35, 0.95)'); // bottom
  paintBox(0, 8, 8, 10, 'rgba(232, 180, 145, 0.55)', 'rgba(165, 82, 38, 0.95)'); // right
  paintBox(8, 8, 8, 10, 'rgba(250, 206, 173, 0.7)', 'rgba(190, 80, 30, 1)'); // front face
  paintBox(16, 8, 8, 10, 'rgba(232, 180, 145, 0.55)', 'rgba(165, 82, 38, 0.95)'); // left
  paintBox(24, 8, 8, 10, 'rgba(214, 162, 128, 0.55)', 'rgba(145, 72, 32, 0.95)'); // back

  // Nose (2x4x2 at 24,0)
  paintBox(24, 0, 8, 6, 'rgba(238, 168, 148, 0.65)', 'rgba(175, 65, 45, 1)');
  // Hat / Rim overlay (32,0)
  paintBox(40, 0, 8, 8, 'rgba(217, 186, 87, 0.3)', 'rgba(145, 118, 28, 0.8)');
  paintBox(32, 8, 32, 10, 'rgba(217, 186, 87, 0.25)', 'rgba(145, 118, 28, 0.75)');

  // Legs (4x12x4 at 0,22)
  paintBox(4, 22, 8, 4, 'rgba(99, 102, 241, 0.45)', 'rgba(67, 56, 202, 0.95)');
  paintBox(0, 26, 16, 12, 'rgba(129, 140, 248, 0.45)', 'rgba(67, 56, 202, 0.95)');

  // Inner Body (8x12x6 at 16,20)
  paintBox(22, 20, 16, 6, 'rgba(22, 163, 74, 0.4)', 'rgba(21, 128, 61, 0.95)');
  paintBox(16, 26, 28, 12, 'rgba(34, 197, 94, 0.4)', 'rgba(21, 128, 61, 0.95)');

  // Folded Arms (4x8x4 at 44,22) and middle bridge (8x4x4 at 40,38)
  paintBox(48, 22, 8, 4, 'rgba(14, 165, 233, 0.45)', 'rgba(3, 105, 161, 0.95)');
  paintBox(44, 26, 16, 8, 'rgba(56, 189, 248, 0.45)', 'rgba(3, 105, 161, 0.95)');
  paintBox(44, 38, 16, 4, 'rgba(56, 189, 248, 0.45)', 'rgba(3, 105, 161, 0.95)');
  paintBox(40, 42, 24, 4, 'rgba(14, 165, 233, 0.45)', 'rgba(3, 105, 161, 0.95)');

  // Outer Robe (8x20x6 at 0,38)
  paintBox(6, 38, 16, 6, 'rgba(16, 185, 129, 0.35)', 'rgba(4, 120, 87, 0.95)');
  paintBox(0, 44, 28, 20, 'rgba(16, 185, 129, 0.35)', 'rgba(4, 120, 87, 0.95)');

  // Subtle eye position guide dots on front face
  ctx.fillStyle = 'rgba(20, 83, 45, 0.95)';
  ctx.fillRect(10, 13, 1, 1);
  ctx.fillRect(13, 13, 1, 1);

  return canvas;
}

/**
 * Composites a 128x128 (or 64x64) villager overlay PNG on top of a complete
 * vanilla villager base canvas so transparent regions (head, nose, legs, shoes)
 * never erase geometry under alphaTest.
 */
export function drawCompositedVillagerOverlay(
  ctx: CanvasRenderingContext2D,
  overlayImg: HTMLImageElement,
  baseCanvas: HTMLCanvasElement,
  size = 128,
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(baseCanvas, 0, 0, size, size);
  ctx.drawImage(overlayImg, 0, 0, size, size);
}

