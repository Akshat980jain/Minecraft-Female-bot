import { GOLEM_ORES, type GolemOreId } from './golemVariants';

export type GolemEggTier = 'baby' | 'small' | 'regular' | 'big' | 'large';

export interface GolemEggTierSpec {
  id: GolemEggTier;
  label: string;
  sizeId: 'small' | 'regular' | 'big' | 'large';
  isBaby: boolean;
  scaleLabel: string;
  trimHex: string;
  prefix: string;
}

export const GOLEM_EGG_TIERS: readonly GolemEggTierSpec[] = [
  { id: 'baby', label: 'Baby', sizeId: 'regular', isBaby: true, scaleLabel: '0.55×', trimHex: '#f9a8d4', prefix: 'baby_' },
  { id: 'small', label: 'Small', sizeId: 'small', isBaby: false, scaleLabel: '0.70×', trimHex: '#cbd5e1', prefix: 'small_' },
  { id: 'regular', label: 'Regular', sizeId: 'regular', isBaby: false, scaleLabel: '1.00×', trimHex: '#94a3b8', prefix: '' },
  { id: 'big', label: 'Big', sizeId: 'big', isBaby: false, scaleLabel: '1.25×', trimHex: '#f59e0b', prefix: 'big_' },
  { id: 'large', label: 'Large', sizeId: 'large', isBaby: false, scaleLabel: '1.55×', trimHex: '#fde047', prefix: 'large_' },
];

export interface GolemSpawnEggSpec {
  itemId: string;
  label: string;
  oreId: GolemOreId;
  oreLabel: string;
  tier: GolemEggTier;
  sizeId: 'small' | 'regular' | 'big' | 'large';
  isBaby: boolean;
  baseHex: string;
  spotHex: string;
  trimHex: string;
}

export interface OreEggPalette {
  base: string;
  spot: string;
  light: string;
  dark: string;
}

export const GOLEM_EGG_PALETTES: Record<GolemOreId, OreEggPalette> = {
  iron: { base: '#d6d2cb', spot: '#8f8a80', light: '#f4f2ee', dark: '#5e5951' },
  coal: { base: '#383b42', spot: '#17191e', light: '#5c6069', dark: '#0e1014' },
  copper: { base: '#c46a47', spot: '#48a68a', light: '#e89670', dark: '#70351f' },
  gold: { base: '#f0be2e', spot: '#a66d08', light: '#fff08a', dark: '#6d4402' },
  redstone: { base: '#c41d1d', spot: '#5c0c0c', light: '#ff6666', dark: '#380707' },
  lapis: { base: '#2552b5', spot: '#d8b44e', light: '#6395ff', dark: '#102863' },
  quartz: { base: '#ede5dc', spot: '#b39e8d', light: '#ffffff', dark: '#7a685b' },
  amethyst: { base: '#8e5ad6', spot: '#e2a8ff', light: '#c79dff', dark: '#4d2682' },
  emerald: { base: '#18b55d', spot: '#0a5e30', light: '#6ef5a4', dark: '#063d1f' },
  diamond: { base: '#36d6cc', spot: '#11757c', light: '#a6fff8', dark: '#0a474f' },
  netherite: { base: '#4a4146', spot: '#e0a938', light: '#73656c', dark: '#1e191c' },
};

export function getGolemSpawnEggId(oreId: GolemOreId, tier: GolemEggTier): string {
  const spec = GOLEM_EGG_TIERS.find((t) => t.id === tier) ?? GOLEM_EGG_TIERS[2];
  return `${spec.prefix}${oreId}_golem_spawn_egg`;
}

export function getGolemSpawnEggLabel(oreLabel: string, tier: GolemEggTier): string {
  if (tier === 'baby') return `Baby ${oreLabel} Golem Spawn Egg`;
  if (tier === 'regular') return `${oreLabel} Golem Spawn Egg`;
  const spec = GOLEM_EGG_TIERS.find((t) => t.id === tier)!;
  return `${spec.label} ${oreLabel} Golem Spawn Egg`;
}

export const GOLEM_SPAWN_EGGS: readonly GolemSpawnEggSpec[] = GOLEM_EGG_TIERS.flatMap((tier) =>
  GOLEM_ORES.map((ore) => {
    const pal = GOLEM_EGG_PALETTES[ore.id];
    return {
      itemId: getGolemSpawnEggId(ore.id, tier.id),
      label: getGolemSpawnEggLabel(ore.label, tier.id),
      oreId: ore.id,
      oreLabel: ore.label,
      tier: tier.id,
      sizeId: tier.sizeId,
      isBaby: tier.isBaby,
      baseHex: pal.base,
      spotHex: pal.spot,
      trimHex: tier.trimHex,
    };
  }),
);

// Classic 16×16 vanilla spawn egg silhouette ('.' transparent, '#' outline, 'B' shell)
const EGG_SHAPE_REGULAR = [
  '................',
  '......####......',
  '....##BBBB##....',
  '...#BBBBBBBB#...',
  '...#BBBBBBBB#...',
  '..#BBBBBBBBBB#..',
  '..#BBBBBBBBBB#..',
  '.#BBBBBBBBBBBB#.',
  '.#BBBBBBBBBBBB#.',
  '.#BBBBBBBBBBBB#.',
  '.#BBBBBBBBBBBB#.',
  '.#BBBBBBBBBBBB#.',
  '..#BBBBBBBBBB#..',
  '..##BBBBBBBB##..',
  '....########....',
  '................',
];

// Smaller rounded egg for Baby golems
const EGG_SHAPE_BABY = [
  '................',
  '................',
  '................',
  '......####......',
  '....##BBBB##....',
  '...#BBBBBBBB#...',
  '...#BBBBBBBB#...',
  '..#BBBBBBBBBB#..',
  '..#BBBBBBBBBB#..',
  '..#BBBBBBBBBB#..',
  '..#BBBBBBBBBB#..',
  '...#BBBBBBBB#...',
  '...##BBBBBB##...',
  '.....######.....',
  '................',
  '................',
];

const SPOT_COORDS: Array<[number, number]> = [
  [5, 4], [6, 4],
  [9, 6], [10, 6], [9, 7],
  [4, 8], [5, 8], [5, 9],
  [8, 10], [9, 10],
  [11, 9],
  [6, 12], [7, 12],
];

/**
 * Generates raw 16×16 RGBA pixel data for any ore × tier Golem Spawn Egg.
 * Shared between the Node disk generator and the browser canvas renderer.
 */
export function buildGolemSpawnEggRgba(oreId: GolemOreId, tier: GolemEggTier): Uint8ClampedArray {
  const pal = GOLEM_EGG_PALETTES[oreId];
  const tierSpec = GOLEM_EGG_TIERS.find((t) => t.id === tier) ?? GOLEM_EGG_TIERS[2];
  const shape = tier === 'baby' ? EGG_SHAPE_BABY : EGG_SHAPE_REGULAR;
  const rgba = new Uint8ClampedArray(16 * 16 * 4);

  const parseHex = (hex: string): [number, number, number] => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];

  const setPx = (x: number, y: number, hex: string, a = 255) => {
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return;
    const [r, g, b] = parseHex(hex);
    const i = (y * 16 + x) * 4;
    rgba[i] = r;
    rgba[i + 1] = g;
    rgba[i + 2] = b;
    rgba[i + 3] = a;
  };

  for (let y = 0; y < 16; y++) {
    const row = shape[y];
    for (let x = 0; x < 16; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      if (ch === '#') {
        setPx(x, y, pal.dark);
        continue;
      }
      // Subtle top-left highlight & bottom-right shadow
      if (y <= (tier === 'baby' ? 6 : 4) && x >= 4 && x <= 8) {
        setPx(x, y, pal.light);
      } else if (y >= (tier === 'baby' ? 11 : 12) || x >= 12) {
        setPx(x, y, pal.dark);
      } else {
        setPx(x, y, pal.base);
      }
    }
  }

  // Mineral speckles inside shell only
  for (const [sx, sy] of SPOT_COORDS) {
    if (shape[sy]?.[sx] === 'B') {
      setPx(sx, sy, pal.spot);
    }
  }

  // Tier band accent so Baby/Small/Big/Large eggs are immediately distinguishable in the hotbar
  if (tier === 'baby') {
    // Cute soft pink/white blossom dot near top + pastel rim
    for (let x = 4; x <= 11; x++) {
      if (shape[11]?.[x] === 'B') setPx(x, 11, tierSpec.trimHex);
    }
    setPx(7, 5, '#fb7185');
    setPx(8, 5, '#ffe4e6');
    setPx(7, 6, '#65a30d');
    setPx(8, 6, '#65a30d');
  } else if (tier === 'small') {
    for (let x = 4; x <= 11; x += 2) {
      if (shape[12]?.[x] === 'B') setPx(x, 12, tierSpec.trimHex);
    }
  } else if (tier === 'big') {
    for (let x = 3; x <= 12; x++) {
      if (shape[11]?.[x] === 'B') setPx(x, 11, tierSpec.trimHex);
    }
  } else if (tier === 'large') {
    // Golden crown bar across top + bottom rim
    for (let x = 4; x <= 11; x++) {
      if (shape[3]?.[x] === 'B') setPx(x, 3, tierSpec.trimHex);
      if (shape[12]?.[x] === 'B') setPx(x, 12, tierSpec.trimHex);
    }
    setPx(7, 1, '#fef08a');
    setPx(8, 1, '#fef08a');
    setPx(6, 2, '#d97706');
    setPx(9, 2, '#d97706');
  }

  // Crisp 2×1 poppy-red golem eye sparkle on shell center so it reads as a Golem egg
  setPx(6, 7, '#27272a');
  setPx(9, 7, '#27272a');

  return rgba;
}

export function createGolemSpawnEggCanvas(oreId: GolemOreId, tier: GolemEggTier): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const rgba = buildGolemSpawnEggRgba(oreId, tier);
  const imgData = new ImageData(new Uint8ClampedArray(rgba), 16, 16);
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}
