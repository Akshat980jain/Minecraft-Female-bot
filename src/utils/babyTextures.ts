import { loadImageFromUrl } from './proceduralTextures';
import { BABY_FEMALE_TEXTURE_URL, BABY_MALE_TEXTURE_URL } from './planData';

export const BABY_TEXTURE_SIZE = 64;

export interface BabyTextureOverrides {
  male?: string | null;
  female?: string | null;
}

export interface NormalizedBabyAsset {
  canvas: HTMLCanvasElement;
  dataUrl: string;
  sourceWidth: number;
  sourceHeight: number;
  width: number;
  height: number;
}

/**
 * Pure nearest-neighbor center-pixel downscaler/resampler.
 * Converts high-resolution Minecraft pixel-art sheets (e.g. 2048x2048) to crisp 64x64
 * without bilinear blur, clamping alpha to keep cutout edges sharp.
 */
export function resampleBabyRgbaNearest(
  srcRgba: Uint8ClampedArray | Uint8Array,
  srcWidth: number,
  srcHeight: number,
  targetSize = BABY_TEXTURE_SIZE,
): Uint8ClampedArray {
  if (srcWidth <= 0 || srcHeight <= 0) {
    throw new Error(`Invalid image dimensions (${srcWidth}×${srcHeight}).`);
  }
  const out = new Uint8ClampedArray(targetSize * targetSize * 4);
  const scaleX = srcWidth / targetSize;
  const scaleY = srcHeight / targetSize;

  for (let y = 0; y < targetSize; y++) {
    const sy = Math.min(srcHeight - 1, Math.floor((y + 0.5) * scaleY));
    for (let x = 0; x < targetSize; x++) {
      const sx = Math.min(srcWidth - 1, Math.floor((x + 0.5) * scaleX));
      const sIdx = (sy * srcWidth + sx) * 4;
      const dIdx = (y * targetSize + x) * 4;
      const a = srcRgba[sIdx + 3];
      if (a < 128) {
        out[dIdx] = 0;
        out[dIdx + 1] = 0;
        out[dIdx + 2] = 0;
        out[dIdx + 3] = 0;
      } else {
        out[dIdx] = srcRgba[sIdx];
        out[dIdx + 1] = srcRgba[sIdx + 1];
        out[dIdx + 2] = srcRgba[sIdx + 2];
        out[dIdx + 3] = 255;
      }
    }
  }

  return out;
}

export function resolveBabySourceUrl(
  gender: 'male' | 'female',
  overrides?: BabyTextureOverrides | null,
): string {
  if (gender === 'male') return overrides?.male || BABY_MALE_TEXTURE_URL;
  return overrides?.female || BABY_FEMALE_TEXTURE_URL;
}

const normalizedCache = new Map<string, Promise<NormalizedBabyAsset>>();

/**
 * Loads an image URL/data-URL and normalizes it to a crisp 64x64 RGBA canvas + PNG data URL.
 * Safe to call from 3D views, UV previews, and ZIP exporters (caches in-flight promises by URL).
 */
export function loadNormalizedBabyAsset(
  sourceUrl: string,
  targetSize = BABY_TEXTURE_SIZE,
): Promise<NormalizedBabyAsset> {
  const key = `${targetSize}::${sourceUrl}`;
  const cached = normalizedCache.get(key);
  if (cached) return cached;

  const task = loadImageFromUrl(sourceUrl)
    .then((img) => {
      const srcWidth = img.naturalWidth || img.width;
      const srcHeight = img.naturalHeight || img.height;

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = srcWidth;
      srcCanvas.height = srcHeight;
      const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
      if (!sctx) throw new Error('Unable to read image pixels in canvas context.');
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(img, 0, 0);
      const srcData = sctx.getImageData(0, 0, srcWidth, srcHeight).data;

      const crispRgba = resampleBabyRgbaNearest(srcData, srcWidth, srcHeight, targetSize);

      const outCanvas = document.createElement('canvas');
      outCanvas.width = targetSize;
      outCanvas.height = targetSize;
      const octx = outCanvas.getContext('2d');
      if (!octx) throw new Error('Unable to create normalized 64×64 canvas.');
      octx.putImageData(
        new ImageData(new Uint8ClampedArray(crispRgba), targetSize, targetSize),
        0,
        0,
      );

      return {
        canvas: outCanvas,
        dataUrl: outCanvas.toDataURL('image/png'),
        sourceWidth: srcWidth,
        sourceHeight: srcHeight,
        width: targetSize,
        height: targetSize,
      };
    })
    .catch((err) => {
      normalizedCache.delete(key);
      throw err;
    });

  normalizedCache.set(key, task);
  return task;
}

/**
 * Validates an uploaded PNG File and returns a crisp 64x64 data URL suitable for localStorage.
 */
export async function normalizeUploadedBabyPng(file: File): Promise<NormalizedBabyAsset> {
  if (!file.type.startsWith('image/png') && !file.name.toLowerCase().endsWith('.png')) {
    throw new Error('Please upload a PNG image (.png) for the baby villager texture.');
  }
  const blobUrl = URL.createObjectURL(file);
  try {
    return await loadNormalizedBabyAsset(blobUrl, BABY_TEXTURE_SIZE);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}
