import JSZip from 'jszip';
import type { CharterModConfig, WatchModConfig, WorldModConfig } from '../types/expansionMods';
import { sanitizeExpansionModId } from '../types/expansionMods';
import { generateCharterModFiles } from './charterModGenerator';
import { generateWatchModFiles } from './watchModGenerator';
import { generateWorldModFiles } from './worldModGenerator';
import {
  CHARTER_TEXTURE_SPECS,
  WATCH_TEXTURE_SPECS,
  WORLD_TEXTURE_SPECS,
  renderExpansionTextureDataUrl,
  type ExpansionTextureSpec,
} from './expansionTextures';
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
      // Optional during offline/headless preview
    }
  }
}

async function resolveCustomSkinOverride(
  customSkinUrl?: string | null,
): Promise<{ bytes: Uint8Array; previewDataUrl: string } | null> {
  if (!customSkinUrl) return null;
  if (customSkinUrl.startsWith('data:')) {
    return { bytes: dataUrlToBytes(customSkinUrl), previewDataUrl: customSkinUrl };
  }
  try {
    const res = await fetch(customSkinUrl);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return { bytes, previewDataUrl: `data:image/png;base64,${btoa(bin)}` };
  } catch {
    return null;
  }
}

async function appendTextureEntries(
  entries: ZipManifestEntry[],
  modId: string,
  specs: ExpansionTextureSpec[],
  overrides: Record<string, string | null | undefined> = {},
): Promise<void> {
  const resolved = new Map<string, { bytes: Uint8Array; previewDataUrl: string }>();
  for (const [relPath, url] of Object.entries(overrides)) {
    const res = await resolveCustomSkinOverride(url);
    if (res) resolved.set(relPath, res);
  }
  for (const spec of specs) {
    const override = resolved.get(spec.relPath) ?? null;
    const dataUrl = override ? override.previewDataUrl : renderExpansionTextureDataUrl(spec);
    if (!dataUrl) continue;
    const bytes = override ? override.bytes : dataUrlToBytes(dataUrl);
    const fullPath = `src/main/resources/assets/${modId}/${spec.relPath}`;
    entries.push({
      path: fullPath,
      name: spec.relPath.split('/').pop() ?? spec.relPath,
      group: 'texture',
      kind: 'png',
      sizeBytes: bytes.byteLength,
      description: override ? `${spec.label} (custom uploaded skin)` : spec.label,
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

export async function buildCharterZipManifest(
  config: CharterModConfig,
  customHeraldSkinUrl?: string | null,
): Promise<ModZipManifest> {
  const modId = sanitizeExpansionModId(config.modId, 'villagecharter');
  const files = generateCharterModFiles(config);
  const entries: ZipManifestEntry[] = files.map((f) => ({
    path: f.path,
    name: f.name,
    group: mapGroup(f.category),
    kind: 'text',
    sizeBytes: textEncoder.encode(f.content).byteLength,
    description: f.description,
    textContent: f.content,
  }));
  await appendTextureEntries(entries, modId, CHARTER_TEXTURE_SPECS, {
    'textures/entity/charter_herald.png': customHeraldSkinUrl,
  });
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

export async function buildWorldZipManifest(
  config: WorldModConfig,
  customBarnkeeperSkinUrl?: string | null,
): Promise<ModZipManifest> {
  const modId = sanitizeExpansionModId(config.modId, 'villageworld');
  const files = generateWorldModFiles(config);
  const entries: ZipManifestEntry[] = files.map((f) => ({
    path: f.path,
    name: f.name,
    group: mapGroup(f.category),
    kind: 'text',
    sizeBytes: textEncoder.encode(f.content).byteLength,
    description: f.description,
    textContent: f.content,
  }));
  await appendTextureEntries(entries, modId, WORLD_TEXTURE_SPECS, {
    'textures/entity/barnkeeper.png': customBarnkeeperSkinUrl,
  });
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

export async function buildWatchZipManifest(
  config: WatchModConfig,
  customCaptainSkinUrl?: string | null,
  customInnkeeperSkinUrl?: string | null,
): Promise<ModZipManifest> {
  const modId = sanitizeExpansionModId(config.modId, 'villagewatch');
  const files = generateWatchModFiles(config);
  const entries: ZipManifestEntry[] = files.map((f) => ({
    path: f.path,
    name: f.name,
    group: mapGroup(f.category),
    kind: 'text',
    sizeBytes: textEncoder.encode(f.content).byteLength,
    description: f.description,
    textContent: f.content,
  }));
  await appendTextureEntries(entries, modId, WATCH_TEXTURE_SPECS, {
    'textures/entity/watch_captain.png': customCaptainSkinUrl,
    'textures/entity/innkeeper.png': customInnkeeperSkinUrl,
  });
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

export async function exportCharterModZip(
  config: CharterModConfig,
  customHeraldSkinUrl?: string | null,
) {
  return finalizeZipDownload(await buildCharterZipManifest(config, customHeraldSkinUrl));
}

export async function exportWorldModZip(
  config: WorldModConfig,
  customBarnkeeperSkinUrl?: string | null,
) {
  return finalizeZipDownload(await buildWorldZipManifest(config, customBarnkeeperSkinUrl));
}

export async function exportWatchModZip(
  config: WatchModConfig,
  customCaptainSkinUrl?: string | null,
  customInnkeeperSkinUrl?: string | null,
) {
  return finalizeZipDownload(
    await buildWatchZipManifest(config, customCaptainSkinUrl, customInnkeeperSkinUrl),
  );
}
