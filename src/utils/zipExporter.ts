import JSZip from 'jszip';
import type { ModConfig } from '../types/mod';
import { generateModFiles, sanitizeModId } from './modGenerator';
import {
  canvasToBlob,
  createBlockbenchVillagerGuideCanvas,
  createConvertedVillagerDataUrl,
  createRecoloredSkinCanvas,
  extractRgbaFromImage,
  loadImageFromUrl,
} from './proceduralTextures';
import { BIOME_VARIANT_SPECS, buildBiomePalette } from './biomeVariants';
import {
  createFemaleProfessionOutfitAssets,
  createFemaleVariantAssets,
  createMaleVariantAssets,
  createModIconAsset,
} from './extraTextures';
import {
  loadNormalizedBabyAsset,
  resolveBabySourceUrl,
  type BabyTextureOverrides,
} from './babyTextures';
import { FEMALE_BASE_TEXTURE_URL } from './planData';

export type ZipEntryGroup = 'java' | 'texture' | 'config' | 'docs';

export interface ZipManifestEntry {
  path: string;
  name: string;
  group: ZipEntryGroup;
  kind: 'text' | 'png' | 'binary';
  sizeBytes: number;
  description: string;
  textContent?: string;
  blob?: Blob;
  binaryData?: Uint8Array | ArrayBuffer;
  executable?: boolean;
  previewDataUrl?: string;
  dimensions?: string;
}

export interface ModZipManifest {
  rootName: string;
  filename: string;
  entries: ZipManifestEntry[];
  totalBytes: number;
  fileCount: number;
  pngCount: number;
  javaCount: number;
}

const textEncoder = new TextEncoder();

function mapFileGroup(category: string): ZipEntryGroup {
  if (category === 'common' || category === 'mixin' || category === 'client') return 'java';
  if (category === 'docs') return 'docs';
  return 'config';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Single source of truth used by both the live ZIP Preview Drawer and exportModZip()
 * so every file, PNG sheet, byte size, and folder path matches 1:1.
 */
export async function buildModZipManifest(
  config: ModConfig,
  customTextureUrl?: string | null,
  babyTextureOverrides?: BabyTextureOverrides | null,
): Promise<ModZipManifest> {
  const modId = sanitizeModId(config.modId);
  const rootName = `${modId}-${config.minecraftVersion}`;
  const filename = `${modId}-fabric-${config.minecraftVersion}.zip`;
  const entries: ZipManifestEntry[] = [];

  const files = generateModFiles(config);
  for (const file of files) {
    const sizeBytes = textEncoder.encode(file.content).byteLength;
    entries.push({
      path: file.path,
      name: file.name,
      group: mapFileGroup(file.category),
      kind: 'text',
      sizeBytes,
      description: file.description,
      textContent: file.content,
    });
  }

  // Always bundle the 64x64 Blockbench-ready vanilla villager UV guide PNG
  const guideCanvas = createBlockbenchVillagerGuideCanvas();
  const guideBlob = await canvasToBlob(guideCanvas);
  entries.push({
    path: 'docs/villager-uv-guide-64x64.png',
    name: 'villager-uv-guide-64x64.png',
    group: 'texture',
    kind: 'png',
    sizeBytes: guideBlob.size,
    description: 'Blockbench-ready 64×64 vanilla villager UV painting template.',
    blob: guideBlob,
    previewDataUrl: guideCanvas.toDataURL('image/png'),
    dimensions: '64×64 px',
  });

  // Embed the actual 64x64 base.png texture at the configured Fabric asset path
  const baseDir = `src/client/resources/assets/${modId}/textures/entity/villager/female`;
  const texturePath = `${baseDir}/base.png`;
  const sourceUrl = customTextureUrl || FEMALE_BASE_TEXTURE_URL;

  try {
    const img = await loadImageFromUrl(sourceUrl);
    const { rgba, width, height } = extractRgbaFromImage(img);
    if (config.renderStrategy === 'vanilla_converted') {
      const { canvas, dataUrl } = createConvertedVillagerDataUrl(
        rgba,
        width,
        height,
        config.skinPalette,
      );
      const blob = await canvasToBlob(canvas);
      entries.push({
        path: texturePath,
        name: 'base.png',
        group: 'texture',
        kind: 'png',
        sizeBytes: blob.size,
        description: 'Converted 64×64 classic villager-UV female base skin (fallback texture).',
        blob,
        previewDataUrl: dataUrl,
        dimensions: `${canvas.width}×${canvas.height} px`,
      });
    } else if (config.skinPalette?.enabled) {
      const { canvas } = createRecoloredSkinCanvas(rgba, width, height, config.skinPalette);
      const blob = await canvasToBlob(canvas);
      entries.push({
        path: texturePath,
        name: 'base.png',
        group: 'texture',
        kind: 'png',
        sizeBytes: blob.size,
        description: `Recolored 64×64 female texture (${config.renderStrategy === 'humanoid' ? 'Player-Skin UV' : 'Raw As-Is'}).`,
        blob,
        previewDataUrl: canvas.toDataURL('image/png'),
        dimensions: `${canvas.width}×${canvas.height} px`,
      });
    } else {
      const response = await fetch(sourceUrl);
      const blob = await response.blob();
      entries.push({
        path: texturePath,
        name: 'base.png',
        group: 'texture',
        kind: 'png',
        sizeBytes: blob.size,
        description: 'Original unmodified female base texture PNG.',
        blob,
        previewDataUrl: sourceUrl,
        dimensions: `${width}×${height} px`,
      });
    }

    // Bundle 7 matching biome robe 64x64 sheets when enabled
    if (config.includeBiomeVariants) {
      for (const biome of BIOME_VARIANT_SPECS) {
        const biomePalette = buildBiomePalette(config.skinPalette, biome);
        const result =
          config.renderStrategy === 'vanilla_converted'
            ? createConvertedVillagerDataUrl(rgba, width, height, biomePalette)
            : createRecoloredSkinCanvas(rgba, width, height, biomePalette);
        const blob = await canvasToBlob(result.canvas);
        const previewDataUrl =
          'dataUrl' in result && result.dataUrl
            ? result.dataUrl
            : result.canvas.toDataURL('image/png');
        entries.push({
          path: `${baseDir}/biome/${biome.id}.png`,
          name: `${biome.id}.png`,
          group: 'texture',
          kind: 'png',
          sizeBytes: blob.size,
          description: `${biome.label} biome robe — ${biome.summary} (${biome.clothColor})`,
          blob,
          previewDataUrl,
          dimensions: `${result.canvas.width}×${result.canvas.height} px`,
        });
      }

      const biomeReadme =
        `Matching 64x64 female villager biome robe textures (${config.renderStrategy}):\n` +
        `In-game automatic biome switching: ${config.enableBiomeTextureSwitching ? 'ENABLED' : 'DISABLED'}\n\n` +
        BIOME_VARIANT_SPECS.map(
          (b) => `- ${b.id}.png: ${b.summary} (cloth ${b.clothColor}, skin ${b.skinColor})`,
        ).join('\n') +
        `\n\nGenerated with your current hair setting (${config.skinPalette.recolorHair ? config.skinPalette.hairColor : 'original hair kept'}).\n`;
      entries.push({
        path: `${baseDir}/biome/README.txt`,
        name: 'README.txt',
        group: 'docs',
        kind: 'text',
        sizeBytes: textEncoder.encode(biomeReadme).byteLength,
        description: 'Biome texture sheet palette summary and hair setting notes.',
        textContent: biomeReadme,
      });
    }

    // 4 Female skin variants
    if (config.enableFemaleVariants) {
      const variants = createFemaleVariantAssets(
        rgba,
        width,
        height,
        config.skinPalette,
        config.renderStrategy,
      );
      for (const v of variants) {
        const blob = await canvasToBlob(v.canvas);
        entries.push({
          path: `${baseDir}/variants/${v.id}.png`,
          name: `${v.id}.png`,
          group: 'texture',
          kind: 'png',
          sizeBytes: blob.size,
          description: `${v.label} — ${v.summary}`,
          blob,
          previewDataUrl: v.dataUrl,
          dimensions: `${v.canvas.width}×${v.canvas.height} px`,
        });
      }
    }

    // 3 Male skin variants
    if (config.enableMaleVariants) {
      const maleDir = `src/client/resources/assets/${modId}/textures/entity/villager/male/variants`;
      for (const m of createMaleVariantAssets()) {
        const blob = await canvasToBlob(m.canvas);
        entries.push({
          path: `${maleDir}/${m.id}.png`,
          name: `${m.id}.png`,
          group: 'texture',
          kind: 'png',
          sizeBytes: blob.size,
          description: `${m.label} — ${m.summary}`,
          blob,
          previewDataUrl: m.dataUrl,
          dimensions: `${m.canvas.width}×${m.canvas.height} px`,
        });
      }
    }

    // 5 Custom female profession outfits
    if (config.enableFemaleProfessionOutfits) {
      for (const outfit of createFemaleProfessionOutfitAssets()) {
        const blob = await canvasToBlob(outfit.canvas);
        entries.push({
          path: `${baseDir}/profession/${outfit.id}.png`,
          name: `${outfit.id}.png`,
          group: 'texture',
          kind: 'png',
          sizeBytes: blob.size,
          description: `${outfit.label} — ${outfit.summary}`,
          blob,
          previewDataUrl: outfit.dataUrl,
          dimensions: `${outfit.canvas.width}×${outfit.canvas.height} px`,
        });
      }
    }

    // Crisp 64x64 Boy & Girl baby villager textures (Minecraft 26.2 Tiny Takeover UV)
    if (config.enableBabySkins) {
      const maleBabyUrl = resolveBabySourceUrl('male', babyTextureOverrides);
      const femaleBabyUrl = resolveBabySourceUrl('female', babyTextureOverrides);
      const [maleBaby, femaleBaby] = await Promise.all([
        loadNormalizedBabyAsset(maleBabyUrl, 64),
        loadNormalizedBabyAsset(femaleBabyUrl, 64),
      ]);
      const [maleBabyBlob, femaleBabyBlob] = await Promise.all([
        canvasToBlob(maleBaby.canvas),
        canvasToBlob(femaleBaby.canvas),
      ]);

      entries.push({
        path: `src/client/resources/assets/${modId}/textures/entity/villager/male/baby.png`,
        name: 'baby.png',
        group: 'texture',
        kind: 'png',
        sizeBytes: maleBabyBlob.size,
        description: `Boy baby villager (64×64 crisp Tiny Takeover UV${babyTextureOverrides?.male ? ' · custom upload' : ''}).`,
        blob: maleBabyBlob,
        previewDataUrl: maleBaby.dataUrl,
        dimensions: '64×64 px',
      });
      entries.push({
        path: `${baseDir}/baby.png`,
        name: 'baby.png',
        group: 'texture',
        kind: 'png',
        sizeBytes: femaleBabyBlob.size,
        description: `Girl baby villager (64×64 crisp Tiny Takeover UV${babyTextureOverrides?.female ? ' · custom upload' : ` · downscaled from ${femaleBaby.sourceWidth}×${femaleBaby.sourceHeight}`}).`,
        blob: femaleBabyBlob,
        previewDataUrl: femaleBaby.dataUrl,
        dimensions: '64×64 px',
      });
    }

    // 128x128 Fabric mod icon.png
    if (config.includePublishingAssets) {
      const icon = createModIconAsset(config.skinPalette);
      const blob = await canvasToBlob(icon.canvas);
      entries.push({
        path: `src/main/resources/assets/${modId}/icon.png`,
        name: 'icon.png',
        group: 'texture',
        kind: 'png',
        sizeBytes: blob.size,
        description: icon.summary,
        blob,
        previewDataUrl: icon.dataUrl,
        dimensions: '128×128 px',
      });
    }
  } catch {
    const missingText = `Place your 64x64 base.png at:\n${texturePath}\n`;
    entries.push({
      path: `${texturePath}.MISSING.txt`,
      name: 'base.png.MISSING.txt',
      group: 'docs',
      kind: 'text',
      sizeBytes: textEncoder.encode(missingText).byteLength,
      description: 'Placeholder instruction because the base PNG could not be read in this context.',
      textContent: missingText,
    });
  }

  const totalBytes = entries.reduce((sum, entry) => sum + entry.sizeBytes, 0);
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

export async function exportModZip(
  config: ModConfig,
  customTextureUrl?: string | null,
  babyTextureOverrides?: BabyTextureOverrides | null,
): Promise<{ filename: string; fileCount: number }> {
  const manifest = await buildModZipManifest(config, customTextureUrl, babyTextureOverrides);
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
