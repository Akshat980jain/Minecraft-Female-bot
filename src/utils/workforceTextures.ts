import { SPECIALIST_SPECS, type SpecialistSpec } from '../types/workforceMod';

export interface WorkforceTextureSpec {
  id: string;
  label: string;
  kind: 'workstation_top' | 'workstation_side' | 'villager' | 'item' | 'icon';
  relPath: string;
  size: number;
  specialistId?: string;
}

export const WORKFORCE_TEXTURE_SPECS: WorkforceTextureSpec[] = [
  { id: 'icon', label: 'Mod Icon (64×64)', kind: 'icon', relPath: 'icon.png', size: 64 },
  {
    id: 'workforce_codex',
    label: 'Workforce Codex Book',
    kind: 'item',
    relPath: 'textures/item/workforce_codex.png',
    size: 16,
  },
  ...SPECIALIST_SPECS.flatMap((s): WorkforceTextureSpec[] => [
    {
      id: `ws_${s.workstationId}_top`,
      label: `${s.workstationName} (Top)`,
      kind: 'workstation_top',
      relPath: `textures/block/${s.workstationId}_top.png`,
      size: 16,
      specialistId: s.id,
    },
    {
      id: `ws_${s.workstationId}_side`,
      label: `${s.workstationName} (Side)`,
      kind: 'workstation_side',
      relPath: `textures/block/${s.workstationId}_side.png`,
      size: 16,
      specialistId: s.id,
    },
    {
      id: `villager_${s.id}`,
      label: `${s.name} (Robe Overlay)`,
      kind: 'villager',
      relPath: `textures/entity/villager/profession/${s.id}.png`,
      size: 64,
      specialistId: s.id,
    },
  ]),
];

/* ─────────────────────────── Deterministic Pixel-Art Helpers ─────────────────────────── */

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v + delta)));
  return `rgb(${clamp(r)},${clamp(g)},${clamp(b)})`;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, col: string, w = 1, h = 1) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, w = 1, h = 1, alpha = 0.3) {
  ctx.fillStyle = `rgba(10,8,6,${alpha})`;
  ctx.fillRect(x, y, w, h);
}

function glint(ctx: CanvasRenderingContext2D, x: number, y: number, w = 1, h = 1, alpha = 0.3) {
  ctx.fillStyle = `rgba(255,250,235,${alpha})`;
  ctx.fillRect(x, y, w, h);
}

function pick<T>(arr: readonly T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

/* Authentic Minecraft material palettes matching mcPixelTextures.ts */
const OAK = ['#9b703d', '#ab7f49', '#ba8f56', '#c69d64'] as const;
const OAK_SEAM = '#5c3d1e';
const OAK_HI = '#cfa76e';

const SPRUCE = ['#70502f', '#7d5b36', '#8a663e', '#654728'] as const;
const SPRUCE_SEAM = '#3c2915';
const SPRUCE_HI = '#9b7549';

const DARK_OAK = ['#422a16', '#50341c', '#5e3d21', '#382312'] as const;
const DARK_OAK_SEAM = '#241509';
const DARK_OAK_HI = '#6e4928';

const HONEY_OAK = ['#9f7236', '#b18140', '#c4914a', '#8e622c'] as const;
const HONEY_SEAM = '#5d3b18';
const HONEY_HI = '#d6a95d';

const STONE = ['#6f7378', '#7d8187', '#898e94', '#63676d'] as const;
const STONE_MORTAR = '#44474d';
const STONE_HI = '#a2a7ae';

const DEEPSLATE = ['#33363f', '#3c404a', '#454954', '#2b2e36'] as const;
const DEEPSLATE_MORTAR = '#1d1f26';
const DEEPSLATE_HI = '#5b606e';

const BRICK = ['#8e4234', '#9e4c3c', '#7c3629', '#a95545'] as const;
const BRICK_MORTAR = '#c8beae';

const BRASS = ['#b98520', '#d19b2e', '#e3b342', '#9e6f19'] as const;
const BRASS_HI = '#f7df87';
const BRASS_DARK = '#6f4c10';

const IRON = ['#707985', '#858f9c', '#98a3b0', '#5e6670'] as const;
const IRON_HI = '#cfd8e2';
const IRON_DARK = '#3b414a';

const PARCHMENT = ['#dfd4b8', '#e8dec5', '#d5c8a8', '#efe6d0'] as const;
const SOIL = ['#5a3d27', '#4f3521', '#66462d', '#472f1c'] as const;

function fillPlanks(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  pal: readonly string[],
  seamCol: string,
  hiCol: string,
  x0 = 0,
  y0 = 0,
  w = 16,
  h = 16,
  plankH = 4,
) {
  for (let y = y0; y < y0 + h; y++) {
    const localY = (y - y0) % plankH;
    const isSeam = localY === plankH - 1;
    const isHi = localY === 0;
    for (let x = x0; x < x0 + w; x++) {
      if (isSeam) px(ctx, x, y, seamCol);
      else if (isHi && rand() > 0.35) px(ctx, x, y, hiCol);
      else px(ctx, x, y, pick(pal, rand));
    }
    if (isSeam && y + 1 < y0 + h) {
      // offset vertical butt joint per row
      const joint = x0 + ((Math.floor((y - y0) / plankH) * 5 + 3) % Math.max(2, w));
      px(ctx, joint, y - plankH + 1, seamCol, 1, plankH - 1);
    }
  }
}

function fillDither(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  pal: readonly string[],
  x0: number,
  y0: number,
  w: number,
  h: number,
) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      px(ctx, x, y, pick(pal, rand));
    }
  }
}

function fillStoneBricks(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  pal: readonly string[],
  mortar: string,
  hi: string,
  x0: number,
  y0: number,
  w: number,
  h: number,
  rowH = 4,
  brickW = 8,
) {
  for (let y = y0; y < y0 + h; y++) {
    const ly = (y - y0) % rowH;
    const row = Math.floor((y - y0) / rowH);
    const offset = row % 2 === 0 ? 0 : Math.floor(brickW / 2);
    for (let x = x0; x < x0 + w; x++) {
      const lx = (x - x0 + offset) % brickW;
      if (ly === rowH - 1 || lx === brickW - 1) px(ctx, x, y, mortar);
      else if (ly === 0 && rand() > 0.35) px(ctx, x, y, hi);
      else px(ctx, x, y, pick(pal, rand));
    }
  }
}

function drawCornerStuds(
  ctx: CanvasRenderingContext2D,
  metal: 'brass' | 'iron',
  coords: Array<[number, number]>,
) {
  const dark = metal === 'brass' ? BRASS_DARK : IRON_DARK;
  const mid = metal === 'brass' ? BRASS[1] : IRON[1];
  const hi = metal === 'brass' ? BRASS_HI : IRON_HI;
  for (const [x, y] of coords) {
    px(ctx, x, y, dark, 2, 2);
    px(ctx, x, y, hi, 1, 1);
    px(ctx, x + 1, y, mid, 1, 1);
    px(ctx, x, y + 1, mid, 1, 1);
  }
}

function drawWorkstationFrameTop(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  style: 'oak' | 'spruce' | 'dark' | 'honey' | 'deepslate' | 'stone',
  metal: 'brass' | 'iron',
) {
  const pal =
    style === 'spruce'
      ? SPRUCE
      : style === 'dark'
        ? DARK_OAK
        : style === 'honey'
          ? HONEY_OAK
          : style === 'deepslate'
            ? DEEPSLATE
            : style === 'stone'
              ? STONE
              : OAK;
  const seam =
    style === 'spruce'
      ? SPRUCE_SEAM
      : style === 'dark'
        ? DARK_OAK_SEAM
        : style === 'honey'
          ? HONEY_SEAM
          : style === 'deepslate'
            ? DEEPSLATE_MORTAR
            : style === 'stone'
              ? STONE_MORTAR
              : OAK_SEAM;
  const hi =
    style === 'spruce'
      ? SPRUCE_HI
      : style === 'dark'
        ? DARK_OAK_HI
        : style === 'honey'
          ? HONEY_HI
          : style === 'deepslate'
            ? DEEPSLATE_HI
            : style === 'stone'
              ? STONE_HI
              : OAK_HI;

  fillDither(ctx, rand, pal, 0, 0, 16, 16);
  // Crisp outer perimeter AO + beveled top-left light edge
  px(ctx, 0, 0, seam, 16, 1);
  px(ctx, 0, 15, seam, 16, 1);
  px(ctx, 0, 0, seam, 1, 16);
  px(ctx, 15, 0, seam, 1, 16);
  // Subtle inner highlight along top & left rim
  for (let i = 1; i < 15; i++) {
    if (rand() > 0.25) px(ctx, i, 1, hi);
    if (rand() > 0.35) px(ctx, 1, i, hi);
  }
  // Inner recessed lip shadow
  px(ctx, 2, 2, seam, 12, 12);
  // Corner riveted metal caps
  drawCornerStuds(ctx, metal, [
    [0, 0],
    [14, 0],
    [0, 14],
    [14, 14],
  ]);
}

function drawTopRimBand(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  pal: readonly string[],
  hi: string,
  dark: string,
) {
  fillDither(ctx, rand, pal, 0, 0, 16, 3);
  for (let x = 0; x < 16; x++) {
    if (rand() > 0.2) px(ctx, x, 0, hi);
  }
  // Cast AO line under the countertop overhang
  px(ctx, 0, 2, dark, 16, 1);
  shadow(ctx, 0, 3, 16, 1, 0.38);
}

function drawSidePlinth(ctx: CanvasRenderingContext2D, rand: () => number, pal: readonly string[], dark: string) {
  fillDither(ctx, rand, pal, 0, 14, 16, 2);
  px(ctx, 0, 15, dark, 16, 1);
  shadow(ctx, 0, 13, 16, 1, 0.22);
}

function drawSidePillars(ctx: CanvasRenderingContext2D, rand: () => number, pal: readonly string[], seam: string, hi: string) {
  fillDither(ctx, rand, pal, 0, 3, 2, 11);
  fillDither(ctx, rand, pal, 14, 3, 2, 11);
  px(ctx, 0, 3, hi, 1, 11);
  px(ctx, 15, 3, seam, 1, 11);
  px(ctx, 2, 3, seam, 1, 11);
  px(ctx, 13, 3, seam, 1, 11);
}

/* ─────────────────────────── 18 Workstation Tops (16×16) ─────────────────────────── */

function drawWorkstationTop(ctx: CanvasRenderingContext2D, spec: SpecialistSpec) {
  const rand = makeRng(hashSeed(`top:${spec.workstationId}`));

  switch (spec.id) {
    case 'master_miner': {
      drawWorkstationFrameTop(ctx, rand, 'spruce', 'iron');
      fillDither(ctx, rand, STONE, 2, 2, 12, 12);
      shadow(ctx, 2, 2, 12, 1, 0.25);
      // Cracked rock diagonal seam + gold ore glints
      px(ctx, 3, 10, STONE_MORTAR, 2, 1);
      px(ctx, 11, 10, '#f59e0b', 2, 2);
      px(ctx, 11, 10, '#fef08a', 1, 1);
      px(ctx, 4, 11, '#78716c', 2, 2);
      px(ctx, 4, 11, '#d6d3d1', 1, 1);
      // Detailed diagonal iron pickaxe with cast shadow
      shadow(ctx, 5, 11, 2, 2);
      shadow(ctx, 6, 9, 2, 2);
      shadow(ctx, 7, 7, 2, 2);
      shadow(ctx, 4, 4, 7, 2);
      // Wooden handle
      px(ctx, 4, 11, '#6d451c', 2, 2);
      px(ctx, 5, 9, '#8b5a2b', 2, 2);
      px(ctx, 7, 7, '#a06a34', 2, 2);
      px(ctx, 8, 6, '#b77f42', 1, 1);
      // Shaded steel pick head
      px(ctx, 4, 3, IRON_DARK, 7, 1);
      px(ctx, 5, 4, IRON_HI, 4, 1);
      px(ctx, 9, 4, IRON[1], 2, 2);
      px(ctx, 10, 5, IRON[2], 2, 3);
      px(ctx, 11, 7, IRON_DARK, 1, 2);
      px(ctx, 4, 4, IRON[0], 1, 1);
      break;
    }
    case 'road_engineer': {
      drawWorkstationFrameTop(ctx, rand, 'spruce', 'brass');
      fillDither(ctx, rand, ['#5c6168', '#686d75', '#52575e'], 2, 2, 12, 12);
      // Spruce rail ties
      for (const y of [3, 6, 9, 12]) {
        fillDither(ctx, rand, SPRUCE, 3, y, 10, 2);
        shadow(ctx, 3, y + 1, 10, 1, 0.25);
      }
      // Gleaming iron rails
      px(ctx, 4, 2, IRON_DARK, 2, 12);
      px(ctx, 4, 2, IRON_HI, 1, 12);
      px(ctx, 10, 2, IRON_DARK, 2, 12);
      px(ctx, 10, 2, IRON_HI, 1, 12);
      // Redstone powered center strip
      px(ctx, 7, 4, '#7f1d1d', 2, 8);
      px(ctx, 7, 5, '#ef4444', 1, 6);
      px(ctx, 8, 6, '#fca5a5', 1, 2);
      break;
    }
    case 'landscape_architect': {
      drawWorkstationFrameTop(ctx, rand, 'oak', 'iron');
      fillDither(ctx, rand, ['#568232', '#64933b', '#4d752c', '#71a145'], 2, 2, 12, 12);
      // Gravel path contour
      fillDither(ctx, rand, ['#a89e8c', '#b7ae9c', '#988f7e'], 2, 5, 12, 2);
      // Shaded pond cutout
      shadow(ctx, 4, 8, 8, 5, 0.3);
      fillDither(ctx, rand, ['#2276a8', '#2a8ac2', '#1d6591'], 4, 8, 7, 4);
      px(ctx, 5, 9, '#7dd3fc', 2, 1);
      px(ctx, 8, 10, '#bae6fd', 1, 1);
      // tiny wildflowers
      px(ctx, 3, 3, '#f43f5e');
      px(ctx, 11, 3, '#facc15');
      px(ctx, 12, 11, '#f472b6');
      break;
    }
    case 'redstone_machinist': {
      drawWorkstationFrameTop(ctx, rand, 'deepslate', 'iron');
      fillDither(ctx, rand, ['#2e3139', '#383c46', '#282b33'], 2, 2, 12, 12);
      // Redstone dust tracks
      px(ctx, 3, 7, '#7f1d1d', 10, 2);
      px(ctx, 7, 3, '#7f1d1d', 2, 10);
      px(ctx, 3, 7, '#dc2626', 10, 1);
      px(ctx, 7, 3, '#dc2626', 1, 10);
      // Central quartz comparator hub
      shadow(ctx, 5, 6, 6, 6);
      fillDither(ctx, rand, ['#cbd5e1', '#e2e8f0', '#94a3b8'], 5, 5, 6, 6);
      px(ctx, 6, 6, '#f8fafc', 4, 4);
      // Glowing redstone torch nodes
      px(ctx, 7, 7, '#ef4444', 2, 2);
      px(ctx, 7, 7, '#fef08a', 1, 1);
      px(ctx, 4, 4, '#ef4444', 1, 1);
      px(ctx, 11, 4, '#fca5a5', 1, 1);
      px(ctx, 4, 11, '#f59e0b', 1, 1);
      px(ctx, 11, 11, '#ef4444', 1, 1);
      break;
    }
    case 'lumberjack': {
      drawWorkstationFrameTop(ctx, rand, 'oak', 'iron');
      // Authentic oak log cross-section with concentric growth rings
      fillDither(ctx, rand, ['#9c7141', '#a87d4a', '#916739'], 2, 2, 12, 12);
      fillDither(ctx, rand, ['#be955c', '#cba369', '#b48b53'], 3, 3, 10, 10);
      fillDither(ctx, rand, ['#9d723e', '#ab7f48'], 5, 5, 6, 6);
      fillDither(ctx, rand, ['#c8a067', '#d4ad73'], 6, 6, 4, 4);
      px(ctx, 7, 7, '#7d562b', 2, 2);
      // Hatchet stuck into upper-right corner
      shadow(ctx, 9, 4, 4, 5, 0.35);
      px(ctx, 9, 3, IRON_DARK, 3, 4);
      px(ctx, 10, 3, IRON_HI, 2, 3);
      px(ctx, 11, 6, '#6d451c', 2, 5);
      px(ctx, 12, 6, '#8f5f2e', 1, 4);
      break;
    }
    case 'quartermaster': {
      drawWorkstationFrameTop(ctx, rand, 'dark', 'brass');
      // Stitched slate-blue guild cloth mat
      fillDither(ctx, rand, ['#233e63', '#294872', '#1d3454'], 2, 2, 12, 12);
      // Brass border stitch
      for (let i = 3; i < 13; i += 2) {
        px(ctx, i, 2, BRASS[1]);
        px(ctx, i, 13, BRASS[1]);
      }
      // Open cream ledger book with shaded spine & cast shadow
      shadow(ctx, 4, 4, 9, 10, 0.35);
      px(ctx, 3, 3, '#4a2e16', 10, 10);
      fillDither(ctx, rand, PARCHMENT, 4, 4, 4, 8);
      fillDither(ctx, rand, PARCHMENT, 8, 4, 4, 8);
      px(ctx, 7, 4, '#9a8c72', 1, 8); // center fold
      for (const y of [5, 7, 9]) {
        px(ctx, 5, y, '#475569', 2, 1);
        px(ctx, 9, y, '#475569', 2, 1);
      }
      // Gold wax seal + crimson bookmark ribbon
      px(ctx, 9, 10, '#10b981', 2, 2);
      px(ctx, 9, 10, '#a7f3d0', 1, 1);
      px(ctx, 7, 11, '#b91c1c', 1, 3);
      break;
    }
    case 'shipwright': {
      drawWorkstationFrameTop(ctx, rand, 'spruce', 'brass');
      // Sunlit ocean-blueprint grid
      fillDither(ctx, rand, ['#1a4b6e', '#1f5780', '#163f5d'], 2, 2, 12, 12);
      for (let i = 3; i < 13; i += 3) {
        px(ctx, i, 2, 'rgba(186,230,253,0.22)', 1, 12);
        px(ctx, 2, i, 'rgba(186,230,253,0.22)', 1, 12);
      }
      // Drafted hull + rigged cream sail
      px(ctx, 4, 10, '#e0f2fe', 8, 1);
      px(ctx, 5, 11, '#bae6fd', 6, 1);
      px(ctx, 7, 3, '#fde68a', 1, 7);
      px(ctx, 8, 4, '#f8fafc', 4, 4);
      px(ctx, 8, 5, '#cbd5e1', 3, 2);
      px(ctx, 11, 3, '#f43f5e', 2, 1);
      break;
    }
    case 'master_baker': {
      drawWorkstationFrameTop(ctx, rand, 'stone', 'iron');
      // Soot-framed hearth grate with warm terracotta border
      fillDither(ctx, rand, BRICK, 2, 2, 12, 12);
      fillDither(ctx, rand, ['#27272a', '#1f2024', '#303136'], 4, 4, 8, 8);
      // Warm iron grate bars + glowing ember bed
      px(ctx, 5, 9, '#b45309', 6, 2);
      px(ctx, 6, 10, '#f97316', 4, 1);
      px(ctx, 7, 10, '#fde047', 2, 1);
      // Golden crusted bread loaf on stone tray
      shadow(ctx, 5, 6, 6, 3, 0.35);
      px(ctx, 5, 5, '#92400e', 6, 3);
      px(ctx, 6, 5, '#d97706', 4, 2);
      px(ctx, 6, 5, '#fcd34d', 3, 1);
      px(ctx, 7, 6, '#f59e0b', 1, 1);
      break;
    }
    case 'town_banker': {
      drawWorkstationFrameTop(ctx, rand, 'dark', 'brass');
      // Deep emerald velvet baize mat
      fillDither(ctx, rand, ['#0c4f3b', '#0f5c45', '#0a4231'], 2, 2, 12, 12);
      // Brass inlay border
      px(ctx, 3, 3, BRASS[0], 10, 1);
      px(ctx, 3, 12, BRASS[0], 10, 1);
      // Faceted gleaming emerald gem
      shadow(ctx, 6, 5, 5, 8, 0.35);
      px(ctx, 6, 4, '#065f46', 4, 8);
      px(ctx, 5, 6, '#059669', 6, 4);
      px(ctx, 6, 5, '#10b981', 4, 6);
      px(ctx, 6, 5, '#6ee7b7', 2, 3);
      px(ctx, 7, 5, '#d1fae5', 1, 1);
      // Stacked gold coins
      px(ctx, 11, 9, BRASS_DARK, 2, 3);
      px(ctx, 11, 9, BRASS_HI, 2, 1);
      px(ctx, 11, 10, BRASS[1], 2, 1);
      break;
    }
    case 'postal_carrier': {
      drawWorkstationFrameTop(ctx, rand, 'oak', 'brass');
      fillPlanks(ctx, rand, OAK, OAK_SEAM, OAK_HI, 2, 2, 12, 12, 4);
      // Crisp tilted parchment envelope with blue trim & crimson wax seal
      shadow(ctx, 4, 5, 10, 8, 0.32);
      fillDither(ctx, rand, PARCHMENT, 3, 4, 10, 8);
      px(ctx, 3, 4, '#1d4ed8', 10, 1);
      px(ctx, 3, 11, '#b91c1c', 10, 1);
      px(ctx, 4, 5, '#c4b698', 2, 1);
      px(ctx, 10, 5, '#c4b698', 2, 1);
      px(ctx, 6, 6, '#c4b698', 4, 1);
      // Crimson wax seal with glint
      px(ctx, 7, 6, '#991b1b', 2, 2);
      px(ctx, 7, 6, '#ef4444', 1, 1);
      break;
    }
    case 'beekeeper': {
      drawWorkstationFrameTop(ctx, rand, 'honey', 'brass');
      // Authentic Minecraft honeycomb hexagonal grid
      fillDither(ctx, rand, ['#d9961d', '#e8a829', '#c98416'], 2, 2, 12, 12);
      const cellCols = ['#9c5910', '#8b4e0d', '#ab6514'];
      for (let cy = 2; cy < 14; cy += 3) {
        const shift = ((cy - 2) / 3) % 2 === 0 ? 0 : 1;
        for (let cx = 2 + shift; cx < 14; cx += 3) {
          px(ctx, cx, cy, pick(cellCols, rand), 2, 2);
          px(ctx, cx, cy, '#facc15', 1, 1);
        }
      }
      // Wet glowing honey pool + bright amber highlights
      px(ctx, 6, 6, '#f59e0b', 4, 4);
      px(ctx, 7, 7, '#fde047', 2, 2);
      px(ctx, 6, 6, '#fef9c3', 1, 1);
      // Little wooden uncapping fork handle rim
      px(ctx, 3, 11, '#5e3c1e', 1, 3);
      break;
    }
    case 'fisherman_captain': {
      drawWorkstationFrameTop(ctx, rand, 'spruce', 'iron');
      fillPlanks(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI, 2, 2, 12, 12, 4);
      // Damp teal brine tray with speckled silver cod
      fillDither(ctx, rand, ['#16586e', '#1b6a84', '#134c60'], 3, 4, 10, 8);
      shadow(ctx, 4, 7, 8, 4, 0.35);
      // Silver-blue cod body + forked tail + eye
      px(ctx, 4, 7, '#64748b', 6, 3);
      px(ctx, 5, 7, '#cbd5e1', 4, 2);
      px(ctx, 5, 7, '#f1f5f9', 3, 1);
      px(ctx, 10, 6, '#94a3b8', 2, 4);
      px(ctx, 11, 7, '#16586e', 1, 2);
      px(ctx, 5, 8, '#0f172a', 1, 1);
      // Coiled rope glint corner
      px(ctx, 3, 11, '#d6b67c', 2, 2);
      break;
    }
    case 'herbalist': {
      drawWorkstationFrameTop(ctx, rand, 'oak', 'brass');
      fillPlanks(ctx, rand, OAK, OAK_SEAM, OAK_HI, 2, 2, 12, 12, 4);
      // Drying sage & mint herb bundles tied with twine
      px(ctx, 3, 3, '#14532d', 4, 8);
      px(ctx, 4, 4, '#22c55e', 2, 5);
      px(ctx, 5, 4, '#86efac', 1, 3);
      px(ctx, 3, 5, '#c29b61', 4, 1);
      px(ctx, 9, 3, '#166534', 4, 7);
      px(ctx, 10, 4, '#4ade80', 2, 4);
      px(ctx, 9, 5, '#c29b61', 4, 1);
      // Corked ruby healing phial
      shadow(ctx, 6, 9, 4, 5, 0.3);
      px(ctx, 7, 7, '#a16207', 2, 2);
      px(ctx, 6, 9, '#9f1239', 4, 4);
      px(ctx, 7, 9, '#f43f5e', 2, 3);
      px(ctx, 7, 9, '#fecdd3', 1, 1);
      break;
    }
    case 'master_gardener': {
      drawWorkstationFrameTop(ctx, rand, 'oak', 'iron');
      fillDither(ctx, rand, SOIL, 2, 2, 12, 12);
      // Lush green leaf bed with terracotta pot corner
      fillDither(ctx, rand, ['#2c6e2f', '#38853c', '#235925'], 3, 6, 10, 7);
      // Blooming tulip (pink) & marigold (gold)
      px(ctx, 4, 3, '#be185d', 3, 3);
      px(ctx, 5, 3, '#f472b6', 2, 2);
      px(ctx, 5, 3, '#fbcfe8', 1, 1);
      px(ctx, 5, 6, '#15803d', 1, 4);
      px(ctx, 9, 4, '#b45309', 3, 3);
      px(ctx, 10, 4, '#facc15', 2, 2);
      px(ctx, 10, 4, '#fef9c3', 1, 1);
      px(ctx, 10, 7, '#15803d', 1, 3);
      // Terracotta rim
      px(ctx, 3, 11, '#b4532a', 10, 2);
      px(ctx, 3, 11, '#d97745', 10, 1);
      break;
    }
    case 'siege_tinker': {
      drawWorkstationFrameTop(ctx, rand, 'deepslate', 'iron');
      fillDither(ctx, rand, ['#404752', '#4c5461', '#363c46'], 2, 2, 12, 12);
      // Crossed iron ballista prod + wooden stock
      shadow(ctx, 4, 6, 9, 3, 0.35);
      px(ctx, 3, 5, IRON_DARK, 10, 2);
      px(ctx, 4, 5, IRON_HI, 8, 1);
      px(ctx, 7, 3, '#5c3d1e', 2, 10);
      px(ctx, 7, 3, '#8f6030', 1, 9);
      // Gleaming copper-tipped arrow bolt
      px(ctx, 6, 3, '#e2e8f0', 4, 1);
      px(ctx, 7, 2, '#f97316', 2, 2);
      break;
    }
    case 'scout_guide': {
      drawWorkstationFrameTop(ctx, rand, 'spruce', 'brass');
      // Aged parchment cartography map with inked borders
      fillDither(ctx, rand, PARCHMENT, 2, 2, 12, 12);
      fillDither(ctx, rand, ['#6ca664', '#5c9354'], 3, 3, 5, 4);
      fillDither(ctx, rand, ['#3a88b5', '#2f739c'], 9, 5, 4, 6);
      px(ctx, 4, 8, '#9a6324', 5, 1);
      // Compass rose + red expedition pin
      px(ctx, 7, 4, '#475569', 2, 8);
      px(ctx, 4, 7, '#475569', 8, 2);
      px(ctx, 7, 7, '#dc2626', 2, 2);
      px(ctx, 7, 7, '#fca5a5', 1, 1);
      break;
    }
    case 'archivist': {
      drawWorkstationFrameTop(ctx, rand, 'dark', 'brass');
      fillDither(ctx, rand, ['#4c1d4b', '#5b2459', '#3d173c'], 2, 2, 12, 12);
      shadow(ctx, 4, 4, 9, 10, 0.35);
      // Illuminated cream folio
      fillDither(ctx, rand, PARCHMENT, 4, 3, 8, 10);
      px(ctx, 4, 3, BRASS[1], 2, 2); // gold illuminated drop-cap
      for (const y of [5, 7, 9, 11]) px(ctx, 5, y, '#334155', 6, 1);
      px(ctx, 7, 3, '#b8a98a', 1, 10);
      // White feather quill resting diagonally
      px(ctx, 10, 9, '#f8fafc', 3, 3);
      px(ctx, 11, 8, '#cbd5e1', 2, 2);
      px(ctx, 9, 11, '#0f172a', 1, 2);
      break;
    }
    case 'alchemist': {
      drawWorkstationFrameTop(ctx, rand, 'deepslate', 'brass');
      // Obsidian-indigo arcane inlaid surface
      fillDither(ctx, rand, ['#1a172e', '#221f3b', '#141224'], 2, 2, 12, 12);
      // Subtle gilded square rune border
      px(ctx, 3, 3, BRASS_DARK, 10, 1);
      px(ctx, 3, 12, BRASS_DARK, 10, 1);
      px(ctx, 3, 3, BRASS_DARK, 1, 10);
      px(ctx, 12, 3, BRASS_DARK, 1, 10);
      px(ctx, 3, 3, BRASS[1], 2, 1);
      px(ctx, 11, 3, BRASS[1], 2, 1);
      px(ctx, 3, 12, BRASS[1], 2, 1);
      px(ctx, 11, 12, BRASS[1], 2, 1);
      // Glowing amethyst/indigo arcane diamond & star sparkle
      px(ctx, 7, 4, '#6366f1', 2, 8);
      px(ctx, 4, 7, '#6366f1', 8, 2);
      px(ctx, 6, 5, '#818cf8', 4, 6);
      px(ctx, 5, 6, '#818cf8', 6, 4);
      px(ctx, 7, 6, '#c4b5fd', 2, 4);
      px(ctx, 7, 7, '#f5f3ff', 2, 2);
      // tiny rune dots
      px(ctx, 5, 4, '#c084fc');
      px(ctx, 10, 11, '#a5b4fc');
      break;
    }
  }
}

/* ─────────────────────────── 18 Workstation Sides (16×16) ─────────────────────────── */

function drawWorkstationSide(ctx: CanvasRenderingContext2D, spec: SpecialistSpec) {
  const rand = makeRng(hashSeed(`side:${spec.workstationId}`));

  switch (spec.id) {
    case 'master_miner': {
      // Heavy spruce frame over cobble-backed tool cubby + hanging steel pick
      drawTopRimBand(ctx, rand, SPRUCE, SPRUCE_HI, SPRUCE_SEAM);
      fillStoneBricks(ctx, rand, STONE, STONE_MORTAR, STONE_HI, 0, 3, 16, 11, 4, 6);
      drawSidePillars(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI);
      drawSidePlinth(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR);
      // Iron corner brackets
      drawCornerStuds(ctx, 'iron', [[0, 0], [14, 0], [0, 14], [14, 14]]);
      // Recessed timber shelf holding iron & gold ore nuggets
      px(ctx, 3, 5, '#2b241d', 10, 6);
      fillDither(ctx, rand, STONE, 4, 6, 8, 4);
      px(ctx, 5, 7, '#cbd5e1', 2, 2);
      px(ctx, 9, 7, '#f59e0b', 2, 2);
      px(ctx, 9, 7, '#fef08a', 1, 1);
      px(ctx, 3, 11, SPRUCE[1], 10, 2);
      px(ctx, 3, 11, SPRUCE_HI, 10, 1);
      break;
    }
    case 'road_engineer': {
      drawTopRimBand(ctx, rand, SPRUCE, SPRUCE_HI, SPRUCE_SEAM);
      fillPlanks(ctx, rand, OAK, OAK_SEAM, OAK_HI, 0, 3, 16, 11, 4);
      drawSidePillars(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI);
      drawSidePlinth(ctx, rand, STONE, STONE_MORTAR);
      // Brass gauge bar + rolled blueprints in shelf
      px(ctx, 4, 5, '#2b1e12', 8, 6);
      px(ctx, 5, 6, PARCHMENT[1], 3, 4);
      px(ctx, 6, 6, '#38bdf8', 1, 4);
      px(ctx, 9, 6, PARCHMENT[0], 2, 4);
      px(ctx, 3, 10, BRASS[1], 10, 1);
      drawCornerStuds(ctx, 'brass', [[0, 0], [14, 0]]);
      break;
    }
    case 'landscape_architect': {
      drawTopRimBand(ctx, rand, OAK, OAK_HI, OAK_SEAM);
      fillPlanks(ctx, rand, OAK, OAK_SEAM, OAK_HI, 0, 3, 16, 9, 3);
      fillStoneBricks(ctx, rand, ['#587846', '#668752', '#6f7378'], '#384a31', '#88a872', 0, 12, 16, 4, 2, 4);
      drawSidePillars(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI);
      // Recessed drawer with trowel
      px(ctx, 4, 5, OAK_SEAM, 8, 5);
      fillPlanks(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI, 5, 6, 6, 3, 3);
      px(ctx, 7, 7, IRON_HI, 2, 1);
      drawCornerStuds(ctx, 'iron', [[0, 0], [14, 0]]);
      break;
    }
    case 'redstone_machinist': {
      drawTopRimBand(ctx, rand, IRON, IRON_HI, IRON_DARK);
      fillStoneBricks(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR, DEEPSLATE_HI, 0, 3, 16, 11, 4, 8);
      drawSidePillars(ctx, rand, IRON, IRON_DARK, IRON_HI);
      drawSidePlinth(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR);
      // Redstone circuit slit + copper dial
      px(ctx, 4, 6, '#18181b', 8, 5);
      px(ctx, 5, 8, '#b91c1c', 6, 1);
      px(ctx, 6, 8, '#ef4444', 2, 1);
      px(ctx, 9, 7, '#fca5a5', 1, 1);
      px(ctx, 7, 10, '#f59e0b', 2, 1);
      break;
    }
    case 'lumberjack': {
      // Authentic vertical oak bark log with iron hoop & stuck steel blade edge
      const bark = ['#543a20', '#634527', '#483019', '#70502f'] as const;
      for (let x = 0; x < 16; x++) {
        const furrow = x % 4 === 2;
        for (let y = 0; y < 16; y++) {
          px(ctx, x, y, furrow && rand() > 0.2 ? '#332010' : pick(bark, rand));
        }
      }
      // Subtle top ring bevel
      px(ctx, 0, 0, OAK_HI, 16, 1);
      shadow(ctx, 0, 1, 16, 1, 0.3);
      // Forged iron reinforcing band
      fillDither(ctx, rand, IRON, 0, 10, 16, 2);
      px(ctx, 0, 10, IRON_HI, 16, 1);
      px(ctx, 3, 10, IRON_DARK, 1, 1);
      px(ctx, 12, 10, IRON_DARK, 1, 1);
      // Small woodcut scar
      px(ctx, 6, 4, OAK[2], 3, 2);
      break;
    }
    case 'quartermaster': {
      // Authentic brass-bound dark-oak Guild Ledger Chest (matches Minecraft chest/barrel craft!)
      drawTopRimBand(ctx, rand, DARK_OAK, DARK_OAK_HI, DARK_OAK_SEAM);
      fillPlanks(ctx, rand, OAK, OAK_SEAM, OAK_HI, 0, 3, 16, 11, 4);
      drawSidePillars(ctx, rand, DARK_OAK, DARK_OAK_SEAM, DARK_OAK_HI);
      drawSidePlinth(ctx, rand, DARK_OAK, DARK_OAK_SEAM);
      // Horizontal antique brass strap & corner brackets
      fillDither(ctx, rand, BRASS, 0, 6, 16, 2);
      px(ctx, 0, 6, BRASS_HI, 16, 1);
      px(ctx, 0, 8, BRASS_DARK, 16, 1);
      // Vertical brass clasp strips + central padlock
      fillDither(ctx, rand, BRASS, 6, 4, 4, 6);
      px(ctx, 6, 4, BRASS_HI, 4, 1);
      px(ctx, 7, 6, '#1f2937', 2, 2); // keyhole
      px(ctx, 7, 7, BRASS_DARK, 1, 1);
      // Subtle sapphire guild ribbon seal tucked beside clasp
      px(ctx, 3, 9, '#1e40af', 2, 3);
      px(ctx, 3, 9, '#60a5fa', 1, 2);
      px(ctx, 11, 9, PARCHMENT[1], 2, 2);
      drawCornerStuds(ctx, 'brass', [[0, 0], [14, 0], [0, 14], [14, 14]]);
      break;
    }
    case 'shipwright': {
      drawTopRimBand(ctx, rand, SPRUCE, SPRUCE_HI, SPRUCE_SEAM);
      fillPlanks(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI, 0, 3, 16, 11, 3);
      drawSidePillars(ctx, rand, DARK_OAK, DARK_OAK_SEAM, DARK_OAK_HI);
      drawSidePlinth(ctx, rand, DARK_OAK, DARK_OAK_SEAM);
      // Hanging coiled rope + brass cleat
      px(ctx, 4, 6, '#c7a467', 3, 4);
      px(ctx, 5, 7, '#5c3d1e', 1, 2);
      px(ctx, 10, 6, BRASS_HI, 2, 1);
      px(ctx, 9, 8, '#0ea5e9', 3, 3);
      px(ctx, 9, 8, '#bae6fd', 1, 1);
      drawCornerStuds(ctx, 'brass', [[0, 0], [14, 0]]);
      break;
    }
    case 'master_baker': {
      // Red terracotta brick oven with arched soot mouth & glowing embers!
      drawTopRimBand(ctx, rand, STONE, STONE_HI, STONE_MORTAR);
      fillStoneBricks(ctx, rand, BRICK, BRICK_MORTAR, '#c96f5d', 0, 3, 16, 11, 4, 6);
      drawSidePlinth(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR);
      // Arched furnace mouth
      px(ctx, 4, 6, '#1f1c1a', 8, 8);
      px(ctx, 5, 5, '#1f1c1a', 6, 1);
      // Fire glow inside
      px(ctx, 5, 9, '#b45309', 6, 4);
      px(ctx, 6, 10, '#f97316', 4, 3);
      px(ctx, 7, 11, '#fde047', 2, 2);
      // Iron grate bar across arch
      px(ctx, 5, 8, IRON_DARK, 6, 1);
      break;
    }
    case 'town_banker': {
      drawTopRimBand(ctx, rand, DEEPSLATE, DEEPSLATE_HI, DEEPSLATE_MORTAR);
      fillStoneBricks(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR, DEEPSLATE_HI, 0, 3, 16, 11, 4, 8);
      drawSidePillars(ctx, rand, BRASS, BRASS_DARK, BRASS_HI);
      drawSidePlinth(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR);
      // Emerald velvet inlay & brass bars
      fillDither(ctx, rand, ['#064e3b', '#065f46'], 3, 5, 10, 7);
      for (const x of [5, 8, 11]) px(ctx, x, 5, BRASS[1], 1, 7);
      px(ctx, 6, 8, '#10b981', 2, 2);
      px(ctx, 6, 8, '#a7f3d0', 1, 1);
      break;
    }
    case 'postal_carrier': {
      drawTopRimBand(ctx, rand, OAK, OAK_HI, OAK_SEAM);
      fillPlanks(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI, 0, 3, 16, 11, 4);
      drawSidePillars(ctx, rand, OAK, OAK_SEAM, OAK_HI);
      drawSidePlinth(ctx, rand, DARK_OAK, DARK_OAK_SEAM);
      // Postal cubbies stuffed with cream mail envelopes
      for (const [cx, cy] of [[3, 5], [9, 5], [3, 9], [9, 9]]) {
        px(ctx, cx, cy, '#2b1e12', 4, 3);
        px(ctx, cx + 1, cy + 1, PARCHMENT[1], 2, 2);
        px(ctx, cx + 1, cy + 1, cy === 5 ? '#1d4ed8' : '#dc2626', 1, 1);
      }
      break;
    }
    case 'beekeeper': {
      // Authentic warm honey-oak Beehive / Apiary Rack with arched entrance & amber honey drips!
      drawTopRimBand(ctx, rand, HONEY_OAK, HONEY_HI, HONEY_SEAM);
      fillPlanks(ctx, rand, HONEY_OAK, HONEY_SEAM, HONEY_HI, 0, 3, 16, 11, 3);
      drawSidePillars(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI);
      drawSidePlinth(ctx, rand, DARK_OAK, DARK_OAK_SEAM);
      // Recessed hive frame slot
      px(ctx, 3, 5, '#3b240d', 10, 4);
      // Warm glowing honeycomb peeking inside the upper rack
      fillDither(ctx, rand, ['#d98c16', '#f59e0b', '#fbbf24'], 4, 6, 8, 2);
      px(ctx, 5, 6, '#92400e');
      px(ctx, 8, 6, '#92400e');
      px(ctx, 10, 6, '#fef08a');
      // Dark arched bee entrance slot below
      px(ctx, 5, 11, '#231407', 6, 2);
      // Gleaming amber honey drops rolling from upper edge
      px(ctx, 4, 9, '#f59e0b', 1, 2);
      px(ctx, 4, 11, '#fde047', 1, 1);
      px(ctx, 11, 9, '#d97706', 1, 1);
      drawCornerStuds(ctx, 'brass', [[0, 0], [14, 0]]);
      break;
    }
    case 'fisherman_captain': {
      drawTopRimBand(ctx, rand, SPRUCE, SPRUCE_HI, SPRUCE_SEAM);
      fillPlanks(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI, 0, 3, 16, 11, 4);
      drawSidePillars(ctx, rand, DARK_OAK, DARK_OAK_SEAM, DARK_OAK_HI);
      drawSidePlinth(ctx, rand, DARK_OAK, DARK_OAK_SEAM);
      // Draped woven netting diamond lattice
      for (let y = 4; y <= 11; y++) {
        for (let x = 3; x <= 12; x++) {
          if ((x + y) % 3 === 0 || (x - y + 16) % 3 === 0) {
            px(ctx, x, y, '#c7b897');
          }
        }
      }
      // Subtle amber dock float
      px(ctx, 6, 9, '#0e7490', 3, 2);
      px(ctx, 6, 9, '#67e8f9', 1, 1);
      break;
    }
    case 'herbalist': {
      drawTopRimBand(ctx, rand, OAK, OAK_HI, OAK_SEAM);
      fillPlanks(ctx, rand, OAK, OAK_SEAM, OAK_HI, 0, 3, 16, 11, 4);
      drawSidePillars(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI);
      drawSidePlinth(ctx, rand, DARK_OAK, DARK_OAK_SEAM);
      // Shelf with glowing green & rose tonic bottles
      px(ctx, 3, 5, '#2b1e12', 10, 6);
      px(ctx, 4, 7, '#22c55e', 2, 3);
      px(ctx, 4, 7, '#bbf7d0', 1, 1);
      px(ctx, 7, 6, '#f43f5e', 2, 4);
      px(ctx, 7, 6, '#fecdd3', 1, 1);
      px(ctx, 10, 7, '#38bdf8', 2, 3);
      px(ctx, 3, 11, OAK[1], 10, 1);
      break;
    }
    case 'master_gardener': {
      drawTopRimBand(ctx, rand, OAK, OAK_HI, OAK_SEAM);
      fillPlanks(ctx, rand, OAK, OAK_SEAM, OAK_HI, 0, 3, 16, 11, 4);
      drawSidePillars(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI);
      drawSidePlinth(ctx, rand, ['#5a3d27', '#4f3521'], '#342214');
      // Terracotta pots with sprouts on recessed shelf
      px(ctx, 3, 5, '#2b1e12', 10, 6);
      px(ctx, 4, 8, '#b4532a', 3, 3);
      px(ctx, 5, 6, '#22c55e', 1, 2);
      px(ctx, 9, 8, '#b4532a', 3, 3);
      px(ctx, 10, 6, '#4ade80', 1, 2);
      px(ctx, 10, 5, '#f472b6', 1, 1);
      break;
    }
    case 'siege_tinker': {
      drawTopRimBand(ctx, rand, IRON, IRON_HI, IRON_DARK);
      fillStoneBricks(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR, DEEPSLATE_HI, 0, 3, 16, 11, 4, 6);
      drawSidePillars(ctx, rand, IRON, IRON_DARK, IRON_HI);
      drawSidePlinth(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR);
      // Crossed fletched arrows rack
      px(ctx, 4, 5, '#1e2229', 8, 6);
      for (const x of [5, 8, 11]) {
        px(ctx, x, 5, '#a16207', 1, 5);
        px(ctx, x, 5, '#e2e8f0', 1, 1);
        px(ctx, x, 10, '#f97316', 1, 1);
      }
      break;
    }
    case 'scout_guide': {
      drawTopRimBand(ctx, rand, SPRUCE, SPRUCE_HI, SPRUCE_SEAM);
      fillPlanks(ctx, rand, SPRUCE, SPRUCE_SEAM, SPRUCE_HI, 0, 3, 16, 11, 4);
      drawSidePillars(ctx, rand, DARK_OAK, DARK_OAK_SEAM, DARK_OAK_HI);
      drawSidePlinth(ctx, rand, DARK_OAK, DARK_OAK_SEAM);
      // Hanging brass compass emblem & rolled scroll
      px(ctx, 6, 5, BRASS_DARK, 4, 4);
      px(ctx, 7, 6, '#38bdf8', 2, 2);
      px(ctx, 7, 6, '#f8fafc', 1, 1);
      px(ctx, 4, 10, PARCHMENT[1], 8, 2);
      px(ctx, 7, 10, '#dc2626', 2, 2);
      break;
    }
    case 'archivist': {
      drawTopRimBand(ctx, rand, DARK_OAK, DARK_OAK_HI, DARK_OAK_SEAM);
      fillPlanks(ctx, rand, DARK_OAK, DARK_OAK_SEAM, DARK_OAK_HI, 0, 3, 16, 11, 4);
      drawSidePillars(ctx, rand, DARK_OAK, DARK_OAK_SEAM, DARK_OAK_HI);
      drawSidePlinth(ctx, rand, DARK_OAK, DARK_OAK_SEAM);
      // Bookshelf cubby filled with colorful leather-bound spines
      px(ctx, 3, 5, '#1a1008', 10, 6);
      const spines = ['#991b1b', '#1e40af', '#166534', '#92400e', '#581c87', '#b45309', '#0f766e', '#7f1d1d'];
      for (let i = 0; i < 8; i++) {
        px(ctx, 4 + i, 6, spines[i], 1, 5);
        if (i % 2 === 0) px(ctx, 4 + i, 7, BRASS_HI, 1, 1);
      }
      drawCornerStuds(ctx, 'brass', [[0, 0], [14, 0]]);
      break;
    }
    case 'alchemist': {
      // Authentic chiseled deepslate & obsidian altar with antique gold corners & glowing amethyst rune!
      drawTopRimBand(ctx, rand, DEEPSLATE, DEEPSLATE_HI, DEEPSLATE_MORTAR);
      fillStoneBricks(ctx, rand, DEEPSLATE, DEEPSLATE_MORTAR, DEEPSLATE_HI, 0, 3, 16, 11, 4, 8);
      drawSidePillars(ctx, rand, ['#232531', '#2b2e3d', '#1d1f29'], '#12131a', '#4a4f66');
      drawSidePlinth(ctx, rand, ['#1a1728', '#221f35'], '#0e0c17');
      // Gilded brass corner inlays
      drawCornerStuds(ctx, 'brass', [[0, 0], [14, 0], [0, 14], [14, 14]]);
      // Carved obsidian central niche with subtle violet glow
      px(ctx, 4, 5, '#12101e', 8, 7);
      px(ctx, 4, 5, BRASS_DARK, 8, 1);
      px(ctx, 4, 11, BRASS_DARK, 8, 1);
      // Glowing faceted amethyst diamond rune inside niche
      px(ctx, 7, 6, '#6d28d9', 2, 5);
      px(ctx, 6, 7, '#7c3aed', 4, 3);
      px(ctx, 7, 7, '#c4b5fd', 2, 2);
      px(ctx, 7, 7, '#f5f3ff', 1, 1);
      // Flanking subtle arcane rune slits
      px(ctx, 2, 7, '#6366f1', 1, 2);
      px(ctx, 13, 7, '#6366f1', 1, 2);
      break;
    }
  }
}

/* ─────────────────────────── Villager Robe Overlays (64×64) ─────────────────────────── */

function drawVillagerOverlay(ctx: CanvasRenderingContext2D, spec: SpecialistSpec) {
  const rand = makeRng(hashSeed(`villager:v2:${spec.id}`));
  ctx.clearRect(0, 0, 64, 64);

  const robePal = [spec.robeHex, shade(spec.robeHex, -14), shade(spec.robeHex, 10)] as const;
  const accentPal = [spec.accentHex, shade(spec.accentHex, -16), shade(spec.accentHex, 12)] as const;
  const trimHi = shade(spec.trimHex, 24);
  const trimDark = shade(spec.trimHex, -28);

  // Helper painters aligned to exact Minecraft Villager 64×64 UVs:
  // - Head overlay: Top (40,0,8,8), Sides/Front/Back (32,8,32,10) [Front = 40,8,8,10; Eyebrows y=12; Eyes y=13]
  // - Inner body: Top (22,20,8,6), Front (22,26,8,12), Sides/Back (16,26,28,12)
  // - Outer robe (y=4..24): Top (6,38,8,6), Front (6,44,8,20), Sides (0,44,6,20) & (14,44,6,20), Back (20,44,8,20)
  // - Folded sleeves: Upper arms (44,26,16,8) [cuffs y=32..33], Forearm bridge (40,42,20,4) [front center = 44,42,8,4]
  const paintBaseUniform = (
    shirtHex: string,
    coatPal: readonly string[],
    bootHex: string,
    sleevePal: readonly string[] = coatPal,
    cuffHex: string = spec.trimHex,
    gloveHex?: string,
  ) => {
    const shirtPal = [shirtHex, shade(shirtHex, -10), shade(shirtHex, 10)] as const;
    // Inner torso shirt + collar
    fillDither(ctx, rand, shirtPal, 16, 20, 28, 18);
    // Legs / Trousers & Boots (0, 22, 16, 16) so walking legs match uniform seamlessly
    fillDither(ctx, rand, coatPal, 0, 22, 16, 10);
    fillDither(ctx, rand, [bootHex, shade(bootHex, -12), shade(bootHex, 8)], 0, 32, 16, 3);
    px(ctx, 0, 32, shade(bootHex, 24), 16, 1);
    px(ctx, 0, 35, shade(bootHex, -26), 16, 3);
    // Full outer robe wrap (0..28, 38..64) so lower tunic & trousers replace vanilla brown cleanly
    fillDither(ctx, rand, coatPal, 0, 38, 28, 21);
    // Boot upper, darker outsole & crisp cuff highlight + shoelace pixels
    fillDither(ctx, rand, [bootHex, shade(bootHex, -12), shade(bootHex, 8)], 0, 58, 28, 4);
    px(ctx, 0, 62, shade(bootHex, -26), 28, 2);
    px(ctx, 6, 58, shade(bootHex, 24), 8, 1);
    px(ctx, 8, 59, '#dfd5be', 1, 2);
    px(ctx, 11, 59, '#dfd5be', 1, 2);
    shadow(ctx, 0, 57, 28, 1, 0.34);
    // Tailored hip pocket flaps + seam stitch lines + vertical coat folds
    shadow(ctx, 6, 54, 3, 4, 0.2);
    shadow(ctx, 11, 54, 3, 4, 0.2);
    glint(ctx, 6, 54, 3, 1, 0.18);
    glint(ctx, 11, 54, 3, 1, 0.18);
    for (const x of [3, 9, 16, 23]) {
      shadow(ctx, x, 44, 1, 13, 0.15);
      glint(ctx, x + 1, 45, 1, 11, 0.09);
    }
    // Sleeves (44,22..60,34) + double-piped cuffs + clasped forearm bridge (40,38..60,46)
    fillDither(ctx, rand, sleevePal, 44, 22, 16, 12);
    px(ctx, 44, 31, shade(cuffHex, 20), 16, 1);
    px(ctx, 44, 32, cuffHex, 16, 1);
    px(ctx, 44, 33, shade(cuffHex, -26), 16, 1);
    fillDither(ctx, rand, sleevePal, 40, 38, 20, 8);
    px(ctx, 40, 42, shade(cuffHex, -22), 20, 1);
    px(ctx, 40, 43, cuffHex, 20, 1);
    px(ctx, 40, 44, shade(cuffHex, 18), 20, 1);
    if (gloveHex) {
      px(ctx, 46, 42, shade(gloveHex, -18), 4, 4);
      px(ctx, 46, 42, gloveHex, 4, 3);
      px(ctx, 47, 42, shade(gloveHex, 20), 2, 2);
      shadow(ctx, 47, 44, 2, 1, 0.25);
    }
  };

  const paintBelt = (beltHex: string, buckleHex: string, y = 51) => {
    px(ctx, 0, y, shade(beltHex, -28), 28, 3);
    px(ctx, 0, y, beltHex, 28, 2);
    px(ctx, 0, y, shade(beltHex, 18), 28, 1);
    for (let x = 2; x < 28; x += 4) px(ctx, x, y + 1, shade(beltHex, 26), 1, 1);
    px(ctx, 8, y, shade(buckleHex, -26), 4, 3);
    px(ctx, 9, y, buckleHex, 2, 2);
    px(ctx, 9, y, shade(buckleHex, 32), 1, 1);
    px(ctx, 9, y + 1, '#3a2b14', 1, 1);
    // Sync inner body belt too (22, 30)
    px(ctx, 16, 30, beltHex, 28, 2);
    px(ctx, 24, 30, buckleHex, 4, 2);
  };

  const paintCap = (crownHex: string, bandHex: string, browHeight = 3, frontEmblem?: string) => {
    const pal = [crownHex, shade(crownHex, -14), shade(crownHex, 12)] as const;
    fillDither(ctx, rand, pal, 32, 0, 32, 8);
    fillDither(ctx, rand, pal, 32, 8, 32, browHeight);
    glint(ctx, 41, 8, 6, 1, 0.16);
    const bandY = 8 + browHeight - 1;
    px(ctx, 32, bandY, shade(bandHex, -22), 32, 1);
    px(ctx, 32, bandY - 1, bandHex, 32, 1);
    if (frontEmblem) {
      px(ctx, 42, 8, shade(frontEmblem, -26), 4, 3);
      px(ctx, 43, 9, frontEmblem, 2, 2);
      px(ctx, 43, 9, '#ffffff', 1, 1);
    }
  };

  // Wide hat_rim quad UV (30, 47, 34, 17): top face (31, 48, 16, 16), bottom (48, 48, 16, 16)
  const paintHatRim = (brimHex: string, edgeHex: string, inset = 0) => {
    const w = 16 - inset * 2;
    const h = 16 - inset * 2;
    const rimPal = [brimHex, shade(brimHex, -12), shade(brimHex, 10)] as const;
    for (const bx of [31 + inset, 48 + inset]) {
      const by = 48 + inset;
      fillDither(ctx, rand, rimPal, bx, by, w, h);
      px(ctx, bx, by, edgeHex, w, 1);
      px(ctx, bx, by + h - 1, shade(edgeHex, -18), w, 1);
      px(ctx, bx, by, edgeHex, 1, h);
      px(ctx, bx + w - 1, by, shade(edgeHex, -18), 1, h);
    }
  };

  switch (spec.id) {
    case 'master_miner': {
      // Slate denim mining overalls over charcoal shirt + glowing headlamp yellow hard hat
      paintBaseUniform('#2c323b', ['#314357', '#293848', '#3a4e64'], '#1c1917', ['#343b45', '#2a3038'], '#d97706', '#4a3525');
      // Brass shoulder straps & apron bib
      px(ctx, 7, 44, '#3a4e64', 6, 8);
      px(ctx, 7, 44, BRASS[1], 1, 7);
      px(ctx, 12, 44, BRASS[1], 1, 7);
      px(ctx, 7, 49, BRASS_HI, 1, 1);
      px(ctx, 12, 49, BRASS_HI, 1, 1);
      // Coal smudge & chest nugget pocket
      px(ctx, 8, 46, '#1f2937', 4, 2);
      px(ctx, 9, 46, '#facc15', 2, 1);
      paintBelt('#422a16', BRASS_HI, 51);
      // Glowing yellow ribbed hard hat + brass headlamp over forehead
      paintCap('#eab308', '#ca8a04', 4);
      px(ctx, 42, 8, '#374151', 4, 3);
      px(ctx, 43, 9, '#fef08a', 2, 2);
      break;
    }

    case 'road_engineer': {
      // Navy work trousers/shirt + bright high-vis lime safety vest w/ silver reflective rails + orange hard hat
      paintBaseUniform('#1e3a5f', ['#1e293b', '#263449', '#192231'], '#292524', ['#1e3a5f', '#284973'], '#f97316', '#78350f');
      // High-vis lime vest across torso + back
      fillDither(ctx, rand, ['#84cc16', '#65a30d', '#a3e635'], 6, 44, 8, 10);
      fillDither(ctx, rand, ['#84cc16', '#65a30d'], 20, 44, 8, 10);
      // Silver reflective rail stripes on front & back
      px(ctx, 6, 47, '#e2e8f0', 8, 1);
      px(ctx, 6, 51, '#e2e8f0', 8, 1);
      px(ctx, 8, 44, '#f8fafc', 1, 10);
      px(ctx, 11, 44, '#f8fafc', 1, 10);
      px(ctx, 20, 47, '#e2e8f0', 8, 1);
      paintBelt('#334155', '#38bdf8', 53);
      // Safety orange helmet + cyan visor stripe
      paintCap('#ea580c', '#c2410c', 4, '#38bdf8');
      px(ctx, 40, 11, '#1e293b', 8, 1);
      break;
    }

    case 'landscape_architect': {
      // Quilted moss-sage field jacket, terracotta seed pouches & cream rolled sleeves
      paintBaseUniform('#fef3c7', ['#3f6212', '#365314', '#4d7c0f'], '#451a03', ['#d6ccb8', '#c8bc9e'], '#84cc16');
      // Criss-cross linen harness + terracotta seed pockets
      px(ctx, 7, 44, '#d6c7a9', 1, 8);
      px(ctx, 12, 44, '#d6c7a9', 1, 8);
      px(ctx, 9, 44, '#bef264', 2, 2); // mossy neck kerchief
      px(ctx, 6, 53, '#9a3412', 3, 4);
      px(ctx, 11, 53, '#9a3412', 3, 4);
      paintBelt('#5c3d1e', '#a3e635', 51);
      // Earthy green sun-cap w/ blossom badge & wide brim
      paintCap('#4d7c0f', '#a16207', 3, '#f472b6');
      paintHatRim('#4d7c0f', '#365314', 1);
      break;
    }

    case 'redstone_machinist': {
      // Oil-dark tinkerer trenchcoat, glowing redstone chest core & copper brass goggles on forehead
      paintBaseUniform('#374151', ['#1f2937', '#181f29', '#2b3544'], '#111827', ['#2b3544', '#1f2937'], '#ef4444', '#991b1b');
      // Redstone copper harness straps
      px(ctx, 7, 44, '#b45309', 1, 8);
      px(ctx, 12, 44, '#b45309', 1, 8);
      // Glowing redstone capacitor gauge on chest
      px(ctx, 8, 45, '#451a03', 4, 4);
      px(ctx, 9, 46, '#dc2626', 2, 2);
      px(ctx, 9, 46, '#fca5a5', 1, 1);
      paintBelt('#78350f', '#ef4444', 51);
      // Brass cap + forehead welding goggles (dual cyan lenses bridged in brass!)
      paintCap('#7f1d1d', '#b45309', 3);
      px(ctx, 32, 10, '#374151', 32, 1);
      px(ctx, 40, 9, BRASS[1], 8, 3);
      px(ctx, 41, 10, '#38bdf8', 2, 2);
      px(ctx, 45, 10, '#38bdf8', 2, 2);
      px(ctx, 41, 10, '#e0f2fe', 1, 1);
      px(ctx, 45, 10, '#e0f2fe', 1, 1);
      break;
    }

    case 'lumberjack': {
      // Classic crimson-and-black buffalo plaid flannel shirt + leather suspenders + pine-green trousers!
      paintBaseUniform('#991b1b', ['#1f3d2b', '#183022', '#264b35'], '#3b2312', ['#b91c1c', '#1c1917'], '#d97706', '#5c3d1e');
      // Buffalo plaid grid on chest (6..13, 44..51), sides, back & sleeves
      const drawPlaid = (x0: number, y0: number, w: number, h: number) => {
        for (let y = y0; y < y0 + h; y++) {
          for (let x = x0; x < x0 + w; x++) {
            const gx = Math.floor(x / 2) % 2;
            const gy = Math.floor(y / 2) % 2;
            px(ctx, x, y, gx === gy ? '#b91c1c' : gx === 1 ? '#7f1d1d' : '#18181b');
          }
        }
      };
      drawPlaid(0, 44, 28, 9);
      drawPlaid(16, 26, 28, 8);
      drawPlaid(44, 26, 16, 7);
      drawPlaid(40, 42, 20, 4);
      // Heavy leather suspenders + brass buckles
      px(ctx, 7, 44, '#5c3d1e', 1, 8);
      px(ctx, 12, 44, '#5c3d1e', 1, 8);
      px(ctx, 7, 50, BRASS_HI, 1, 1);
      px(ctx, 12, 50, BRASS_HI, 1, 1);
      paintBelt('#3c2415', BRASS_HI, 52);
      // Fur-trimmed crimson trapper cap with warm fleece ear flaps down sides
      paintCap('#b91c1c', '#451a03', 3);
      px(ctx, 32, 10, '#d6b48a', 32, 2); // furry brow trim
      px(ctx, 36, 11, '#991b1b', 4, 5); // right ear flap
      px(ctx, 37, 12, '#d6b48a', 2, 3);
      px(ctx, 48, 11, '#991b1b', 4, 5); // left ear flap
      px(ctx, 49, 12, '#d6b48a', 2, 3);
      break;
    }

    case 'quartermaster': {
      // Crisp navy guild coat with diagonal leather courier satchel strap & emerald seal clasp
      paintBaseUniform('#f1f5f9', ['#1e293b', '#273549', '#17202e'], '#1c1917', ['#273549', '#1e293b'], '#fbbf24');
      // Open crimson lapels showing ivory collared shirt
      px(ctx, 9, 44, '#f8fafc', 2, 6);
      px(ctx, 8, 44, '#b91c1c', 1, 7);
      px(ctx, 11, 44, '#b91c1c', 1, 7);
      // Diagonal courier satchel strap + emerald wax seal
      for (let i = 0; i < 8; i++) {
        px(ctx, 6 + i, 44 + i, '#78350f', 2, 1);
      }
      px(ctx, 9, 47, '#10b981', 2, 2);
      paintBelt('#451a03', BRASS_HI, 51);
      paintCap('#1e293b', '#b91c1c', 3, '#fbbf24');
      break;
    }

    case 'shipwright': {
      // Horizontal navy/white Breton striped sailor shirt under waxed teal harbor coat + officer cap
      paintBaseUniform('#f8fafc', ['#164e63', '#0e7490', '#155e75'], '#1c1917', ['#f8fafc', '#1e3a8a'], '#f8fafc');
      // Sailor stripes on inner chest & cuffs/sleeves
      for (let y = 44; y <= 50; y++) {
        px(ctx, 8, y, y % 2 === 0 ? '#f8fafc' : '#1e3a8a', 4, 1);
      }
      for (let y = 26; y < 33; y++) {
        px(ctx, 44, y, y % 2 === 0 ? '#f8fafc' : '#1e3a8a', 16, 1);
      }
      for (let y = 42; y < 46; y++) {
        px(ctx, 40, y, y % 2 === 0 ? '#f8fafc' : '#1e3a8a', 20, 1);
      }
      paintBelt('#a16207', BRASS_HI, 51);
      // White naval captain cap crown with dark visor rim & gold anchor dot
      paintCap('#f8fafc', '#0f172a', 3, '#eab308');
      px(ctx, 40, 10, '#0f172a', 8, 1);
      break;
    }

    case 'master_baker': {
      // Crisp double-breasted white chef jacket + crimson neckerchief + warm tan flour apron + chef toque
      paintBaseUniform('#ffffff', ['#f8fafc', '#f1f5f9', '#e2e8f0'], '#3f2e21', ['#ffffff', '#e2e8f0'], '#dc2626');
      // Crimson neckerchief knot at collar
      px(ctx, 8, 44, '#dc2626', 4, 2);
      px(ctx, 9, 46, '#b91c1c', 2, 2);
      // Double-breasted button rows
      for (const y of [47, 49, 51]) {
        px(ctx, 8, y, '#475569', 1, 1);
        px(ctx, 11, y, '#475569', 1, 1);
      }
      // Warm tan flour apron lower half
      fillDither(ctx, rand, ['#d9a05b', '#e5b270', '#c88c48'], 6, 52, 8, 10);
      paintBelt('#b45309', '#f8fafc', 51);
      // Tall crisp white pleated toque band
      paintCap('#ffffff', '#e2e8f0', 4);
      for (const pxX of [41, 43, 45]) {
        px(ctx, pxX, 8, '#cbd5e1', 1, 3);
      }
      break;
    }

    case 'town_banker': {
      // Tailored emerald waistcoat + crimson tie + gold pocket-watch chain + silk top-hat band & brass monocle!
      paintBaseUniform('#f8fafc', ['#064e3b', '#065f46', '#047857'], '#18181b', ['#064e3b', '#054434'], '#fbbf24');
      // White vest triangle + red cravat tie
      px(ctx, 8, 44, '#f8fafc', 4, 5);
      px(ctx, 9, 44, '#dc2626', 2, 6);
      // Diagonal gold watch chain
      px(ctx, 7, 50, '#fbbf24', 2, 1);
      px(ctx, 9, 51, '#facc15', 2, 1);
      px(ctx, 11, 50, '#fbbf24', 2, 1);
      paintBelt('#18181b', '#fbbf24', 52);
      // Dark silk hat band w/ emerald ribbon + brass monocle framing right eye (41..42, 12)!
      paintCap('#18181b', '#10b981', 3, '#fbbf24');
      paintHatRim('#18181b', '#10b981', 3);
      px(ctx, 41, 11, '#fbbf24', 2, 1);
      px(ctx, 40, 12, '#fbbf24', 1, 4);
      px(ctx, 43, 12, '#fbbf24', 1, 2);
      px(ctx, 41, 14, '#f59e0b', 2, 1);
      break;
    }

    case 'postal_carrier': {
      // Cobalt postman uniform + crisp airmail red-white-blue trim + diagonal brown leather mailbag strap
      paintBaseUniform('#e0f2fe', ['#1d4ed8', '#2563eb', '#1e40af'], '#1e293b', ['#2563eb', '#1d4ed8'], '#f8fafc');
      // Airmail stripes on forearms
      px(ctx, 40, 42, '#ef4444', 20, 1);
      px(ctx, 40, 43, '#f8fafc', 20, 1);
      px(ctx, 40, 44, '#1d4ed8', 20, 1);
      // Diagonal leather mailbag strap
      for (let i = 0; i < 8; i++) {
        px(ctx, 13 - i, 44 + i, '#78350f', 2, 1);
      }
      px(ctx, 8, 45, '#f8fafc', 4, 2); // crisp collar
      paintBelt('#451a03', '#f8fafc', 52);
      paintCap('#1d4ed8', '#e0f2fe', 3, '#ef4444');
      break;
    }

    case 'beekeeper': {
      // Quilted cream canvas bee suit + honey-amber sash + delicate veil mesh weave over face
      paintBaseUniform('#fef3c7', ['#efe4c8', '#e7d8b5', '#f5ebd1'], '#5c3d1e', ['#efe4c8', '#dfcfa8'], '#f59e0b', '#78350f');
      // Honey-comb pocket & gold sash
      px(ctx, 7, 46, '#f59e0b', 6, 3);
      px(ctx, 9, 46, '#fde047', 2, 2);
      paintBelt('#b45309', '#facc15', 51);
      // Warm straw crown + wide straw brim + protective veil mesh keeping eyes clear
      paintCap('#d9ba57', '#b45309', 3);
      paintHatRim('#d9ba57', '#b45309', 1);
      for (let y = 11; y <= 16; y++) {
        for (let x = 40; x < 48; x++) {
          if ((x + y) % 2 === 0 && !(y === 12 && (x === 41 || x === 42 || x === 45 || x === 46))) {
            px(ctx, x, y, 'rgba(255,250,235,0.58)');
          }
        }
      }
      break;
    }

    case 'fisherman_captain': {
      // Bright yellow waterproof oilskin raincoat + storm sou'wester hat + dark green rubber deck boots
      paintBaseUniform('#1e3a8a', ['#eab308', '#ca8a04', '#facc15'], '#14532d', ['#eab308', '#ca8a04'], '#0f172a');
      // Navy striped sweater peeking at neck + vertical storm placket buttons
      px(ctx, 8, 44, '#1e3a8a', 4, 2);
      px(ctx, 8, 45, '#f8fafc', 4, 1);
      for (let y = 47; y <= 57; y += 2) {
        px(ctx, 9, y, '#0f172a', 2, 1);
      }
      // Tall green sea boots on both outer robe and legs UV
      fillDither(ctx, rand, ['#14532d', '#166534'], 0, 56, 28, 8);
      fillDither(ctx, rand, ['#14532d', '#166534'], 0, 29, 16, 6);
      px(ctx, 0, 35, '#0b2b18', 16, 3);
      paintBelt('#0f172a', '#94a3b8', 51);
      paintCap('#eab308', '#1e3a8a', 4);
      paintHatRim('#eab308', '#ca8a04', 1);
      break;
    }

    case 'herbalist': {
      // Deep forest-moss apothecary robe + diagonal leather bandolier carrying glowing red, green & cyan elixir vials
      paintBaseUniform('#3f2e21', ['#14532d', '#166534', '#0f3d21'], '#291c12', ['#166534', '#14532d'], '#a855f7');
      // Leather potion bandolier + 3 bright elixir vials across chest
      for (let i = 0; i < 8; i++) {
        px(ctx, 6 + i, 44 + i, '#5c3d1e', 2, 1);
      }
      px(ctx, 7, 45, '#f43f5e', 1, 2); // ruby vial
      px(ctx, 9, 47, '#38bdf8', 1, 2); // mana vial
      px(ctx, 11, 49, '#4ade80', 1, 2); // herb vial
      // Plum hem embroidery
      px(ctx, 0, 57, '#7e22ce', 28, 2);
      paintBelt('#451a03', '#34d399', 52);
      // Deep forest botanical hood framing head sides & brow
      paintCap('#14532d', '#f43f5e', 3);
      px(ctx, 38, 10, '#14532d', 2, 7);
      px(ctx, 48, 10, '#14532d', 2, 7);
      break;
    }

    case 'master_gardener': {
      // Lime-olive striped overalls over warm ivory shirt + terracotta trowel apron + flower straw band
      paintBaseUniform('#fef3c7', ['#4d7c0f', '#65a30d', '#3f6212'], '#5c3d1e', ['#fef3c7', '#fde68a'], '#65a30d');
      // Ivory upper chest peeking cleanly around overall straps
      fillDither(ctx, rand, ['#fef3c7', '#fde68a'], 6, 44, 8, 5);
      px(ctx, 7, 44, '#4d7c0f', 1, 6);
      px(ctx, 12, 44, '#4d7c0f', 1, 6);
      px(ctx, 8, 48, '#65a30d', 4, 3);
      // Terracotta gardening pocket at front lower apron
      px(ctx, 7, 53, '#9a3412', 6, 4);
      px(ctx, 9, 53, '#fbbf24', 2, 1);
      paintBelt('#78350f', '#f472b6', 51);
      // Straw hat crown w/ wide brim & floral pink/yellow blossom dots
      paintCap('#d9ba57', '#65a30d', 3);
      paintHatRim('#d9ba57', '#65a30d', 1);
      px(ctx, 41, 9, '#f472b6', 2, 2);
      px(ctx, 45, 9, '#fde047', 2, 1);
      break;
    }

    case 'siege_tinker': {
      // Heavy riveted iron & dark-leather brigandine + burnt-orange pauldrons + steel visor helmet
      paintBaseUniform('#334155', ['#3f2e21', '#2c2017', '#4f3a29'], '#1e293b', ['#475569', '#334155'], '#f97316', '#475569');
      // Burnt-orange shoulder armor plates + riveted steel chest buckle
      px(ctx, 6, 44, '#ea580c', 8, 2);
      px(ctx, 8, 47, '#94a3b8', 4, 3);
      px(ctx, 7, 46, '#cbd5e1', 1, 1);
      px(ctx, 12, 46, '#cbd5e1', 1, 1);
      // Crossbow bolt quiver tips on waist
      px(ctx, 6, 51, '#fbbf24', 2, 3);
      px(ctx, 12, 51, '#fbbf24', 2, 3);
      paintBelt('#1e293b', '#f97316', 52);
      // Riveted steel helmet + noseguard
      paintCap('#64748b', '#ea580c', 4);
      px(ctx, 43, 10, '#94a3b8', 2, 2);
      break;
    }

    case 'scout_guide': {
      // Deep-violet asymmetric ranger cloak + leather tunic + brass compass + pointed hood framing face
      paintBaseUniform('#5c4033', ['#4c1d95', '#5b21b6', '#3b0764'], '#291c12', ['#5b21b6', '#4c1d95'], '#38bdf8');
      // Diagonal brown leather scout chest peeking beneath cloak
      fillDither(ctx, rand, ['#5c4033', '#6b4b3c'], 6, 49, 8, 12);
      for (let i = 0; i < 8; i++) {
        px(ctx, 6 + i, 44 + Math.floor(i * 0.7), '#4c1d95', 8 - i, 1);
      }
      px(ctx, 9, 46, '#fbbf24', 2, 2); // compass brooch
      paintBelt('#3b2312', '#38bdf8', 51);
      // Full violet ranger hood wrapping sides/back/forehead
      paintCap('#4c1d95', '#38bdf8', 3);
      px(ctx, 32, 8, '#4c1d95', 8, 9);
      px(ctx, 48, 8, '#4c1d95', 16, 9);
      px(ctx, 40, 8, '#5b21b6', 8, 3);
      break;
    }

    case 'archivist': {
      // Ink-navy & burgundy academic scholar robe with vertical stole + gold wire spectacles over eyes!
      paintBaseUniform('#f3e8d2', ['#1e3a5f', '#172d4a', '#264875'], '#271a12', ['#1e3a5f', '#172d4a'], '#fbbf24');
      // Wide burgundy scholar stole down left & right chest
      px(ctx, 7, 44, '#7f1d1d', 2, 16);
      px(ctx, 11, 44, '#7f1d1d', 2, 16);
      px(ctx, 9, 44, '#f5ebd6', 2, 5);
      // Quill feather tip & ink pouch
      px(ctx, 12, 46, '#f8fafc', 1, 3);
      paintBelt('#7f1d1d', '#fbbf24', 52);
      // Velvet plum cap + crisp gold spectacles framing eyes (41..42, 12) and (45..46, 12)
      paintCap('#581c87', '#fbbf24', 3);
      px(ctx, 40, 11, '#fbbf24', 3, 1);
      px(ctx, 43, 12, '#d97706', 2, 1);
      px(ctx, 45, 11, '#fbbf24', 3, 1);
      px(ctx, 40, 12, '#fbbf24', 1, 2);
      px(ctx, 43, 12, '#fbbf24', 2, 1);
      px(ctx, 47, 12, '#fbbf24', 1, 2);
      px(ctx, 41, 13, '#fbbf24', 2, 1);
      px(ctx, 45, 13, '#fbbf24', 2, 1);
      break;
    }

    default: {
      // Midnight-indigo arcane mantle + glowing lavender rune motifs + silver moon clasp + gilded crown band
      paintBaseUniform('#312e81', ['#1e1b4b', '#272262', '#312e81'], '#1e1b4b', ['#312e81', '#1e1b4b'], '#c084fc');
      // Arcane lavender V-stole + silver moon clasp
      px(ctx, 7, 44, '#6d28d9', 1, 14);
      px(ctx, 12, 44, '#6d28d9', 1, 14);
      px(ctx, 9, 46, '#e2e8f0', 2, 2);
      // Glowing rune stars along skirt hem
      for (const [rx, ry] of [[7, 56], [11, 58], [9, 60], [22, 56], [25, 59]]) {
        px(ctx, rx, ry, '#c084fc', 1, 1);
        px(ctx, rx, ry - 1, '#f5d0fe', 1, 1);
      }
      // Potion flasks on waist belt
      paintBelt('#4c1d95', '#e879f9', 51);
      px(ctx, 6, 52, '#38bdf8', 2, 2);
      px(ctx, 12, 52, '#e879f9', 2, 2);
      // Midnight-indigo enchanter crown w/ glowing amethyst gem
      paintCap('#1e1b4b', '#c084fc', 3, '#f5d0fe');
      break;
    }
  }
}

/* ─────────────────────────── Workforce Codex Tome (16×16) ─────────────────────────── */

function drawCodexItem(ctx: CanvasRenderingContext2D) {
  const rand = makeRng(hashSeed('item:workforce_codex'));
  ctx.clearRect(0, 0, 16, 16);

  // Drop silhouette border
  px(ctx, 2, 2, '#0b1826', 12, 13);
  // Leather spine & navy-slate cloth cover
  fillDither(ctx, rand, ['#1a3552', '#1f4062', '#152c44'], 3, 2, 10, 12);
  fillDither(ctx, rand, ['#0f2338', '#142d47'], 2, 2, 2, 12);
  // Fanned cream pages on bottom edge
  fillDither(ctx, rand, PARCHMENT, 3, 13, 10, 1);
  // Gilded brass corner clasps & frame trim
  px(ctx, 2, 2, BRASS_HI, 3, 1);
  px(ctx, 11, 2, BRASS_HI, 3, 1);
  px(ctx, 2, 12, BRASS[1], 3, 1);
  px(ctx, 11, 12, BRASS[1], 3, 1);
  px(ctx, 13, 2, BRASS[0], 1, 11);
  // Center embossed emerald & gold guild diamond
  px(ctx, 6, 5, BRASS[1], 4, 6);
  px(ctx, 7, 6, '#10b981', 2, 4);
  px(ctx, 7, 6, '#a7f3d0', 1, 2);
  // Trailing silk bookmark ribbon
  px(ctx, 7, 14, '#b91c1c', 2, 2);
}

/* ─────────────────────────── 64×64 Guild Crest Icon & Banner ─────────────────────────── */

function drawIcon(ctx: CanvasRenderingContext2D) {
  const rand = makeRng(hashSeed('icon:villageworkforce:v2'));

  // 1. Deep navy woven tapestry background with subtle vertical banner folds
  const tapestry = ['#15263c', '#1a2f4a', '#1e3656', '#132135'] as const;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const weave = (x + y) % 2 === 0;
      const fold = x < 8 || x > 55 ? -8 : x >= 24 && x <= 40 ? 6 : 0;
      const base = pick(tapestry, rand);
      px(ctx, x, y, weave ? shade(base, fold - 5) : shade(base, fold));
    }
  }

  // 2. Ornate double-beveled antique gold & iron border frame
  px(ctx, 0, 0, '#0c131d', 64, 64);
  fillDither(ctx, rand, ['#182b42', '#1d3450', '#142438'], 4, 4, 56, 56);
  // Outer brass bezel
  px(ctx, 2, 2, BRASS_DARK, 60, 2);
  px(ctx, 2, 60, BRASS_DARK, 60, 2);
  px(ctx, 2, 2, BRASS_DARK, 2, 60);
  px(ctx, 60, 2, BRASS_DARK, 2, 60);
  px(ctx, 3, 3, BRASS_HI, 58, 2);
  px(ctx, 3, 3, BRASS_HI, 2, 58);
  px(ctx, 3, 59, BRASS[0], 58, 2);
  px(ctx, 59, 3, BRASS[0], 2, 58);
  // Riveted corner bosses
  for (const [cx, cy] of [[1, 1], [57, 1], [1, 57], [57, 57]]) {
    px(ctx, cx, cy, BRASS_DARK, 6, 6);
    px(ctx, cx + 1, cy + 1, BRASS_HI, 4, 4);
    px(ctx, cx + 2, cy + 2, '#fff9d6', 2, 2);
    px(ctx, cx + 4, cy + 4, BRASS[0], 1, 1);
  }

  // 3. Four shaded, dithered guild shield quadrants
  const drawQuad = (x: number, y: number, pal: readonly string[], dark: string, hi: string) => {
    px(ctx, x - 1, y - 1, '#0d1520', 22, 22);
    fillDither(ctx, rand, pal, x, y, 20, 20);
    px(ctx, x, y, hi, 20, 1);
    px(ctx, x, y, hi, 1, 20);
    px(ctx, x, y + 19, dark, 20, 1);
    px(ctx, x + 19, y, dark, 1, 20);
  };

  // Top-Left: Engineering (forged warm amber-oak & iron pickaxe)
  drawQuad(9, 9, ['#8b4c1a', '#9c561f', '#783f15'], '#4e270b', '#c67c3a');
  // Mini pixel pickaxe
  px(ctx, 13, 21, '#3b2410', 3, 3);
  px(ctx, 15, 19, '#5e391b', 3, 3);
  px(ctx, 17, 17, '#7d4e25', 3, 3);
  px(ctx, 19, 15, '#9b6432', 3, 3);
  px(ctx, 14, 12, IRON_DARK, 10, 3);
  px(ctx, 15, 13, IRON_HI, 7, 2);
  px(ctx, 21, 14, IRON[1], 4, 4);
  px(ctx, 23, 17, IRON_DARK, 2, 4);

  // Top-Right: Logistics (deep royal sapphire & glowing emerald)
  drawQuad(35, 9, ['#1a4173', '#1f4d87', '#15345e'], '#0e2240', '#3d74b8');
  // Mini faceted emerald
  px(ctx, 42, 13, '#064e3b', 6, 12);
  px(ctx, 40, 16, '#047857', 10, 6);
  px(ctx, 42, 14, '#10b981', 6, 10);
  px(ctx, 43, 15, '#6ee7b7', 3, 5);
  px(ctx, 44, 15, '#d1fae5', 1, 2);

  // Bottom-Left: Nature (lush moss green & golden honeycomb)
  drawQuad(9, 35, ['#1c6334', '#22753f', '#17522b'], '#0f361c', '#45a664');
  // Mini golden honeycomb cluster
  px(ctx, 14, 40, '#92400e', 10, 10);
  px(ctx, 15, 41, '#f59e0b', 8, 8);
  px(ctx, 16, 42, '#fde047', 3, 3);
  px(ctx, 20, 42, '#d97706', 2, 2);
  px(ctx, 18, 45, '#d97706', 3, 3);
  px(ctx, 16, 42, '#fef9c3', 1, 1);

  // Bottom-Right: Defense & Lore (deepslate-plum & glowing amethyst crystal)
  drawQuad(35, 35, ['#43256d', '#4f2c80', '#361d59'], '#221238', '#7d54b8');
  // Mini glowing amethyst rune crystal
  px(ctx, 44, 39, '#4c1d95', 3, 12);
  px(ctx, 41, 42, '#6d28d9', 9, 6);
  px(ctx, 43, 40, '#a855f7', 5, 10);
  px(ctx, 44, 41, '#e9d5ff', 3, 4);
  px(ctx, 45, 42, '#ffffff', 1, 2);

  // 4. Beveled antique gold cross mullions separating guilds
  px(ctx, 30, 6, BRASS_DARK, 4, 52);
  px(ctx, 6, 30, BRASS_DARK, 52, 4);
  px(ctx, 31, 6, BRASS[1], 2, 52);
  px(ctx, 6, 31, BRASS[1], 52, 2);
  px(ctx, 31, 6, BRASS_HI, 1, 52);
  px(ctx, 6, 31, BRASS_HI, 52, 1);

  // 5. Central riveted Guild Seal medallion with cast shadow
  shadow(ctx, 25, 25, 16, 16, 0.4);
  px(ctx, 24, 24, BRASS_DARK, 16, 16);
  px(ctx, 25, 25, BRASS_HI, 14, 14);
  px(ctx, 26, 26, BRASS[0], 12, 12);
  fillDither(ctx, rand, PARCHMENT, 27, 27, 10, 10);
  // Crisp inner compass star
  px(ctx, 31, 28, '#1e3a5f', 2, 8);
  px(ctx, 28, 31, '#1e3a5f', 8, 2);
  px(ctx, 30, 30, BRASS[1], 4, 4);
  px(ctx, 31, 31, '#fff9d6', 2, 2);
}

export function renderWorkforceTextureCanvas(id: string): HTMLCanvasElement {
  const spec = WORKFORCE_TEXTURE_SPECS.find((t) => t.id === id) ?? WORKFORCE_TEXTURE_SPECS[0];
  const canvas = document.createElement('canvas');
  canvas.width = spec.size;
  canvas.height = spec.size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  if (spec.kind === 'icon') {
    drawIcon(ctx);
  } else if (spec.kind === 'item') {
    drawCodexItem(ctx);
  } else if (spec.specialistId) {
    const s = SPECIALIST_SPECS.find((x) => x.id === spec.specialistId);
    if (s) {
      if (spec.kind === 'workstation_top') drawWorkstationTop(ctx, s);
      else if (spec.kind === 'workstation_side') drawWorkstationSide(ctx, s);
      else if (spec.kind === 'villager') drawVillagerOverlay(ctx, s);
    }
  }
  return canvas;
}

export function renderWorkforceTextureDataUrl(id: string): string {
  if (typeof document === 'undefined') return '';
  return renderWorkforceTextureCanvas(id).toDataURL('image/png');
}
