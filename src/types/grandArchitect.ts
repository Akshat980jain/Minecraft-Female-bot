export type MonumentCategory =
  | 'castles'
  | 'cathedrals'
  | 'bridges'
  | 'plazas'
  | 'custom';

export type ProjectPhaseStatus =
  | 'PLANNING'
  | 'WAITING_MATERIALS'
  | 'BUILDING'
  | 'PAUSED'
  | 'COMPLETE';

export interface MonumentBlueprintMeta {
  id: string;
  name: string;
  category: Exclude<MonumentCategory, 'custom'>;
  width: number;
  length: number;
  height: number;
  estimatedBlocks: number;
  phases: [string, string, string, string];
  summary: string;
}

export interface GrandArchitectConfig {
  modId: string;
  modName: string;
  packageName: string;
  modVersion: string;
  minecraftVersion: string;
  targetMcVersion: '26.2';
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  javaTarget: '25';

  enableCastles: boolean;
  enableCathedrals: boolean;
  enableBridges: boolean;
  enablePlazas: boolean;
  enableCustomImporter: boolean;

  maxCrewSize: number;
  supplyScanRadius: number;
  blocksPerTick: number;
  maxCustomDimension: number;
  enablePhaseParticles: boolean;
  enableAutoTerrainPrep: boolean;
  enableScaffoldingAndCranes: boolean;
  enableSiteAnchorFlags: boolean;
  enablePhaseRepair: boolean;
}

export const DEFAULT_GRAND_ARCHITECT_CONFIG: GrandArchitectConfig = {
  modId: 'grandarchitect',
  modName: 'Grand Architect',
  packageName: 'com.example.grandarchitect',
  modVersion: '1.0.0',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',

  enableCastles: true,
  enableCathedrals: true,
  enableBridges: true,
  enablePlazas: true,
  enableCustomImporter: true,

  maxCrewSize: 16,
  supplyScanRadius: 24,
  blocksPerTick: 4,
  maxCustomDimension: 64,
  enablePhaseParticles: true,
  enableAutoTerrainPrep: true,
  enableScaffoldingAndCranes: true,
  enableSiteAnchorFlags: true,
  enablePhaseRepair: true,
};

export const MONUMENT_CATEGORIES: { id: MonumentCategory; label: string; shortLabel: string; description: string }[] = [
  { id: 'castles', label: 'Castles & Keeps', shortLabel: 'Castles', description: 'Fortified stone keeps, curtain walls, and gatehouse bastions.' },
  { id: 'cathedrals', label: 'Cathedrals & Halls', shortLabel: 'Cathedrals', description: 'Vaulted cathedrals, guild great halls, and royal archive libraries.' },
  { id: 'bridges', label: 'Bridges & Towers', shortLabel: 'Bridges', description: 'Arched river bridges, stone aqueduct spans, and coastal lighthouses.' },
  { id: 'plazas', label: 'Plazas & Districts', shortLabel: 'Plazas', description: 'Grand market plazas and walled town quarters.' },
  { id: 'custom', label: 'Custom Imports', shortLabel: 'Custom', description: 'Validated JSON blueprints loaded from config/grandarchitect/blueprints.' },
];

export const MONUMENT_BLUEPRINTS: MonumentBlueprintMeta[] = [
  {
    id: 'grandarchitect:stone_keep',
    name: 'Stone Keep',
    category: 'castles',
    width: 29,
    length: 29,
    height: 24,
    estimatedBlocks: 2840,
    phases: ['Clearing & Plinth', 'Curtain Walls & Corner Towers', 'Battlements & Great Roof', 'Hall Floors & Braziers'],
    summary: 'Square four-tower medieval keep with crenelated ramparts and inner vaulted chamber.',
  },
  {
    id: 'grandarchitect:curtain_wall',
    name: 'Curtain Wall Segment',
    category: 'castles',
    width: 18,
    length: 7,
    height: 14,
    estimatedBlocks: 760,
    phases: ['Foundation Trench', 'Ashlar Wall Core', 'Wallwalk & Merlons', 'Torches & Arrow Slits'],
    summary: 'Modular fortified stone wall segment ready to chain around any settlement.',
  },
  {
    id: 'grandarchitect:gatehouse_bastion',
    name: 'Gatehouse Bastion',
    category: 'castles',
    width: 19,
    length: 13,
    height: 16,
    estimatedBlocks: 1390,
    phases: ['Gate Roadbed', 'Twin Flanking Towers', 'Portcullis Arch & Roof', 'Lanterns & Guard Walk'],
    summary: 'Double-tower vaulted town gate with wide carriageway and overlooking parapet.',
  },
  {
    id: 'grandarchitect:grand_cathedral',
    name: 'Grand Cathedral',
    category: 'cathedrals',
    width: 27,
    length: 41,
    height: 30,
    estimatedBlocks: 4120,
    phases: ['Cruciform Foundation', 'Nave Pillars & Rose Windows', 'Steeple & Vaulted Roof', 'Chancel, Pews & Chandeliers'],
    summary: 'Cruciform landmark cathedral with stained-glass clerestory and twin bell spires.',
  },
  {
    id: 'grandarchitect:guild_great_hall',
    name: 'Guild Great Hall',
    category: 'cathedrals',
    width: 23,
    length: 31,
    height: 18,
    estimatedBlocks: 2180,
    phases: ['Stone Base Terrace', 'Timber-Framed Side Walls', 'Gabled Truss Roof', 'Long Tables & Hearth'],
    summary: 'Spacious assembly hall with soaring oak trusses and flanking hearth chimneys.',
  },
  {
    id: 'grandarchitect:royal_archive',
    name: 'Royal Archive Library',
    category: 'cathedrals',
    width: 21,
    length: 21,
    height: 16,
    estimatedBlocks: 1640,
    phases: ['Octagonal Floor Slab', 'Colonnade & Tall Windows', 'Dome Lantern Roof', 'Reading Tables & Lamps'],
    summary: 'Symmetric scholar rotunda built for map walls, lecterns, and grand book stacks.',
  },
  {
    id: 'grandarchitect:arched_bridge',
    name: 'Arched River Bridge',
    category: 'bridges',
    width: 11,
    length: 33,
    height: 12,
    estimatedBlocks: 1120,
    phases: ['Pier Footings', 'Triple Stone Arches', 'Parapet Balustrade', 'Lamp Posts & Paving'],
    summary: 'Three-span stone river crossing wide enough for caravans, horses, and foot traffic.',
  },
  {
    id: 'grandarchitect:stone_aqueduct',
    name: 'Stone Aqueduct Span',
    category: 'bridges',
    width: 9,
    length: 29,
    height: 16,
    estimatedBlocks: 980,
    phases: ['Support Piers', 'Upper Arcade Arches', 'Water Channel Trough', 'Trim & Inspection Walk'],
    summary: 'Monumental two-tier classical aqueduct carrying an elevated water channel.',
  },
  {
    id: 'grandarchitect:coastal_lighthouse',
    name: 'Coastal Lighthouse',
    category: 'bridges',
    width: 13,
    length: 13,
    height: 32,
    estimatedBlocks: 1090,
    phases: ['Breakwater Base', 'Tapered Striped Tower', 'Lantern Gallery & Cupola', 'Beacon & Spiral Stair'],
    summary: 'Tall harbor beacon with wrap-around iron gallery and bright lantern crown.',
  },
  {
    id: 'grandarchitect:market_plaza',
    name: 'Grand Market Plaza',
    category: 'plazas',
    width: 29,
    length: 29,
    height: 12,
    estimatedBlocks: 1580,
    phases: ['Cobble Courtyard & Fountain', 'Corner Stall Pavilions', 'Awnings & Pergolas', 'Fountain Water & Lamps'],
    summary: 'Open square lined with four covered merchant stalls around a tiered stone fountain.',
  },
  {
    id: 'grandarchitect:walled_town_quarter',
    name: 'Walled Town Quarter',
    category: 'plazas',
    width: 33,
    length: 33,
    height: 18,
    estimatedBlocks: 3450,
    phases: ['Perimeter Street Grid', 'Four Corner Townhouses', 'Gable Roofs & Gate Arch', 'Courtyard Well & Lighting'],
    summary: 'Pre-planned multi-house walled district arranged cleanly around a central well.',
  },
];

export interface CustomBlueprintValidationResult {
  valid: boolean;
  error?: string;
  name?: string;
  width?: number;
  length?: number;
  height?: number;
  blockCount?: number;
  paletteSize?: number;
  phaseCount?: number;
}

const VALID_ID_RE = /^[a-z0-9_.-]+:[a-z0-9_./-]+$/;

export function validateCustomBlueprintJson(
  rawJson: string,
  maxDim = 64,
): CustomBlueprintValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { valid: false, error: 'Invalid JSON syntax.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Blueprint root must be a JSON object.' };
  }
  const obj = parsed as Record<string, unknown>;
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : '';
  if (!name) return { valid: false, error: 'Missing required "name" string.' };

  const width = Number(obj.width);
  const length = Number(obj.length);
  const height = Number(obj.height);
  if (![width, length, height].every((n) => Number.isInteger(n) && n >= 1 && n <= maxDim)) {
    return { valid: false, error: `Dimensions width/length/height must be integers between 1 and ${maxDim}.` };
  }

  if (!obj.palette || typeof obj.palette !== 'object' || Array.isArray(obj.palette)) {
    return { valid: false, error: 'Missing "palette" object mapping symbols to block IDs.' };
  }
  const paletteEntries = Object.entries(obj.palette as Record<string, unknown>);
  if (paletteEntries.length === 0) {
    return { valid: false, error: 'Blueprint palette cannot be empty.' };
  }
  for (const [key, value] of paletteEntries) {
    if (typeof value !== 'string' || !VALID_ID_RE.test(value)) {
      return { valid: false, error: `Invalid block ID for palette key "${key}". Use namespace:block format.` };
    }
  }

  if (!Array.isArray(obj.blocks) || obj.blocks.length === 0) {
    return { valid: false, error: 'Missing non-empty "blocks" array.' };
  }
  const paletteKeys = new Set(paletteEntries.map(([k]) => k));
  const phaseSet = new Set<number>();
  for (let i = 0; i < obj.blocks.length; i++) {
    const b = obj.blocks[i] as Record<string, unknown>;
    if (!b || typeof b !== 'object') {
      return { valid: false, error: `Block entry #${i} must be an object.` };
    }
    const bx = Number(b.x);
    const by = Number(b.y);
    const bz = Number(b.z);
    if (![bx, by, bz].every(Number.isInteger)) {
      return { valid: false, error: `Block entry #${i} requires integer x, y, z.` };
    }
    if (bx < 0 || bx >= width || by < 0 || by >= height || bz < 0 || bz >= length) {
      return { valid: false, error: `Block entry #${i} (${bx},${by},${bz}) lies outside ${width}×${length}×${height}.` };
    }
    if (typeof b.key !== 'string' || !paletteKeys.has(b.key)) {
      return { valid: false, error: `Block entry #${i} references unknown palette key "${String(b.key)}".` };
    }
    const phase = b.phase === undefined ? 0 : Number(b.phase);
    if (!Number.isInteger(phase) || phase < 0 || phase > 3) {
      return { valid: false, error: `Block entry #${i} phase must be 0..3.` };
    }
    phaseSet.add(phase);
  }

  return {
    valid: true,
    name,
    width,
    length,
    height,
    blockCount: obj.blocks.length,
    paletteSize: paletteEntries.length,
    phaseCount: Math.max(1, phaseSet.size),
  };
}

export interface PhaseReadinessResult {
  ready: boolean;
  totalNeeded: number;
  totalAvailable: number;
  percent: number;
  missing: { itemId: string; shortage: number }[];
}

export function computePhaseReadiness(
  required: Record<string, number>,
  stocked: Record<string, number>,
): PhaseReadinessResult {
  let totalNeeded = 0;
  let totalAvailable = 0;
  const missing: { itemId: string; shortage: number }[] = [];

  for (const [itemId, needRaw] of Object.entries(required)) {
    const need = Math.max(0, Math.floor(needRaw));
    if (need === 0) continue;
    const have = Math.max(0, Math.floor(stocked[itemId] ?? 0));
    totalNeeded += need;
    totalAvailable += Math.min(need, have);
    if (have < need) {
      missing.push({ itemId, shortage: need - have });
    }
  }

  const percent = totalNeeded === 0 ? 100 : Math.round((totalAvailable / totalNeeded) * 100);
  return {
    ready: missing.length === 0,
    totalNeeded,
    totalAvailable,
    percent,
    missing,
  };
}

export function rotateLocalCoord(
  x: number,
  z: number,
  width: number,
  length: number,
  facing: 'N' | 'E' | 'S' | 'W',
): { rx: number; rz: number } {
  switch (facing) {
    case 'N':
      return { rx: x, rz: z };
    case 'E':
      return { rx: length - 1 - z, rz: x };
    case 'S':
      return { rx: width - 1 - x, rz: length - 1 - z };
    case 'W':
      return { rx: z, rz: width - 1 - x };
  }
}

export function sanitizeGrandArchitectModId(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32) || 'grandarchitect';
}

export function sanitizeGrandArchitectPackage(raw: string): string {
  const parts = raw
    .toLowerCase()
    .split('.')
    .map((p) => p.replace(/[^a-z0-9_]/g, ''))
    .filter(Boolean);
  return parts.length >= 2 ? parts.join('.') : 'com.example.grandarchitect';
}

export function formatStacks(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n < 64) return `${n}`;
  const stacks = Math.floor(n / 64);
  const rem = n % 64;
  const label = stacks === 1 ? 'stack' : 'stacks';
  return rem === 0 ? `${stacks} ${label}` : `${stacks} ${label} + ${rem}`;
}

export const SHARE_CODE_PREFIX = 'GA1:';

function utf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeBlueprintShareCode(
  rawJson: string,
  maxDim = 64,
): { ok: true; code: string } | { ok: false; error: string } {
  const check = validateCustomBlueprintJson(rawJson, maxDim);
  if (!check.valid) {
    return { ok: false, error: check.error ?? 'Invalid blueprint JSON.' };
  }
  const minified = JSON.stringify(JSON.parse(rawJson));
  return { ok: true, code: `${SHARE_CODE_PREFIX}${utf8ToBase64Url(minified)}` };
}

export function decodeBlueprintShareCode(
  rawCode: string,
  maxDim = 64,
): { ok: true; json: string; validation: CustomBlueprintValidationResult } | { ok: false; error: string } {
  const trimmed = rawCode.trim();
  if (!trimmed.startsWith(SHARE_CODE_PREFIX)) {
    return { ok: false, error: `Share code must start with "${SHARE_CODE_PREFIX}".` };
  }
  const payload = trimmed.slice(SHARE_CODE_PREFIX.length);
  if (!payload) {
    return { ok: false, error: 'Share code payload is empty.' };
  }
  let decoded: string;
  try {
    decoded = base64UrlToUtf8(payload);
  } catch {
    return { ok: false, error: 'Share code is corrupted or not valid Base64.' };
  }
  const validation = validateCustomBlueprintJson(decoded, maxDim);
  if (!validation.valid) {
    return { ok: false, error: validation.error ?? 'Decoded blueprint failed validation.' };
  }
  return {
    ok: true,
    json: JSON.stringify(JSON.parse(decoded), null, 2),
    validation,
  };
}
