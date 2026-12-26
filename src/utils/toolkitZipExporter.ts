import JSZip from 'jszip';
import { sanitizeExpansionModId } from '../types/expansionMods';
import type { BuilderKitConfig, TrailKitConfig } from '../types/toolkitMods';
import { generateBuilderKitFiles } from './builderKitGenerator';
import { generateTrailKitFiles } from './trailKitGenerator';
import {
  BUILDER_KIT_TEXTURE_SPECS,
  TRAIL_KIT_TEXTURE_SPECS,
  renderToolkitTextureCanvas,
  type ToolkitTextureSpec,
} from './toolkitTextures';
import type { ModZipManifest, ZipEntryGroup, ZipManifestEntry } from './zipExporter';

const textEncoder = new TextEncoder();

function mapGroup(category: string): ZipEntryGroup {
  if (category === 'docs') return 'docs';
  if (category === 'build' || category === 'config') return 'config';
  return 'java';
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',');
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function appendWrapperEntries(entries: ZipManifestEntry[]): Promise<void> {
  const wrapperFiles: Array<{ path: string; url: string; desc: string; executable?: boolean }> = [
    { path: 'gradlew', url: '/gradle-wrapper/gradlew', desc: 'Unix/Linux Gradle 9.5.0 wrapper script', executable: true },
    { path: 'gradlew.bat', url: '/gradle-wrapper/gradlew.bat', desc: 'Windows Gradle 9.5.0 wrapper script' },
    { path: 'gradle/wrapper/gradle-wrapper.jar', url: '/gradle-wrapper/gradle-wrapper.jar', desc: 'Gradle 9.5.0 wrapper binary JAR' },
  ];
  for (const wf of wrapperFiles) {
    try {
      const res = await fetch(wf.url);
      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      entries.push({
        path: wf.path,
        name: wf.path.split('/').pop() ?? wf.path,
        group: 'config',
        kind: 'binary',
        sizeBytes: buf.byteLength,
        description: wf.desc,
        binaryData: buf,
        executable: wf.executable,
      });
    } catch {
      // Optional in offline/headless previews
    }
  }
}

function appendToolkitTextures(entries: ZipManifestEntry[], specs: ToolkitTextureSpec[]): void {
  if (typeof document === 'undefined') return;
  for (const spec of specs) {
    const canvas = renderToolkitTextureCanvas(spec.id);
    const dataUrl = canvas.toDataURL('image/png');
    const bytes = dataUrlToBytes(dataUrl);
    entries.push({
      path: spec.zipPath,
      name: spec.zipPath.split('/').pop() ?? spec.zipPath,
      group: 'texture',
      kind: 'png',
      sizeBytes: bytes.byteLength,
      description: spec.label,
      blob: new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
        type: 'image/png',
      }),
      previewDataUrl: dataUrl,
    });
  }
}

async function finalizeZipDownload(manifest: ModZipManifest): Promise<{ filename: string; fileCount: number }> {
  const zip = new JSZip();
  for (const entry of manifest.entries) {
    const target = manifest.rootName ? `${manifest.rootName}/${entry.path}` : entry.path;
    if (entry.kind === 'png' && entry.blob) {
      zip.file(target, entry.blob);
    } else if (entry.kind === 'binary' && entry.binaryData) {
      zip.file(target, entry.binaryData, entry.executable ? { unixPermissions: '755' } : undefined);
    } else if (entry.textContent !== undefined) {
      zip.file(target, entry.textContent);
    }
  }
  const blob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = manifest.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { filename: manifest.filename, fileCount: manifest.fileCount };
}

export async function buildBuilderKitZipManifest(config: BuilderKitConfig): Promise<ModZipManifest> {
  const modId = sanitizeExpansionModId(config.modId, 'builderkit');
  const files = generateBuilderKitFiles(config);
  const entries: ZipManifestEntry[] = files.map((f) => ({
    path: f.path,
    name: f.name,
    group: mapGroup(f.category),
    kind: 'text',
    sizeBytes: textEncoder.encode(f.content).byteLength,
    description: f.description,
    textContent: f.content,
  }));
  appendToolkitTextures(entries, BUILDER_KIT_TEXTURE_SPECS);
  await appendWrapperEntries(entries);
  return {
    rootName: `${modId}-${config.minecraftVersion}`,
    filename: `${modId}-${config.minecraftVersion}-fabric.zip`,
    entries,
    totalBytes: entries.reduce((s, e) => s + e.sizeBytes, 0),
    fileCount: entries.length,
    pngCount: entries.filter((e) => e.kind === 'png').length,
    javaCount: entries.filter((e) => e.path.endsWith('.java')).length,
  };
}

export async function buildTrailKitZipManifest(config: TrailKitConfig): Promise<ModZipManifest> {
  const modId = sanitizeExpansionModId(config.modId, 'trailkit');
  const files = generateTrailKitFiles(config);
  const entries: ZipManifestEntry[] = files.map((f) => ({
    path: f.path,
    name: f.name,
    group: mapGroup(f.category),
    kind: 'text',
    sizeBytes: textEncoder.encode(f.content).byteLength,
    description: f.description,
    textContent: f.content,
  }));
  appendToolkitTextures(entries, TRAIL_KIT_TEXTURE_SPECS);
  await appendWrapperEntries(entries);
  return {
    rootName: `${modId}-${config.minecraftVersion}`,
    filename: `${modId}-${config.minecraftVersion}-fabric.zip`,
    entries,
    totalBytes: entries.reduce((s, e) => s + e.sizeBytes, 0),
    fileCount: entries.length,
    pngCount: entries.filter((e) => e.kind === 'png').length,
    javaCount: entries.filter((e) => e.path.endsWith('.java')).length,
  };
}

export async function exportBuilderKitZip(config: BuilderKitConfig) {
  return finalizeZipDownload(await buildBuilderKitZipManifest(config));
}

export async function exportTrailKitZip(config: TrailKitConfig) {
  return finalizeZipDownload(await buildTrailKitZipManifest(config));
}
