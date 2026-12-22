import type { FemaleSkinPalette, SkinPalettePresetId } from '../types/mod';

export interface SkinPalettePreset {
  id: Exclude<SkinPalettePresetId, 'custom'>;
  label: string;
  description: string;
  skinColor: string;
  clothColor: string;
  bootColor: string;
  hairColor: string;
  enabled: boolean;
  recolorHair: boolean;
}

export const SKIN_PALETTE_PRESETS: SkinPalettePreset[] = [
  {
    id: 'vanilla-villager',
    label: 'Vanilla Villager',
    description: 'Matches vanilla villager skin (#bd8b72), brown wool robe (#6d4c33), and leather boots (#3d281a).',
    skinColor: '#bd8b72',
    clothColor: '#6d4c33',
    bootColor: '#3d281a',
    hairColor: '#edcc87',
    enabled: true,
    recolorHair: false,
  },
  {
    id: 'plains-robe',
    label: 'Plains Warm',
    description: 'Slightly warmer brown tunic with chestnut hair to blend into plains villages.',
    skinColor: '#b98569',
    clothColor: '#7a5234',
    bootColor: '#3a271c',
    hairColor: '#6e472b',
    enabled: true,
    recolorHair: true,
  },
  {
    id: 'savanna-terracotta',
    label: 'Savanna',
    description: 'Sunlit terracotta dress and deep espresso trim for savanna biomes.',
    skinColor: '#b37e62',
    clothColor: '#a65434',
    bootColor: '#3b2419',
    hairColor: '#4e3322',
    enabled: true,
    recolorHair: true,
  },
  {
    id: 'taiga-pine',
    label: 'Taiga Wool',
    description: 'Muted pine-brown wool robe with vanilla villager skin tone.',
    skinColor: '#bd8b72',
    clothColor: '#4e5d3a',
    bootColor: '#33261d',
    hairColor: '#d9b87a',
    enabled: true,
    recolorHair: false,
  },
  {
    id: 'original',
    label: 'Original PNG',
    description: 'Leaves your uploaded green dress, pale peach skin, and black boots untouched.',
    skinColor: '#fbe4d5',
    clothColor: '#1a7a25',
    bootColor: '#141414',
    hairColor: '#edcc87',
    enabled: false,
    recolorHair: false,
  },
];

export const DEFAULT_SKIN_PALETTE: FemaleSkinPalette = {
  enabled: true,
  presetId: 'vanilla-villager',
  skinColor: '#bd8b72',
  clothColor: '#6d4c33',
  bootColor: '#3d281a',
  hairColor: '#edcc87',
  recolorHair: false,
};

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [109, 76, 51];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function scaleColorWithShade(
  baseRgb: [number, number, number],
  ratio: number,
): [number, number, number] {
  // Clamp shading ratio so highlights stay crisp and shadows stay rich without blowing out
  const safeRatio = Math.max(0.42, Math.min(1.28, ratio));
  return [
    clampByte(baseRgb[0] * safeRatio),
    clampByte(baseRgb[1] * safeRatio),
    clampByte(baseRgb[2] * safeRatio),
  ];
}

function isFaceEyePixel(x: number, y: number, width: number, height: number): boolean {
  // Standard 64x64 player skin eye strip (u=8..15, v=12..13)
  if (width === 64 && height === 64 && x >= 8 && x <= 15 && y >= 12 && y <= 13) {
    return true;
  }
  return false;
}

/**
 * Luminance-preserving palette classifier & recolorer for 64x64 female base textures.
 * Tailored accurately to the uploaded Female-Base-img_7d7eb709.png palette while also
 * generalizing smoothly to any other green-dress / peach-skin player PNG.
 */
export function recolorSkinRgba(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  palette: FemaleSkinPalette,
): Uint8ClampedArray {
  if (!palette.enabled) {
    return new Uint8ClampedArray(src);
  }

  const out = new Uint8ClampedArray(src);
  const skinTarget = hexToRgb(palette.skinColor);
  const clothTarget = hexToRgb(palette.clothColor);
  const bootTarget = hexToRgb(palette.bootColor);
  const hairTarget = hexToRgb(palette.hairColor);

  // Reference luminances matching Female-Base-img_7d7eb709.png main tones
  // #fbe4d5 luma ≈ 0.914, #1a7a25 luma ≈ 0.431, #edcc87 luma ≈ 0.805
  const refSkinL = 0.93; // Slightly warm-anchored to match vanilla #bd8b72 side-by-side
  const refClothL = 0.43; // #1a7a25
  const refHairL = 0.805; // #edcc87

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = src[idx + 3];
      if (a <= 16) continue;

      const r = src[idx];
      const g = src[idx + 1];
      const b = src[idx + 2];

      // Preserve eye whites, iris, and crisp dark eyelashes on the front face
      if (isFaceEyePixel(x, y, width, height)) {
        const isBrightWhite = r > 235 && g > 235 && b > 235;
        const isEyeDark = r < 40 && g < 40 && b < 40;
        const isEyeIris = g > r + 15 && g > b + 5 && g < 140;
        if (isBrightWhite || isEyeDark || isEyeIris) {
          continue;
        }
      }

      const [h, s, l] = rgbToHsl(r, g, b);
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // 1. Hair (warm golden-blonde hues, e.g. #fef4b3..#cda574) — checked before skin so forehead hair doesn't shift
      const isBlondeHair = h >= 30 && h <= 62 && s >= 0.36 && l >= 0.52;
      if (isBlondeHair) {
        if (palette.recolorHair) {
          const ratio = Math.max(0.68, Math.min(1.22, luma / refHairL));
          const [nr, ng, nb] = scaleColorWithShade(hairTarget, ratio);
          out[idx] = nr;
          out[idx + 1] = ng;
          out[idx + 2] = nb;
        }
        continue;
      }

      // 2. Neutral/dark boots, cuffs, belt base (#000000, #141414, #262626, #363636)
      const isNeutralDark = s <= 0.16 && l <= 0.28;
      if (isNeutralDark) {
        // Keep distinct boot-sole vs cuff highlight shading relative to #141414
        const bootRatio = l < 0.04 ? 0.72 : l < 0.11 ? 1.0 : l < 0.18 ? 1.2 : 1.32;
        const [nr, ng, nb] = scaleColorWithShade(bootTarget, bootRatio);
        out[idx] = nr;
        out[idx + 1] = ng;
        out[idx + 2] = nb;
        continue;
      }

      // 3. Green dress & muted forest belt/trim (#2bba36..#125018 and #5b8663..#050906)
      const isGreenCloth = h >= 85 && h <= 165 && (g >= r + 4 || l <= 0.25);
      if (isGreenCloth) {
        // Map muted desaturated forest belt pixels slightly darker toward boot/leather
        if (s < 0.32 && l < 0.36) {
          const trimRatio = Math.max(0.62, Math.min(1.28, luma / 0.18));
          const [nr, ng, nb] = scaleColorWithShade(bootTarget, trimRatio);
          out[idx] = nr;
          out[idx + 1] = ng;
          out[idx + 2] = nb;
        } else {
          // Preserve crisp dress highlights & fold shadows relative to main #1a7a25
          const clothRatio = Math.max(0.64, Math.min(1.32, luma / refClothL));
          const [nr, ng, nb] = scaleColorWithShade(clothTarget, clothRatio);
          out[idx] = nr;
          out[idx + 1] = ng;
          out[idx + 2] = nb;
        }
        continue;
      }

      // 4. Skin tones (#fbe4d5 base and #ccb4a5 shadow + generalized peach/tan skin)
      const isSkin = r >= g && g >= b - 8 && r - b >= 14 && luma >= 0.45 && (h <= 34 || h >= 340);
      if (isSkin) {
        // Keep exact shade delta between #fbe4d5 (luma ~0.91) and #ccb4a5 (luma ~0.73)
        const skinRatio = Math.max(0.74, Math.min(1.06, luma / refSkinL));
        const [nr, ng, nb] = scaleColorWithShade(skinTarget, skinRatio);
        out[idx] = nr;
        out[idx + 1] = ng;
        out[idx + 2] = nb;
      }
    }
  }

  return out;
}

export function getPalettePresetById(id: SkinPalettePresetId): SkinPalettePreset | undefined {
  return SKIN_PALETTE_PRESETS.find((p) => p.id === id);
}
