import JSZip from 'jszip';
import {
  RELATIONS_TEXTURE_SPECS,
  sanitizeRelationsModId,
  type RelationsModConfig,
} from '../types/relationsMod';
import { generateRelationsModFiles } from './relationsModGenerator';
import type { ModZipManifest, ZipManifestEntry } from './zipExporter';

const textEncoder = new TextEncoder();

async function fetchPngBlob(url: string): Promise<Blob | null> {
  if (typeof fetch === 'undefined') return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return blob.size > 0 ? blob : null;
  } catch {
    return null;
  }
}

export async function buildRelationsZipManifest(config: RelationsModConfig): Promise<ModZipManifest> {
  const modId = sanitizeRelationsModId(config.modId);
  const files = generateRelationsModFiles(config);
  const entries: ZipManifestEntry[] = [];

  for (const file of files) {
    const bytes = textEncoder.encode(file.content).byteLength;
    entries.push({
      path: file.path,
      name: file.name,
      group: file.category === 'build' || file.category === 'config' || file.category === 'data' ? 'config' : file.category === 'docs' ? 'docs' : file.path.endsWith('.java') ? 'java' : 'config',
      kind: 'text',
      sizeBytes: bytes,
      description: file.description,
      textContent: file.content,
    });
  }

  for (const spec of RELATIONS_TEXTURE_SPECS) {
    const blob = await fetchPngBlob(spec.url);
    entries.push({
      path: `src/main/resources/assets/${modId}/${spec.relPath}`,
      name: spec.relPath.split('/').pop() ?? spec.relPath,
      group: 'texture',
      kind: 'png',
      sizeBytes: blob ? blob.size : 0,
      description: spec.label,
      blob: blob ?? undefined,
      previewDataUrl: spec.url,
    });
  }

  const totalBytes = entries.reduce((sum, e) => sum + e.sizeBytes, 0);
  const pngCount = entries.filter((e) => e.kind === 'png').length;
  const javaCount = entries.filter((e) => e.path.endsWith('.java')).length;

  return {
    rootName: `${modId}-${config.minecraftVersion}`,
    filename: `${modId}-${config.minecraftVersion}-v${config.modVersion}.zip`,
    entries,
    totalBytes,
    fileCount: entries.length,
    pngCount,
    javaCount,
  };
}

export async function exportRelationsModZip(
  config: RelationsModConfig,
): Promise<{ filename: string; fileCount: number }> {
  const manifest = await buildRelationsZipManifest(config);
  const zip = new JSZip();

  for (const entry of manifest.entries) {
    if (entry.kind === 'png' && entry.blob) {
      zip.file(entry.path, entry.blob);
    } else if (entry.textContent !== undefined) {
      zip.file(entry.path, entry.textContent);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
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
