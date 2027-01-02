import JSZip from 'jszip';
import type { GolemFemaleResolution, GolemModConfig } from '../types/golemMod';
import { GOLEM_TEXTURE_META, GOLEM_TEXTURE_URLS } from './golemConfigDefaults';
import { generateGolemModFiles, sanitizeGolemModId } from './golemModGenerator';
import { canvasToBlob, loadImageFromUrl } from './proceduralTextures';
import {
  buildConvertedBabyGolemCanvas,
  buildConvertedFemaleGolemCanvas,
} from './golemUvConverter';
import { GOLEM_ORES, createRecoloredGolemCanvas } from './golemVariants';
import { ALL_GOLEM_SPAWN_EGGS, createGolemSpawnEggCanvas } from './golemSpawnEggs';
import {
  GOLEM_ALLOYS,
  GOLEM_COMMAND_BATON_ID,
  buildAlloyBlockRgba,
  buildAlloyIngotRgba,
  buildCommandBatonRgba,
} from './golemAlloysAndJobs';
import type { ModZipManifest, ZipEntryGroup, ZipManifestEntry } from './zipExporter';

const textEncoder = new TextEncoder();

function mapGolemGroup(category: string): ZipEntryGroup {
  if (category === 'common' || category === 'mixin' || category === 'client') return 'java';
  if (category === 'docs') return 'docs';
  return 'config';
}

export function createGolemIconCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Slate-forest beveled frame with corner rivets
  px(0, 0, 128, 128, '#111827');
  px(6, 6, 116, 116, '#233044');
  px(6, 6, 116, 6, '#6ee7b7');
  px(6, 116, 116, 6, '#14533c');
  px(6, 6, 6, 116, '#34d399');
  px(116, 6, 6, 116, '#14533c');
  px(8, 8, 6, 6, '#fef08a'); px(114, 8, 6, 6, '#fef08a');
  px(8, 114, 6, 6, '#d9a441'); px(114, 114, 6, 6, '#d9a441');
  px(12, 12, 104, 104, '#29374d');
  for (let g = 28; g < 112; g += 16) px(12, g, 104, 2, '#2f3f58');

  // Outlined Iron Golem head silhouette
  px(28, 28, 72, 76, '#1f2329');
  px(32, 32, 64, 68, '#d8d2c6');
  px(32, 32, 64, 8, '#ebe6dc');
  px(32, 90, 64, 10, '#aba294');
  // Subtle mossy vine accent along cheek
  px(32, 40, 10, 18, '#4d7c0f');
  px(34, 42, 6, 10, '#65a30d');

  // Dark brow & glowing eyes (left blue = baby, right ruby = female blossom accent)
  px(38, 50, 52, 8, '#362e26');
  px(40, 58, 16, 14, '#1e293b');
  px(42, 60, 12, 10, '#38bdf8');
  px(44, 60, 6, 4, '#bae6fd');
  px(72, 58, 16, 14, '#3b151e');
  px(74, 60, 12, 10, '#f43f5e');
  px(76, 60, 6, 4, '#fecdd3');

  // Iconic golem nose with dark outline
  px(56, 66, 16, 28, '#4a4339');
  px(58, 68, 12, 24, '#b5aa98');
  px(58, 68, 6, 18, '#c9bfb0');
  px(58, 88, 12, 4, '#7d7365');

  // Outlined pixel floral crown across forehead
  px(32, 32, 64, 8, '#2d4a08');
  px(34, 34, 60, 6, '#65a30d');
  px(36, 24, 14, 14, '#3b151e'); px(38, 26, 10, 10, '#fb7185'); px(40, 28, 4, 4, '#ffe4e6');
  px(57, 22, 14, 14, '#451a03'); px(59, 24, 10, 10, '#facc15'); px(61, 26, 4, 4, '#fef9c3');
  px(78, 24, 14, 14, '#3b151e'); px(80, 26, 10, 10, '#fb7185'); px(82, 28, 4, 4, '#ffe4e6');

  return canvas;
}

async function buildVariantTexture(
  key: 'male' | 'female' | 'baby',
  url: string,
  targetSize: GolemFemaleResolution,
): Promise<{ blob: Blob; previewDataUrl: string; dimensions: string }> {
  if (key === 'female') {
    const converted = await buildConvertedFemaleGolemCanvas(url, targetSize);
    const blob = await canvasToBlob(converted.canvas);
    return {
      blob,
      previewDataUrl: converted.dataUrl,
      dimensions: converted.dimensions,
    };
  }
  if (key === 'baby') {
    const converted = await buildConvertedBabyGolemCanvas(url, 1);
    const blob = await canvasToBlob(converted.canvas);
    return {
      blob,
      previewDataUrl: converted.dataUrl,
      dimensions: converted.dimensions,
    };
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch texture ${url}`);
  const blob = await res.blob();
  const img = await loadImageFromUrl(url);
  return {
    blob,
    previewDataUrl: url,
    dimensions: `${img.naturalWidth}×${img.naturalHeight} px`,
  };
}

export async function buildGolemZipManifest(config: GolemModConfig): Promise<ModZipManifest> {
  const modId = sanitizeGolemModId(config.modId);
  const rootName = `${modId}-${config.minecraftVersion}`;
  const filename = `${modId}-fabric-${config.minecraftVersion}.zip`;
  const entries: ZipManifestEntry[] = [];

  const files = generateGolemModFiles(config);
  for (const file of files) {
    entries.push({
      path: file.path,
      name: file.name,
      group: mapGolemGroup(file.category),
      kind: 'text',
      sizeBytes: textEncoder.encode(file.content).byteLength,
      description: file.description,
      textContent: file.content,
    });
  }

  const textureDir = `src/client/resources/assets/${modId}/textures/entity/iron_golem`;

  // Bundle all 3 exact uploaded golem textures (male, female, baby)
  const variants: Array<{
    key: 'male' | 'female' | 'baby';
    resize: GolemFemaleResolution;
  }> = [
    { key: 'male', resize: 'original' },
    { key: 'female', resize: config.femaleTextureExportSize },
    { key: 'baby', resize: 'original' },
  ];

  const baseSources: Partial<Record<'male' | 'female' | 'baby', HTMLImageElement | HTMLCanvasElement>> = {};
  const variantDims: Partial<Record<'male' | 'female' | 'baby', string>> = {};

  for (const { key, resize } of variants) {
    const meta = GOLEM_TEXTURE_META[key];
    const url = GOLEM_TEXTURE_URLS[key];
    try {
      const result = await buildVariantTexture(key, url, resize);
      variantDims[key] = result.dimensions;
      if (key === 'female') {
        const converted = await buildConvertedFemaleGolemCanvas(url, resize);
        baseSources.female = converted.canvas;
      } else if (key === 'baby') {
        const converted = await buildConvertedBabyGolemCanvas(url, 1);
        baseSources.baby = converted.canvas;
      } else {
        baseSources.male = await loadImageFromUrl(url);
      }
      entries.push({
        path: `${textureDir}/${key}.png`,
        name: `${key}.png`,
        group: 'texture',
        kind: 'png',
        sizeBytes: result.blob.size,
        description: `${meta.label} (${meta.sourceFile}) — ${meta.note}`,
        blob: result.blob,
        previewDataUrl: result.previewDataUrl,
        dimensions: result.dimensions,
      });
    } catch {
      const fallbackText = `Place ${meta.sourceFile} at ${textureDir}/${key}.png\n`;
      entries.push({
        path: `${textureDir}/${key}.png.MISSING.txt`,
        name: `${key}.png.MISSING.txt`,
        group: 'docs',
        kind: 'text',
        sizeBytes: textEncoder.encode(fallbackText).byteLength,
        description: `Missing bundled texture notice for ${meta.label}.`,
        textContent: fallbackText,
      });
    }
  }

  // Bundle all 39 ore & alloy variant textures (13 non-iron ores/alloys × male/female/baby)
  // so both the standalone Golem Family ZIP and the combined All-in-One Suite JAR include them!
  const variantDir = `${textureDir}/variants`;
  for (const ore of GOLEM_ORES) {
    if (ore.id === 'iron') continue;
    for (const key of ['male', 'female', 'baby'] as const) {
      const src = baseSources[key];
      if (!src) continue;
      const recolored = createRecoloredGolemCanvas(src, ore.id);
      const blob = await canvasToBlob(recolored);
      entries.push({
        path: `${variantDir}/${ore.id}_${key}.png`,
        name: `${ore.id}_${key}.png`,
        group: 'texture',
        kind: 'png',
        sizeBytes: blob.size,
        description: `${ore.label} ${key} golem texture (${ore.blockLabel}) — synced for in-game & suite compilation.`,
        blob,
        previewDataUrl: recolored.toDataURL('image/png'),
        dimensions: variantDims[key] ?? `${recolored.width}×${recolored.height} px`,
      });
    }
  }

  // Bundle all 210 Ore & Alloy Golem Spawn Egg item textures (70 core + 70 Male + 70 Female, 16×16 pixel PNGs)
  const itemTexDir = `src/main/resources/assets/${modId}/textures/item`;
  const blockTexDir = `src/main/resources/assets/${modId}/textures/block`;
  for (const egg of ALL_GOLEM_SPAWN_EGGS) {
    const eggCanvas = createGolemSpawnEggCanvas(egg.oreId, egg.tier, egg.gender);
    const eggBlob = await canvasToBlob(eggCanvas);
    entries.push({
      path: `${itemTexDir}/${egg.itemId}.png`,
      name: `${egg.itemId}.png`,
      group: 'texture',
      kind: 'png',
      sizeBytes: eggBlob.size,
      description: `${egg.label} (16×16 px item texture).`,
      blob: eggBlob,
      previewDataUrl: eggCanvas.toDataURL('image/png'),
      dimensions: '16×16 px',
    });
  }

  const rgbaToCanvas16 = (rgba: Uint8ClampedArray): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(16, 16);
      img.data.set(rgba);
      ctx.putImageData(img, 0, 0);
    }
    return c;
  };

  for (const alloy of GOLEM_ALLOYS) {
    const ingotCanvas = rgbaToCanvas16(buildAlloyIngotRgba(alloy));
    const ingotBlob = await canvasToBlob(ingotCanvas);
    entries.push({
      path: `${itemTexDir}/${alloy.ingotId}.png`,
      name: `${alloy.ingotId}.png`,
      group: 'texture',
      kind: 'png',
      sizeBytes: ingotBlob.size,
      description: `${alloy.ingotLabel} (16×16 px item texture).`,
      blob: ingotBlob,
      previewDataUrl: ingotCanvas.toDataURL('image/png'),
      dimensions: '16×16 px',
    });

    const blockCanvas = rgbaToCanvas16(buildAlloyBlockRgba(alloy));
    const blockBlob = await canvasToBlob(blockCanvas);
    entries.push({
      path: `${blockTexDir}/${alloy.blockId}.png`,
      name: `${alloy.blockId}.png`,
      group: 'texture',
      kind: 'png',
      sizeBytes: blockBlob.size,
      description: `${alloy.blockLabel} (16×16 px block texture).`,
      blob: blockBlob,
      previewDataUrl: blockCanvas.toDataURL('image/png'),
      dimensions: '16×16 px',
    });
  }

  const batonCanvas = rgbaToCanvas16(buildCommandBatonRgba());
  const batonBlob = await canvasToBlob(batonCanvas);
  entries.push({
    path: `${itemTexDir}/${GOLEM_COMMAND_BATON_ID}.png`,
    name: `${GOLEM_COMMAND_BATON_ID}.png`,
    group: 'texture',
    kind: 'png',
    sizeBytes: batonBlob.size,
    description: 'Golem Command Baton (16×16 px handheld tool texture).',
    blob: batonBlob,
    previewDataUrl: batonCanvas.toDataURL('image/png'),
    dimensions: '16×16 px',
  });

  // Generate 128x128 Fabric mod icon.png
  const iconCanvas = createGolemIconCanvas();
  const iconBlob = await canvasToBlob(iconCanvas);
  entries.push({
    path: `src/main/resources/assets/${modId}/icon.png`,
    name: 'icon.png',
    group: 'texture',
    kind: 'png',
    sizeBytes: iconBlob.size,
    description: '128×128 standalone Golem Family & Builders mod icon.',
    blob: iconBlob,
    previewDataUrl: iconCanvas.toDataURL('image/png'),
    dimensions: '128×128 px',
  });

  const totalBytes = entries.reduce((sum, e) => sum + e.sizeBytes, 0);
  const pngCount = entries.filter((e) => e.kind === 'png').length;
  const javaCount = entries.filter((e) => e.path.endsWith('.java')).length;

  return {
    rootName,
    filename,
    entries,
    totalBytes,
    fileCount: entries.length,
    pngCount,
    javaCount,
  };
}

export async function exportGolemModZip(
  config: GolemModConfig,
): Promise<{ filename: string; fileCount: number }> {
  const manifest = await buildGolemZipManifest(config);
  const zip = new JSZip();
  const rootFolder = zip.folder(manifest.rootName)!;

  for (const entry of manifest.entries) {
    if (entry.kind === 'png' && entry.blob) {
      rootFolder.file(entry.path, entry.blob);
    } else if (entry.textContent !== undefined) {
      rootFolder.file(entry.path, entry.textContent);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = manifest.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { filename: manifest.filename, fileCount: manifest.fileCount };
}
