import JSZip from 'jszip';
import type { GolemFemaleResolution, GolemModConfig } from '../types/golemMod';
import { GOLEM_TEXTURE_META, GOLEM_TEXTURE_URLS } from './golemConfigDefaults';
import { generateGolemModFiles, sanitizeGolemModId } from './golemModGenerator';
import { canvasToBlob, loadImageFromUrl } from './proceduralTextures';
import {
  buildConvertedBabyGolemCanvas,
  buildConvertedFemaleGolemCanvas,
} from './golemUvConverter';
import type { ModZipManifest, ZipEntryGroup, ZipManifestEntry } from './zipExporter';

const textEncoder = new TextEncoder();

function mapGolemGroup(category: string): ZipEntryGroup {
  if (category === 'common' || category === 'mixin' || category === 'client') return 'java';
  if (category === 'docs') return 'docs';
  return 'config';
}

function createGolemIconCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Slate-forest background tile
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#293548';
  ctx.fillRect(8, 8, 112, 112);

  // Subtle emerald border frame
  ctx.fillStyle = '#2e7d5f';
  ctx.fillRect(8, 8, 112, 6);
  ctx.fillRect(8, 114, 112, 6);
  ctx.fillRect(8, 8, 6, 112);
  ctx.fillRect(114, 8, 6, 112);

  // Stylized Iron Golem head silhouette
  ctx.fillStyle = '#d6cfc2';
  ctx.fillRect(32, 32, 64, 68);
  ctx.fillStyle = '#c2b9aa';
  ctx.fillRect(32, 32, 64, 12);
  ctx.fillRect(32, 88, 64, 12);

  // Dark brow & glowing eyes (left blue = baby, right ruby = female blossom accent)
  ctx.fillStyle = '#4a3f35';
  ctx.fillRect(38, 52, 52, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(42, 60, 12, 10);
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(74, 60, 12, 10);

  // Iconic golem nose
  ctx.fillStyle = '#a89d8b';
  ctx.fillRect(58, 68, 12, 24);
  ctx.fillStyle = '#7d7365';
  ctx.fillRect(58, 88, 12, 4);

  // Pixel floral crown accent across forehead
  ctx.fillStyle = '#4d7c0f';
  ctx.fillRect(34, 34, 60, 6);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(38, 28, 10, 10);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(59, 26, 10, 10);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(80, 28, 10, 10);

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

  for (const { key, resize } of variants) {
    const meta = GOLEM_TEXTURE_META[key];
    const url = GOLEM_TEXTURE_URLS[key];
    try {
      const result = await buildVariantTexture(key, url, resize);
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
