export type GolemSizeId = 'small' | 'regular' | 'big' | 'large';

export type GolemOreId =
  | 'iron'
  | 'coal'
  | 'copper'
  | 'gold'
  | 'redstone'
  | 'lapis'
  | 'quartz'
  | 'amethyst'
  | 'emerald'
  | 'diamond'
  | 'netherite'
  | 'bronze'
  | 'rose_gold'
  | 'starforge';

export interface GolemSizeSpec {
  id: GolemSizeId;
  enumName: string;
  label: string;
  renderScale: number;
  healthMult: number;
  damageMult: number;
  speedMult: number;
  oreBlocks: number;
  clearanceNote: string;
  patternRows: string[];
  summary: string;
}

export interface GolemOreSpec {
  id: GolemOreId;
  enumName: string;
  label: string;
  blockId: string;
  blockLabel: string;
  repairItemId: string;
  repairLabel: string;
  swatchHex: string;
  tintHex: number;
  shadowHex: number;
  highlightHex: number;
  healthMult: number;
  damageMult: number;
  speedMult: number;
  armor: number;
  knockbackResist: number;
  metalness: number;
  roughness: number;
  emissiveHex: number;
  emissiveIntensity: number;
  fireImmune: boolean;
  role: string;
  ability: string;
  isAlloy?: boolean;
  mixSummary?: string;
}

export const GOLEM_SIZES: GolemSizeSpec[] = [
  {
    id: 'small',
    enumName: 'SMALL',
    label: 'Small',
    renderScale: 0.7,
    healthMult: 0.7,
    damageMult: 0.78,
    speedMult: 1.16,
    oreBlocks: 2,
    clearanceNote: 'Fits cleanly through standard village doorways.',
    patternRows: [' P ', ' O ', ' O '],
    summary: 'Fast compact scout built from a 1×2 ore pillar + Carved Pumpkin.',
  },
  {
    id: 'regular',
    enumName: 'REGULAR',
    label: 'Regular',
    renderScale: 1.0,
    healthMult: 1.0,
    damageMult: 1.0,
    speedMult: 1.0,
    oreBlocks: 4,
    clearanceNote: 'Standard 1×3×3 open air clearance.',
    patternRows: [' P ', 'OOO', ' O '],
    summary: 'Classic vanilla T-shape built from 4 ore blocks + Carved Pumpkin.',
  },
  {
    id: 'big',
    enumName: 'BIG',
    label: 'Big',
    renderScale: 1.25,
    healthMult: 1.55,
    damageMult: 1.28,
    speedMult: 0.9,
    oreBlocks: 6,
    clearanceNote: 'Needs 3×4 open space with clear headroom.',
    patternRows: [' P ', 'OOO', ' O ', 'O O'],
    summary: 'Reinforced twin-leg guardian built from 6 ore blocks + Carved Pumpkin.',
  },
  {
    id: 'large',
    enumName: 'LARGE',
    label: 'Large',
    renderScale: 1.55,
    healthMult: 2.2,
    damageMult: 1.55,
    speedMult: 0.8,
    oreBlocks: 9,
    clearanceNote: 'Needs 3×5 open space — blocked spawns keep your blocks safe.',
    patternRows: [' P ', 'OOO', 'OOO', 'OOO'],
    summary: 'Monumental 3×3 wall Titan built from 9 ore blocks + Carved Pumpkin.',
  },
];

export const GOLEM_ORES: GolemOreSpec[] = [
  {
    id: 'iron',
    enumName: 'IRON',
    label: 'Iron',
    blockId: 'minecraft:iron_block',
    blockLabel: 'Block of Iron',
    repairItemId: 'minecraft:iron_ingot',
    repairLabel: 'Iron Ingot',
    swatchHex: '#d8d3cb',
    tintHex: 0xd8d3cb,
    shadowHex: 0x7a7670,
    highlightHex: 0xf4f1ec,
    healthMult: 1.0,
    damageMult: 1.0,
    speedMult: 1.0,
    armor: 0,
    knockbackResist: 1.0,
    metalness: 0.25,
    roughness: 0.72,
    emissiveHex: 0x000000,
    emissiveIntensity: 0,
    fireImmune: false,
    role: 'Balanced Baseline',
    ability: 'Classic village protector; uses bundled Male, Female & Baby textures.',
  },
  {
    id: 'coal',
    enumName: 'COAL',
    label: 'Coal',
    blockId: 'minecraft:coal_block',
    blockLabel: 'Block of Coal',
    repairItemId: 'minecraft:coal',
    repairLabel: 'Coal',
    swatchHex: '#353942',
    tintHex: 0x353942,
    shadowHex: 0x1e2026,
    highlightHex: 0x565b68,
    healthMult: 0.8,
    damageMult: 0.88,
    speedMult: 1.08,
    armor: 0,
    knockbackResist: 0.6,
    metalness: 0.1,
    roughness: 0.88,
    emissiveHex: 0x000000,
    emissiveIntensity: 0,
    fireImmune: false,
    role: 'Early-Game Scout',
    ability: 'Cheap starter guardian for new villages and mineshafts.',
  },
  {
    id: 'copper',
    enumName: 'COPPER',
    label: 'Copper',
    blockId: 'minecraft:copper_block',
    blockLabel: 'Block of Copper',
    repairItemId: 'minecraft:copper_ingot',
    repairLabel: 'Copper Ingot',
    swatchHex: '#c6673d',
    tintHex: 0xc6673d,
    shadowHex: 0x73331c,
    highlightHex: 0xea9668,
    healthMult: 0.92,
    damageMult: 0.96,
    speedMult: 1.12,
    armor: 2,
    knockbackResist: 0.8,
    metalness: 0.48,
    roughness: 0.46,
    emissiveHex: 0x000000,
    emissiveIntensity: 0,
    fireImmune: false,
    role: 'Fast Patrol',
    ability: 'Quicker patrol stride with light riveted bronze plating.',
  },
  {
    id: 'gold',
    enumName: 'GOLD',
    label: 'Gold',
    blockId: 'minecraft:gold_block',
    blockLabel: 'Block of Gold',
    repairItemId: 'minecraft:gold_ingot',
    repairLabel: 'Gold Ingot',
    swatchHex: '#eab11e',
    tintHex: 0xeab11e,
    shadowHex: 0x9c610b,
    highlightHex: 0xffe04a,
    healthMult: 0.85,
    damageMult: 0.95,
    speedMult: 1.2,
    armor: 2,
    knockbackResist: 0.7,
    metalness: 0.62,
    roughness: 0.3,
    emissiveHex: 0x2a1800,
    emissiveIntensity: 0.08,
    fireImmune: false,
    role: 'Swift Prestige',
    ability: 'Fastest golem tier for rapid village response.',
  },
  {
    id: 'redstone',
    enumName: 'REDSTONE',
    label: 'Redstone',
    blockId: 'minecraft:redstone_block',
    blockLabel: 'Block of Redstone',
    repairItemId: 'minecraft:redstone',
    repairLabel: 'Redstone Dust',
    swatchHex: '#c92222',
    tintHex: 0xbd1b1b,
    shadowHex: 0x610b0c,
    highlightHex: 0xff5a3c,
    healthMult: 0.98,
    damageMult: 1.15,
    speedMult: 1.05,
    armor: 1,
    knockbackResist: 0.9,
    metalness: 0.16,
    roughness: 0.56,
    emissiveHex: 0x99120e,
    emissiveIntensity: 0.36,
    fireImmune: false,
    role: 'Shock Striker',
    ability: 'Energetic redstone-powered hits with heavy punch.',
  },
  {
    id: 'lapis',
    enumName: 'LAPIS',
    label: 'Lapis Lazuli',
    blockId: 'minecraft:lapis_block',
    blockLabel: 'Block of Lapis Lazuli',
    repairItemId: 'minecraft:lapis_lazuli',
    repairLabel: 'Lapis Lazuli',
    swatchHex: '#2452b5',
    tintHex: 0x2452b5,
    shadowHex: 0x102566,
    highlightHex: 0x5c96f2,
    healthMult: 1.05,
    damageMult: 1.02,
    speedMult: 1.02,
    armor: 3,
    knockbackResist: 0.9,
    metalness: 0.26,
    roughness: 0.48,
    emissiveHex: 0x0d266e,
    emissiveIntensity: 0.2,
    fireImmune: false,
    role: 'Arcane Warder',
    ability: 'Resilient blue-stone defender with steady armor.',
  },
  {
    id: 'quartz',
    enumName: 'QUARTZ',
    label: 'Quartz',
    blockId: 'minecraft:quartz_block',
    blockLabel: 'Block of Quartz',
    repairItemId: 'minecraft:quartz',
    repairLabel: 'Nether Quartz',
    swatchHex: '#e8dfd3',
    tintHex: 0xe5dcd0,
    shadowHex: 0xa19588,
    highlightHex: 0xfcf8f2,
    healthMult: 1.02,
    damageMult: 1.1,
    speedMult: 1.04,
    armor: 2,
    knockbackResist: 0.9,
    metalness: 0.14,
    roughness: 0.42,
    emissiveHex: 0x000000,
    emissiveIntensity: 0,
    fireImmune: false,
    role: 'Fortress Sentry',
    ability: 'Bright mineral armor tuned for crisp Nether-style builds.',
  },
  {
    id: 'amethyst',
    enumName: 'AMETHYST',
    label: 'Amethyst',
    blockId: 'minecraft:amethyst_block',
    blockLabel: 'Block of Amethyst',
    repairItemId: 'minecraft:amethyst_shard',
    repairLabel: 'Amethyst Shard',
    swatchHex: '#8d52d9',
    tintHex: 0x884ed4,
    shadowHex: 0x451f75,
    highlightHex: 0xd09cff,
    healthMult: 1.06,
    damageMult: 1.08,
    speedMult: 1.08,
    armor: 3,
    knockbackResist: 0.95,
    metalness: 0.24,
    roughness: 0.34,
    emissiveHex: 0x451b7a,
    emissiveIntensity: 0.28,
    fireImmune: false,
    role: 'Crystal Sentinel',
    ability: 'Resonant geode plating blending agility and durability.',
  },
  {
    id: 'emerald',
    enumName: 'EMERALD',
    label: 'Emerald',
    blockId: 'minecraft:emerald_block',
    blockLabel: 'Block of Emerald',
    repairItemId: 'minecraft:emerald',
    repairLabel: 'Emerald',
    swatchHex: '#1da852',
    tintHex: 0x1da852,
    shadowHex: 0x0c542a,
    highlightHex: 0x6ae892,
    healthMult: 1.2,
    damageMult: 1.14,
    speedMult: 1.06,
    armor: 4,
    knockbackResist: 1.0,
    metalness: 0.32,
    roughness: 0.32,
    emissiveHex: 0x094722,
    emissiveIntensity: 0.18,
    fireImmune: false,
    role: 'Village Champion',
    ability: 'High-value trading-hall champion with solid armor and pace.',
  },
  {
    id: 'diamond',
    enumName: 'DIAMOND',
    label: 'Diamond',
    blockId: 'minecraft:diamond_block',
    blockLabel: 'Block of Diamond',
    repairItemId: 'minecraft:diamond',
    repairLabel: 'Diamond',
    swatchHex: '#31c7da',
    tintHex: 0x31c7da,
    shadowHex: 0x126c7d,
    highlightHex: 0x9ef6fa,
    healthMult: 1.65,
    damageMult: 1.42,
    speedMult: 1.02,
    armor: 8,
    knockbackResist: 1.0,
    metalness: 0.38,
    roughness: 0.24,
    emissiveHex: 0x0c5966,
    emissiveIntensity: 0.22,
    fireImmune: false,
    role: 'Armored Elite',
    ability: 'Heavy raid-stopper with high armor and hard hits.',
  },
  {
    id: 'netherite',
    enumName: 'NETHERITE',
    label: 'Netherite',
    blockId: 'minecraft:netherite_block',
    blockLabel: 'Block of Netherite',
    repairItemId: 'minecraft:netherite_ingot',
    repairLabel: 'Netherite Ingot',
    swatchHex: '#4a3b44',
    tintHex: 0x463841,
    shadowHex: 0x221a1f,
    highlightHex: 0x7b6772,
    healthMult: 2.35,
    damageMult: 1.75,
    speedMult: 0.96,
    armor: 12,
    knockbackResist: 1.0,
    metalness: 0.52,
    roughness: 0.38,
    emissiveHex: 0x24131c,
    emissiveIntensity: 0.16,
    fireImmune: true,
    role: 'Endgame Titan',
    ability: 'Fire & lava immune juggernaut with maximum armor and HP.',
  },
  {
    id: 'bronze',
    enumName: 'BRONZE',
    label: 'Bronze',
    blockId: 'golemfamily:bronze_block',
    blockLabel: 'Block of Bronze',
    repairItemId: 'golemfamily:bronze_ingot',
    repairLabel: 'Bronze Ingot',
    swatchHex: '#b87643',
    tintHex: 0xb87643,
    shadowHex: 0x5c361a,
    highlightHex: 0xe8b47d,
    healthMult: 1.15,
    damageMult: 1.12,
    speedMult: 1.12,
    armor: 3,
    knockbackResist: 0.92,
    metalness: 0.72,
    roughness: 0.34,
    emissiveHex: 0x3b220e,
    emissiveIntensity: 0.08,
    fireImmune: false,
    role: 'Mixed Alloy · Vanguard',
    ability: 'Shieldwall Tempo — crisp Resistance bursts with brisk patrol speed.',
    isAlloy: true,
    mixSummary: 'Copper + Iron + Coal',
  },
  {
    id: 'rose_gold',
    enumName: 'ROSE_GOLD',
    label: 'Rose Gold',
    blockId: 'golemfamily:rose_gold_block',
    blockLabel: 'Block of Rose Gold',
    repairItemId: 'golemfamily:rose_gold_ingot',
    repairLabel: 'Rose Gold Ingot',
    swatchHex: '#e08982',
    tintHex: 0xe08982,
    shadowHex: 0x7d3a3c,
    highlightHex: 0xffcfc4,
    healthMult: 1.08,
    damageMult: 1.10,
    speedMult: 1.22,
    armor: 3,
    knockbackResist: 0.85,
    metalness: 0.78,
    roughness: 0.24,
    emissiveHex: 0x6e2a38,
    emissiveIntensity: 0.14,
    fireImmune: false,
    role: 'Mixed Alloy · Mender',
    ability: 'Luminous Mender — fastest alloy; pulses Regeneration to nearby allies.',
    isAlloy: true,
    mixSummary: 'Gold + Copper + Redstone',
  },
  {
    id: 'starforge',
    enumName: 'STARFORGE',
    label: 'Starforge',
    blockId: 'golemfamily:starforge_block',
    blockLabel: 'Block of Starforge',
    repairItemId: 'golemfamily:starforge_ingot',
    repairLabel: 'Starforge Ingot',
    swatchHex: '#3ec7db',
    tintHex: 0x354d6e,
    shadowHex: 0x12192b,
    highlightHex: 0x9ef6ff,
    healthMult: 2.65,
    damageMult: 1.95,
    speedMult: 1.06,
    armor: 14,
    knockbackResist: 1.0,
    metalness: 0.85,
    roughness: 0.18,
    emissiveHex: 0x19a3c4,
    emissiveIntensity: 0.28,
    fireImmune: true,
    role: 'Apex Alloy · Sovereign',
    ability: 'Celestial Sovereign — fireproof shockwave defender granting Resistance II.',
    isAlloy: true,
    mixSummary: 'Netherite + Diamond + Gold + Lapis',
  },
];

export function getGolemSize(id: GolemSizeId): GolemSizeSpec {
  return GOLEM_SIZES.find((s) => s.id === id) ?? GOLEM_SIZES[1];
}

export function getGolemOre(id: GolemOreId): GolemOreSpec {
  return GOLEM_ORES.find((o) => o.id === id) ?? GOLEM_ORES[0];
}

export interface ComputedGolemStats {
  maxHealth: number;
  attackDamage: number;
  moveSpeed: number;
  armor: number;
  knockbackResist: number;
  renderScale: number;
  blockCost: number;
  fireImmune: boolean;
}

export function computeGolemStats(
  oreId: GolemOreId,
  sizeId: GolemSizeId,
  stage: 'BABY' | 'ADULT' | 'ELDER' = 'ADULT',
  gender: 'MALE' | 'FEMALE' = 'MALE',
): ComputedGolemStats {
  const ore = getGolemOre(oreId);
  const size = getGolemSize(sizeId);
  const stageHp = stage === 'BABY' ? 45 : stage === 'ELDER' ? 80 : 100;
  const stageDmg = stage === 'BABY' ? 7 : stage === 'ELDER' ? 12 : 15;
  const stageScale =
    stage === 'BABY' ? 0.55 : gender === 'FEMALE' ? 0.92 : stage === 'ELDER' ? 0.96 : 1.0;

  return {
    maxHealth: Math.max(15, Math.round(stageHp * size.healthMult * ore.healthMult)),
    attackDamage: Math.max(2, Number((stageDmg * size.damageMult * ore.damageMult).toFixed(1))),
    moveSpeed: Number((0.25 * size.speedMult * ore.speedMult).toFixed(3)),
    armor: ore.armor,
    knockbackResist: ore.knockbackResist,
    renderScale: Number((stageScale * size.renderScale).toFixed(2)),
    blockCost: size.oreBlocks,
    fireImmune: ore.fireImmune,
  };
}

type RgbTuple = [number, number, number];

const ORE_RAMP_STOPS: Record<Exclude<GolemOreId, 'iron'>, [RgbTuple, RgbTuple, RgbTuple, RgbTuple, RgbTuple]> = {
  coal: [
    [0x14, 0x15, 0x19],
    [0x23, 0x26, 0x2c],
    [0x35, 0x39, 0x42],
    [0x4c, 0x51, 0x5c],
    [0x6e, 0x74, 0x82],
  ],
  copper: [
    [0x44, 0x1a, 0x0d],
    [0x82, 0x36, 0x1c],
    [0xba, 0x57, 0x30],
    [0xd9, 0x7c, 0x4c],
    [0xf0, 0xa9, 0x78],
  ],
  gold: [
    [0x68, 0x3b, 0x06],
    [0xb8, 0x74, 0x10],
    [0xea, 0xb1, 0x1e],
    [0xff, 0xdd, 0x47],
    [0xff, 0xf6, 0xa8],
  ],
  redstone: [
    [0x3c, 0x07, 0x09],
    [0x7b, 0x10, 0x12],
    [0xbd, 0x1b, 0x1b],
    [0xe8, 0x37, 0x2a],
    [0xff, 0x82, 0x4f],
  ],
  lapis: [
    [0x0a, 0x15, 0x3d],
    [0x16, 0x32, 0x7e],
    [0x24, 0x52, 0xb5],
    [0x3f, 0x7c, 0xe0],
    [0x82, 0xb7, 0xff],
  ],
  quartz: [
    [0x86, 0x79, 0x6d],
    [0xc6, 0xbb, 0xaf],
    [0xe5, 0xdc, 0xd0],
    [0xf5, 0xef, 0xe6],
    [0xff, 0xff, 0xff],
  ],
  amethyst: [
    [0x2b, 0x12, 0x4a],
    [0x57, 0x2a, 0x91],
    [0x88, 0x4e, 0xd4],
    [0xb8, 0x7f, 0xf4],
    [0xf0, 0xdb, 0xff],
  ],
  emerald: [
    [0x06, 0x38, 0x1c],
    [0x10, 0x6b, 0x36],
    [0x1d, 0xa8, 0x52],
    [0x54, 0xdc, 0x7e],
    [0xbd, 0xff, 0xd4],
  ],
  diamond: [
    [0x0b, 0x46, 0x57],
    [0x16, 0x8c, 0xa3],
    [0x31, 0xc7, 0xda],
    [0x73, 0xed, 0xf0],
    [0xe2, 0xff, 0xff],
  ],
  netherite: [
    [0x17, 0x11, 0x15],
    [0x2c, 0x22, 0x28],
    [0x46, 0x38, 0x41],
    [0x67, 0x54, 0x5f],
    [0x96, 0x80, 0x8c],
  ],
  bronze: [
    [0x3a, 0x21, 0x0f],
    [0x6e, 0x3f, 0x1e],
    [0xa8, 0x67, 0x36],
    [0xd4, 0x95, 0x5b],
    [0xf2, 0xcb, 0x99],
  ],
  rose_gold: [
    [0x54, 0x20, 0x24],
    [0x94, 0x42, 0x47],
    [0xd4, 0x76, 0x74],
    [0xf2, 0xa8, 0x9f],
    [0xff, 0xe0, 0xd4],
  ],
  starforge: [
    [0x0d, 0x14, 0x24],
    [0x1e, 0x34, 0x57],
    [0x2e, 0x6f, 0x99],
    [0x54, 0xc7, 0xdb],
    [0xe6, 0xf6, 0xa8],
  ],
};

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  return [h, s, v];
}

function sampleRamp(stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple, RgbTuple], t: number): RgbTuple {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * 4;
  const idx = Math.min(3, Math.floor(scaled));
  const f = scaled - idx;
  const a = stops[idx];
  const b = stops[idx + 1];
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}

function texelHash(gx: number, gy: number, seed: number): number {
  let n = Math.imul(gx ^ Math.imul(seed, 0x9e3779b1), 0x85ebca6b);
  n = Math.imul(n ^ gy ^ (n >>> 13), 0xc2b2ae35);
  n = Math.imul(n ^ (n >>> 16), 0x27d4eb2f);
  return ((n ^ (n >>> 15)) >>> 0) / 0xffffffff;
}

/**
 * Recolors vanilla-UV golem textures into high-craft Minecraft ore blocks.
 * Eliminates muddy brown iron bevel leftovers by using HSV organic feature masking
 * (preserving vines, moss, poppies, flower crowns, eyes, and blush) plus UV-snapped
 * per-ore block details (copper patina, lapis pyrite, redstone veins, crystal glints,
 * and gilded netherite seams).
 */
export function recolorGolemImageData(
  data: Uint8ClampedArray,
  oreId: GolemOreId,
  width?: number,
  height?: number,
): void {
  if (oreId === 'iron') return;
  const stops = ORE_RAMP_STOPS[oreId];
  const hasDims = Boolean(width && height && width > 0 && height > 0);
  const w = width ?? 0;
  const h = height ?? 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 16) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const [hue, sat, val] = rgbToHsv(r, g, b);

    // UV-normalized coordinates on the standard 128×128 vanilla golem sheet
    let u = -1;
    let v = -1;
    let gx = 0;
    let gy = 0;
    if (hasDims) {
      const px = (i >> 2) % w;
      const py = Math.floor((i >> 2) / w);
      u = (px / w) * 128;
      v = (py / h) * 128;
      gx = Math.floor(u);
      gy = Math.floor(v);
    }

    // 1. Preserve exact eye / lash / iris / blush features inside the front head face
    const inFrontEyeBand = hasDims && u >= 7.5 && u <= 16.5 && v >= 11.0 && v <= 16.6;
    if (inFrontEyeBand) {
      const isDarkPupil = val < 0.28;
      const isRedIris = (hue >= 332 || hue <= 14) && sat > 0.26;
      const isBlueBabyIris = hue >= 180 && hue <= 238 && sat > 0.34;
      const isPinkBlush = (hue >= 322 || hue <= 12) && sat > 0.25 && val > 0.62;
      const isEyeCatchlight = val > 0.91 && sat < 0.1 && u >= 9.0 && u <= 15.0 && v >= 11.8 && v <= 15.6;
      if (isDarkPupil || isRedIris || isBlueBabyIris || isPinkBlush || isEyeCatchlight) {
        continue;
      }
    }

    // 2. Preserve vines, leaves, moss (including baby olive-moss greens)
    if (hue >= 62 && hue <= 166 && sat >= 0.16 && val >= 0.18) {
      continue;
    }

    // 3. Preserve bright yellow flowers/buds (without catching brown/tan metal trim)
    if (hue >= 44 && hue <= 62 && sat >= 0.45 && val >= 0.56) {
      continue;
    }

    // 4. Preserve poppies, rose/coral flower crown petals & bright red blossoms
    if ((hue >= 322 || hue <= 18) && sat >= 0.32 && val >= 0.44) {
      continue;
    }

    // 5. Preserve very dark saturated ruby pixels (e.g. legacy non-UV calls like unit tests)
    if ((hue >= 340 || hue <= 12) && sat >= 0.5 && val >= 0.22) {
      continue;
    }

    // Compute iron/stone armor plate luminance and re-map to 5-stop crisp ore ramp.
    // Warm brown rust/seams (low val) land cleanly in deep ore shadow instead of staying brown!
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    let t = (lum - 0.16) / 0.72;
    // Slight contrast curve sharpens forged bevels and prevents washed-out midtones
    t = Math.max(0, Math.min(1, t));
    if (t < 0.28) {
      t = t * 0.82;
    } else if (t > 0.76) {
      t = 0.76 + (t - 0.76) * 1.15;
    }
    t = Math.max(0, Math.min(1, t));

    // Gently frame the female golem's white bangs/hair tip so it stays distinct under her crown
    const isFemaleCrownHairRim =
      hasDims && u >= 8.0 && u <= 16.0 && v >= 7.8 && v <= 12.2 && val > 0.9 && sat < 0.08;
    if (isFemaleCrownHairRim) {
      t = Math.max(t, 0.92);
    }

    let [nr, ng, nb] = sampleRamp(stops, t);

    // Deterministic UV-snapped Minecraft ore-block micro-details
    if (hasDims) {
      const h1 = texelHash(gx, gy, 17);
      const h2 = texelHash(gx, gy, 91);

      if (oreId === 'coal') {
        // Jagged matte charcoal facets & rare slate edge glints
        const grain = ((h1 - 0.5) * 18);
        nr += grain;
        ng += grain;
        nb += grain * 1.08;
        if (t < 0.22 && h2 > 0.72) {
          nr = 0x10;
          ng = 0x11;
          nb = 0x15;
        }
      } else if (oreId === 'copper') {
        // Subtle turquoise verdigris patina nestled in recessed joints & rivets
        if (t < 0.3 && h1 > 0.68) {
          const mix = h2 > 0.5 ? 0.58 : 0.36;
          nr = nr * (1 - mix) + 0x4c * mix;
          ng = ng * (1 - mix) + 0xb5 * mix;
          nb = nb * (1 - mix) + 0x9b * mix;
        } else {
          const forge = (h2 - 0.5) * 12;
          nr += forge;
          ng += forge * 0.7;
          nb += forge * 0.45;
        }
      } else if (oreId === 'gold') {
        // Rich hammered bullion grain + sparse bright gold corner glints (zero stripes)
        const forge = (h2 - 0.5) * 14;
        nr += forge;
        ng += forge * 0.9;
        nb += forge * 0.4;
        if (t > 0.8 && h1 > 0.88) {
          nr = 0xff;
          ng = 0xf7;
          nb = 0xb5;
        }
      } else if (oreId === 'redstone') {
        // Glowing crimson-orange energy flecks tucked inside dark recessed seams & rare chest sparks
        if (t < 0.24 && h1 > 0.62) {
          nr = 0xff;
          ng = h2 > 0.6 ? 0x6b : 0x36;
          nb = 0x1e;
        } else if (h1 > 0.955 && t > 0.32) {
          nr = 0xff;
          ng = 0x82;
          nb = 0x47;
        }
      } else if (oreId === 'lapis') {
        // Classic Minecraft Lapis Lazuli scattered gold-pyrite mineral flecks (zero stripes)
        if (t >= 0.28 && t <= 0.82 && h1 > 0.945) {
          nr = h2 > 0.5 ? 0xf2 : 0xd4;
          ng = h2 > 0.5 ? 0xd5 : 0xad;
          nb = h2 > 0.5 ? 0x6a : 0x3d;
        } else {
          const speck = (h2 - 0.5) * 16;
          nr += speck * 0.6;
          ng += speck * 0.8;
          nb += speck * 1.1;
        }
      } else if (oreId === 'quartz') {
        // Subtle warm alabaster marble micro-grain
        const marble = (h1 - 0.5) * 10;
        nr += marble;
        ng += marble * 0.96;
        nb += marble * 0.92;
        if (t > 0.42 && t < 0.82 && h2 > 0.93) {
          nr -= 18;
          ng -= 20;
          nb -= 22;
        }
      } else if (oreId === 'amethyst') {
        // Shimmering lavender-white crystal geode sparkles on lit facets
        if (t > 0.62 && h1 > 0.9) {
          nr = 0xf7;
          ng = 0xe8;
          nb = 0xff;
        } else {
          const facet = (h2 - 0.5) * 18;
          nr += facet * 0.9;
          ng += facet * 0.55;
          nb += facet * 1.1;
        }
      } else if (oreId === 'emerald') {
        // Crisp faceted cut-gem emerald sparkle glints & deep dark bevels
        if (t > 0.72 && h1 > 0.86) {
          nr = 0xc8;
          ng = 0xff;
          nb = 0xd9;
        } else if (t < 0.24 && h2 > 0.65) {
          nr = 0x05;
          ng = 0x2e;
          nb = 0x17;
        }
      } else if (oreId === 'diamond') {
        // Razor-sharp ice-white diamond glints scattered cleanly across lit facets
        if (t > 0.74 && h1 > 0.89) {
          nr = 0xea;
          ng = 0xff;
          nb = 0xff;
        } else {
          const glint = (h2 - 0.5) * 14;
          nr += glint * 0.7;
          ng += glint;
          nb += glint * 1.05;
        }
      } else if (oreId === 'netherite') {
        // Heavy ancient-debris brushed steel grain + subtle gilded-bronze forged seam rivets
        if (t < 0.22 && h1 > 0.78) {
          nr = h2 > 0.5 ? 0xc2 : 0x99;
          ng = h2 > 0.5 ? 0x91 : 0x6f;
          nb = h2 > 0.5 ? 0x42 : 0x2d;
        } else {
          const brushed = (h2 - 0.5) * 12;
          nr += brushed;
          ng += brushed * 0.88;
          nb += brushed * 0.96;
        }
      } else if (oreId === 'bronze') {
        // Forged copper-iron grain with crisp brass rivet dots in recessed joints
        if (t < 0.25 && h1 > 0.72) {
          nr = 0xd9;
          ng = 0x9c;
          nb = 0x52;
        } else {
          const hammered = (h2 - 0.5) * 13;
          nr += hammered;
          ng += hammered * 0.78;
          nb += hammered * 0.5;
        }
      } else if (oreId === 'rose_gold') {
        // Smooth rose-gilded luster with soft coral-champagne glints on lit plates
        if (t > 0.74 && h1 > 0.88) {
          nr = 0xff;
          ng = 0xdf;
          nb = 0xd6;
        } else {
          const sheen = (h2 - 0.5) * 11;
          nr += sheen;
          ng += sheen * 0.72;
          nb += sheen * 0.76;
        }
      } else if (oreId === 'starforge') {
        // Dark cosmic nether-steel plates dotted with luminous cyan/gold star specks
        if (t < 0.24 && h1 > 0.74) {
          nr = h2 > 0.55 ? 0x54 : 0x2f;
          ng = h2 > 0.55 ? 0xe0 : 0xa3;
          nb = h2 > 0.55 ? 0xf2 : 0xc9;
        } else if (t > 0.7 && h1 > 0.9) {
          nr = h2 > 0.5 ? 0xff : 0xb5;
          ng = h2 > 0.5 ? 0xf3 : 0xfc;
          nb = h2 > 0.5 ? 0xbd : 0xff;
        } else {
          const forge = (h2 - 0.5) * 12;
          nr += forge * 0.75;
          ng += forge * 0.9;
          nb += forge * 1.15;
        }
      }
    }

    data[i] = Math.round(Math.max(0, Math.min(255, nr)));
    data[i + 1] = Math.round(Math.max(0, Math.min(255, ng)));
    data[i + 2] = Math.round(Math.max(0, Math.min(255, nb)));
  }
}

export function createRecoloredGolemCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  oreId: GolemOreId,
): HTMLCanvasElement {
  const w = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const h = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, w, h);
  if (oreId !== 'iron') {
    const img = ctx.getImageData(0, 0, w, h);
    recolorGolemImageData(img.data, oreId, w, h);
    ctx.putImageData(img, 0, 0);
  }
  return canvas;
}
