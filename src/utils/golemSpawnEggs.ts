import { getGolemOre, GOLEM_ORES, type GolemOreId } from './golemVariants';

export type GolemEggTier = 'baby' | 'small' | 'regular' | 'big' | 'large';
export type GolemEggGender = 'random' | 'male' | 'female';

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
  { id: 'big', label: 'Big', sizeId: 'big', isBaby: false, scaleLabel: '1.25×', trimHex: '#d97706', prefix: 'big_' },
  { id: 'large', label: 'Large', sizeId: 'large', isBaby: false, scaleLabel: '1.55×', trimHex: '#facc15', prefix: 'large_' },
];

export interface GolemSpawnEggSpec {
  itemId: string;
  baseItemId: string;
  label: string;
  oreId: GolemOreId;
  oreLabel: string;
  tier: GolemEggTier;
  gender: GolemEggGender;
  sizeId: 'small' | 'regular' | 'big' | 'large';
  isBaby: boolean;
  baseHex: string;
  spotHex: string;
  trimHex: string;
}

export interface GolemOrePowerSpec {
  oreId: GolemOreId;
  title: string;
  shortBadge: string;
  particles: string;
  description: string;
}

export const GOLEM_ORE_POWERS: Record<GolemOreId, GolemOrePowerSpec> = {
  iron: {
    oreId: 'iron',
    title: 'Steadfast Strike',
    shortBadge: 'Crit Spark',
    particles: 'Crit sparks',
    description: 'Balanced classic defender with crisp iron hit sparks and steady knockback.',
  },
  coal: {
    oreId: 'coal',
    title: 'Ember Smolder',
    shortBadge: 'Ignites 3s',
    particles: 'Flame & smoke',
    description: 'Melee strikes ignite enemies for 3 seconds with a subtle smoldering ember aura.',
  },
  copper: {
    oreId: 'copper',
    title: 'Storm Rod',
    shortBadge: 'Storm Boost',
    particles: 'Electric sparks',
    description: 'Shocks foes with extra spark knockback and gains Speed during thunderstorms.',
  },
  gold: {
    oreId: 'gold',
    title: 'Gilded Aura',
    shortBadge: 'Regen Aura',
    particles: 'Golden glow',
    description: 'Periodically pulses brief Regeneration to nearby players within 6 blocks.',
  },
  redstone: {
    oreId: 'redstone',
    title: 'Pulse Charge',
    shortBadge: 'Shock Knock',
    particles: 'Red sparks',
    description: 'Charged strikes emit electric bursts and launch enemies back with extra force.',
  },
  lapis: {
    oreId: 'lapis',
    title: 'Enchanted Ward',
    shortBadge: 'Ward Aura',
    particles: 'Enchant runes',
    description: 'Grants brief Resistance to nearby players and weakens struck monsters.',
  },
  quartz: {
    oreId: 'quartz',
    title: 'Radiant Gleam',
    shortBadge: 'Glowing Hit',
    particles: 'Radiant motes',
    description: 'Marks foes with Glowing on hit and sheds clean white-gold sparkles.',
  },
  amethyst: {
    oreId: 'amethyst',
    title: 'Chime Resonance',
    shortBadge: 'Slow Chime',
    particles: 'Portal shimmer',
    description: 'Rings out on strike and slows enemies briefly with crystalline resonance.',
  },
  emerald: {
    oreId: 'emerald',
    title: 'Village Blessing',
    shortBadge: 'Heals Villagers',
    particles: 'Green sparkles',
    description: 'Gently heals injured villagers within 8 blocks every few seconds.',
  },
  diamond: {
    oreId: 'diamond',
    title: 'Crystalline Guard',
    shortBadge: 'Frost Burst',
    particles: 'Snowflakes',
    description: 'Chills foes with brief Slowness and emits crisp diamond frost bursts on hit.',
  },
  netherite: {
    oreId: 'netherite',
    title: 'Forge Titan',
    shortBadge: '5s Fire + Blast',
    particles: 'Soul flame',
    description: 'Fireproof titan that sets foes ablaze for 5s with heavy shockwave knockback.',
  },
  bronze: {
    oreId: 'bronze',
    title: 'Shieldwall Tempo',
    shortBadge: 'Alloy · Guard Aura',
    particles: 'Amber sparks',
    description: 'Mixed Copper + Iron + Coal alloy with brisk patrol speed and brief Resistance pulses.',
  },
  rose_gold: {
    oreId: 'rose_gold',
    title: 'Luminous Mender',
    shortBadge: 'Alloy · Speed Heal',
    particles: 'Rose petals',
    description: 'Mixed Gold + Copper + Redstone alloy that heals nearby villagers & players with Regen.',
  },
  starforge: {
    oreId: 'starforge',
    title: 'Celestial Sovereign',
    shortBadge: 'Alloy · Star Burst',
    particles: 'End rod & frost',
    description: 'Apex Netherite + Diamond + Gold + Lapis alloy: fireproof, Resistance II aura, cosmic slam.',
  },
};

export function getGolemOrePower(oreId: GolemOreId): GolemOrePowerSpec {
  return GOLEM_ORE_POWERS[oreId];
}

export interface OreEggPalette {
  outline: string;
  highlight: string;
  light: string;
  base: string;
  mid: string;
  shadow: string;
  brow: string;
  eye: string;
  glint: string;
  nose: string;
  noseShadow: string;
  accent: string;
  accentHi: string;
  vineDark: string;
  vineLight: string;
  flower: string;
  flowerCenter: string;
  blush: string;
}

export const GOLEM_EGG_PALETTES: Record<GolemOreId, OreEggPalette> = {
  iron: {
    outline: '#4f4a43',
    highlight: '#f2efea',
    light: '#ded9d0',
    base: '#cbc5ba',
    mid: '#afa697',
    shadow: '#7c7366',
    brow: '#8b8173',
    eye: '#3b2421',
    glint: '#d45a46',
    nose: '#ded9d0',
    noseShadow: '#938a7c',
    accent: '#9d9689',
    accentHi: '#f7f5f0',
    vineDark: '#4f7a32',
    vineLight: '#77aa45',
    flower: '#d9382c',
    flowerCenter: '#f4d35e',
    blush: '#ef9ca7',
  },
  coal: {
    outline: '#121316',
    highlight: '#636873',
    light: '#494d57',
    base: '#33363d',
    mid: '#25282e',
    shadow: '#1b1d22',
    brow: '#181a1f',
    eye: '#0d0e11',
    glint: '#ff8a3d',
    nose: '#434750',
    noseShadow: '#1b1d22',
    accent: '#545863',
    accentHi: '#ff9d42',
    vineDark: '#3f5a2c',
    vineLight: '#638a3e',
    flower: '#f97316',
    flowerCenter: '#fde047',
    blush: '#b4746c',
  },
  copper: {
    outline: '#542616',
    highlight: '#f0a07a',
    light: '#da7d54',
    base: '#be643e',
    mid: '#9b4b2d',
    shadow: '#72341e',
    brow: '#7d381e',
    eye: '#262b2b',
    glint: '#7ce8cf',
    nose: '#d67850',
    noseShadow: '#7b381f',
    accent: '#4a9e87',
    accentHi: '#7ee0c6',
    vineDark: '#3f7658',
    vineLight: '#65ad82',
    flower: '#e04f3d',
    flowerCenter: '#fae078',
    blush: '#f29e88',
  },
  gold: {
    outline: '#694106',
    highlight: '#fff59c',
    light: '#fae058',
    base: '#ecc02e',
    mid: '#c99315',
    shadow: '#946308',
    brow: '#a36f0b',
    eye: '#382208',
    glint: '#fff2a6',
    nose: '#f7d84c',
    noseShadow: '#9e6c09',
    accent: '#f5b82e',
    accentHi: '#ffffcc',
    vineDark: '#4f7a2c',
    vineLight: '#7ab542',
    flower: '#dc2626',
    flowerCenter: '#fef08a',
    blush: '#f7a59e',
  },
  redstone: {
    outline: '#3b0909',
    highlight: '#ff8a8a',
    light: '#e63939',
    base: '#be1c1c',
    mid: '#911313',
    shadow: '#630c0c',
    brow: '#6e0e0e',
    eye: '#290404',
    glint: '#ffcccc',
    nose: '#de3131',
    noseShadow: '#690d0d',
    accent: '#ff4d4d',
    accentHi: '#ffc2c2',
    vineDark: '#496e2c',
    vineLight: '#709e40',
    flower: '#fde047',
    flowerCenter: '#ffffff',
    blush: '#ff9ea8',
  },
  lapis: {
    outline: '#0d2254',
    highlight: '#7ca8ff',
    light: '#3e72de',
    base: '#2552b5',
    mid: '#1b3d8c',
    shadow: '#132c69',
    brow: '#163173',
    eye: '#081533',
    glint: '#ffe07d',
    nose: '#3a6cd4',
    noseShadow: '#132d6b',
    accent: '#d9b24c',
    accentHi: '#fce28d',
    vineDark: '#467a3f',
    vineLight: '#6eb05d',
    flower: '#f43f5e',
    flowerCenter: '#fde047',
    blush: '#e895b5',
  },
  quartz: {
    outline: '#6e5e52',
    highlight: '#ffffff',
    light: '#f7f1ea',
    base: '#e8dfd5',
    mid: '#cfc0b2',
    shadow: '#a89687',
    brow: '#b8a596',
    eye: '#3b2e26',
    glint: '#f7d8b5',
    nose: '#f2ebe4',
    noseShadow: '#a69384',
    accent: '#d6c1b4',
    accentHi: '#fffaf5',
    vineDark: '#56803d',
    vineLight: '#7eb553',
    flower: '#e11d48',
    flowerCenter: '#fde68a',
    blush: '#f5a6b5',
  },
  amethyst: {
    outline: '#36185e',
    highlight: '#edd4ff',
    light: '#be8bf7',
    base: '#955ce0',
    mid: '#743db8',
    shadow: '#52258a',
    brow: '#5f2f9c',
    eye: '#200b38',
    glint: '#f5d0fe',
    nose: '#b37cf0',
    noseShadow: '#582791',
    accent: '#d6a4ff',
    accentHi: '#fdf4ff',
    vineDark: '#3f734d',
    vineLight: '#62ad72',
    flower: '#f472b6',
    flowerCenter: '#fef08a',
    blush: '#f9a8d4',
  },
  emerald: {
    outline: '#06381d',
    highlight: '#9effc8',
    light: '#3ce084',
    base: '#17b55c',
    mid: '#108c46',
    shadow: '#0a6331',
    brow: '#0c7339',
    eye: '#042412',
    glint: '#d4ffe6',
    nose: '#32d478',
    noseShadow: '#0a6632',
    accent: '#57f29c',
    accentHi: '#e6fff0',
    vineDark: '#2f6326',
    vineLight: '#5c9e3a',
    flower: '#ef4444',
    flowerCenter: '#fef08a',
    blush: '#f79cb0',
  },
  diamond: {
    outline: '#0b444d',
    highlight: '#d6fffc',
    light: '#6ef0e8',
    base: '#31d0c6',
    mid: '#1ba39f',
    shadow: '#127375',
    brow: '#148587',
    eye: '#072a30',
    glint: '#e8fffe',
    nose: '#5be6de',
    noseShadow: '#12787a',
    accent: '#9cfaf4',
    accentHi: '#f0fffe',
    vineDark: '#3d7d47',
    vineLight: '#64b867',
    flower: '#f43f5e',
    flowerCenter: '#fef08a',
    blush: '#f7a1b8',
  },
  netherite: {
    outline: '#171315',
    highlight: '#7a6b73',
    light: '#5e5158',
    base: '#473e43',
    mid: '#342c31',
    shadow: '#241e21',
    brow: '#292226',
    eye: '#120e10',
    glint: '#f7c152',
    nose: '#574b52',
    noseShadow: '#221c1f',
    accent: '#d9a43b',
    accentHi: '#ffe082',
    vineDark: '#4f5e30',
    vineLight: '#758c44',
    flower: '#f97316',
    flowerCenter: '#fde047',
    blush: '#c97c7e',
  },
  bronze: {
    outline: '#38200f',
    highlight: '#f2ca94',
    light: '#d99e62',
    base: '#b87643',
    mid: '#8f5429',
    shadow: '#613517',
    brow: '#6e3d1c',
    eye: '#211208',
    glint: '#ffe9b8',
    nose: '#cc8952',
    noseShadow: '#5e3418',
    accent: '#59b597',
    accentHi: '#a6f0d8',
    vineDark: '#356632',
    vineLight: '#5ea14f',
    flower: '#f59e0b',
    flowerCenter: '#fef08a',
    blush: '#e08970',
  },
  rose_gold: {
    outline: '#542126',
    highlight: '#ffe4da',
    light: '#f7b4ab',
    base: '#e08982',
    mid: '#b85c5e',
    shadow: '#853c40',
    brow: '#96444a',
    eye: '#2e0f14',
    glint: '#fff5ed',
    nose: '#ed9a93',
    noseShadow: '#7d373b',
    accent: '#f7c948',
    accentHi: '#fff3a8',
    vineDark: '#3d703b',
    vineLight: '#72b56b',
    flower: '#fb7185',
    flowerCenter: '#fef9c3',
    blush: '#ff9eb0',
  },
  starforge: {
    outline: '#0d1526',
    highlight: '#c7f8ff',
    light: '#5ed2e8',
    base: '#2b4d7a',
    mid: '#1b3154',
    shadow: '#111e36',
    brow: '#1d3659',
    eye: '#070e1c',
    glint: '#fff2a6',
    nose: '#4682b0',
    noseShadow: '#132642',
    accent: '#f5c542',
    accentHi: '#fff5b8',
    vineDark: '#2e6e58',
    vineLight: '#52c4a0',
    flower: '#38bdf8',
    flowerCenter: '#fef08a',
    blush: '#7dd3fc',
  },
};

export function getGolemSpawnEggId(
  oreId: GolemOreId,
  tier: GolemEggTier,
  gender: GolemEggGender = 'random',
): string {
  const spec = GOLEM_EGG_TIERS.find((t) => t.id === tier) ?? GOLEM_EGG_TIERS[2];
  const baseId = `${spec.prefix}${oreId}_golem_spawn_egg`;
  if (gender === 'male') return `male_${baseId}`;
  if (gender === 'female') return `female_${baseId}`;
  return baseId;
}

export function getGolemSpawnEggLabel(
  oreLabel: string,
  tier: GolemEggTier,
  gender: GolemEggGender = 'random',
): string {
  const gPrefix = gender === 'male' ? 'Male ' : gender === 'female' ? 'Female ' : '';
  if (tier === 'baby') return `${gPrefix}Baby ${oreLabel} Golem Spawn Egg`;
  if (tier === 'regular') return `${gPrefix}${oreLabel} Golem Spawn Egg`;
  const spec = GOLEM_EGG_TIERS.find((t) => t.id === tier)!;
  return `${gPrefix}${spec.label} ${oreLabel} Golem Spawn Egg`;
}

function buildEggList(gender: GolemEggGender): readonly GolemSpawnEggSpec[] {
  return GOLEM_EGG_TIERS.flatMap((tier) =>
    GOLEM_ORES.map((ore) => {
      const pal = GOLEM_EGG_PALETTES[ore.id];
      const baseItemId = getGolemSpawnEggId(ore.id, tier.id, 'random');
      return {
        itemId: getGolemSpawnEggId(ore.id, tier.id, gender),
        baseItemId,
        label: getGolemSpawnEggLabel(ore.label, tier.id, gender),
        oreId: ore.id,
        oreLabel: ore.label,
        tier: tier.id,
        gender,
        sizeId: tier.sizeId,
        isBaby: tier.isBaby,
        baseHex: pal.base,
        spotHex: pal.accent,
        trimHex: gender === 'male' ? '#38bdf8' : gender === 'female' ? '#fb7185' : tier.trimHex,
      };
    }),
  );
}

/** 70 core spawn eggs (50/50 Male/Female, Sneak+use = Female) across all 14 ores & alloys. */
export const GOLEM_SPAWN_EGGS: readonly GolemSpawnEggSpec[] = buildEggList('random');

/** 70 dedicated Male spawn eggs (always spawns MALE). */
export const GOLEM_MALE_EGGS: readonly GolemSpawnEggSpec[] = buildEggList('male');

/** 70 dedicated Female spawn eggs (always spawns FEMALE, flower-crown icon). */
export const GOLEM_FEMALE_EGGS: readonly GolemSpawnEggSpec[] = buildEggList('female');

/** All 210 spawn eggs combined (70 Core + 70 Male + 70 Female). */
export const ALL_GOLEM_SPAWN_EGGS: readonly GolemSpawnEggSpec[] = [
  ...GOLEM_SPAWN_EGGS,
  ...GOLEM_MALE_EGGS,
  ...GOLEM_FEMALE_EGGS,
];

export interface GolemEggRecipeSpec {
  type: 'minecraft:crafting_shaped' | 'minecraft:crafting_shapeless';
  summary: string;
  /** Always 9 slots row-major for UI 3×3 mini preview. */
  slots: Array<string | null>;
  json: Record<string, unknown>;
}

function shortItemName(itemId: string): string {
  const bare = itemId.includes(':') ? itemId.split(':')[1] : itemId;
  return bare
    .replace(/_golem_spawn_egg$/, ' egg')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

/**
 * Generates an authentic MC 26.2 Survival crafting recipe for any of the 165 Golem Spawn Eggs.
 * - Core 55 eggs use shaped recipes combining Egg + Carved Pumpkin + Poppy + Ore item/block (scaled by tier).
 * - Male 55 eggs: shapeless Core Egg + Blue Dye.
 * - Female 55 eggs: shapeless Core Egg + Pink Dye.
 */
export function getGolemEggRecipe(egg: GolemSpawnEggSpec, modId = 'golemfamily'): GolemEggRecipeSpec {
  const ore = getGolemOre(egg.oreId);
  const resultId = `${modId}:${egg.itemId}`;

  if (egg.gender === 'male') {
    const baseId = `${modId}:${egg.baseItemId}`;
    return {
      type: 'minecraft:crafting_shapeless',
      summary: `${shortItemName(egg.baseItemId)} + Blue Dye`,
      slots: [baseId, 'minecraft:blue_dye', null, null, null, null, null, null, null],
      json: {
        type: 'minecraft:crafting_shapeless',
        category: 'misc',
        ingredients: [baseId, 'minecraft:blue_dye'],
        result: { id: resultId, count: 1 },
      },
    };
  }

  if (egg.gender === 'female') {
    const baseId = `${modId}:${egg.baseItemId}`;
    return {
      type: 'minecraft:crafting_shapeless',
      summary: `${shortItemName(egg.baseItemId)} + Pink Dye`,
      slots: [baseId, 'minecraft:pink_dye', null, null, null, null, null, null, null],
      json: {
        type: 'minecraft:crafting_shapeless',
        category: 'misc',
        ingredients: [baseId, 'minecraft:pink_dye'],
        result: { id: resultId, count: 1 },
      },
    };
  }

  const ing = ore.repairItemId;
  const blk = ore.blockId;

  if (egg.tier === 'baby') {
    return {
      type: 'minecraft:crafting_shaped',
      summary: `1× ${ore.repairLabel} + Carved Pumpkin + Egg`,
      slots: [
        null, 'minecraft:carved_pumpkin', null,
        null, ing, null,
        null, 'minecraft:egg', null,
      ],
      json: {
        type: 'minecraft:crafting_shaped',
        category: 'misc',
        pattern: [' P ', ' O ', ' E '],
        key: { P: 'minecraft:carved_pumpkin', O: ing, E: 'minecraft:egg' },
        result: { id: resultId, count: 1 },
      },
    };
  }

  if (egg.tier === 'small') {
    return {
      type: 'minecraft:crafting_shaped',
      summary: `2× ${ore.repairLabel} + Carved Pumpkin + Egg`,
      slots: [
        null, 'minecraft:carved_pumpkin', null,
        ing, 'minecraft:egg', ing,
        null, null, null,
      ],
      json: {
        type: 'minecraft:crafting_shaped',
        category: 'misc',
        pattern: [' P ', 'OEO'],
        key: { P: 'minecraft:carved_pumpkin', O: ing, E: 'minecraft:egg' },
        result: { id: resultId, count: 1 },
      },
    };
  }

  if (egg.tier === 'regular') {
    return {
      type: 'minecraft:crafting_shaped',
      summary: `2× ${ore.repairLabel} + Carved Pumpkin + Egg + Poppy`,
      slots: [
        null, 'minecraft:carved_pumpkin', null,
        ing, 'minecraft:egg', ing,
        null, 'minecraft:poppy', null,
      ],
      json: {
        type: 'minecraft:crafting_shaped',
        category: 'misc',
        pattern: [' P ', 'OEO', ' F '],
        key: {
          P: 'minecraft:carved_pumpkin',
          O: ing,
          E: 'minecraft:egg',
          F: 'minecraft:poppy',
        },
        result: { id: resultId, count: 1 },
      },
    };
  }

  if (egg.tier === 'big') {
    return {
      type: 'minecraft:crafting_shaped',
      summary: `3× ${ore.blockLabel} + Carved Pumpkin + Egg`,
      slots: [
        blk, 'minecraft:carved_pumpkin', blk,
        null, 'minecraft:egg', null,
        null, blk, null,
      ],
      json: {
        type: 'minecraft:crafting_shaped',
        category: 'misc',
        pattern: ['BPB', ' E ', ' B '],
        key: { B: blk, P: 'minecraft:carved_pumpkin', E: 'minecraft:egg' },
        result: { id: resultId, count: 1 },
      },
    };
  }

  // large
  return {
    type: 'minecraft:crafting_shaped',
    summary: `5× ${ore.blockLabel} + 2× ${ore.repairLabel} + Carved Pumpkin + Egg`,
    slots: [
      blk, 'minecraft:carved_pumpkin', blk,
      ing, 'minecraft:egg', ing,
      blk, blk, blk,
    ],
    json: {
      type: 'minecraft:crafting_shaped',
      category: 'misc',
      pattern: ['BPB', 'OEO', 'BBB'],
      key: { B: blk, O: ing, P: 'minecraft:carved_pumpkin', E: 'minecraft:egg' },
      result: { id: resultId, count: 1 },
    },
  };
}

// Modern Minecraft 1.21.5+ / 26.2 mob-shaped Spawn Egg pixel templates (16×16).
// Legend:
//   . transparent     O outline        H top highlight   L light mid
//   B base body       M mid-shadow     D deep shadow
//   R unibrow ridge   E recessed eye   G eye glint
//   N nose face       n nose shadow
//   v dark vine       V light vine     f flower petal    F flower center
//   a ore accent      A bright accent
//   t tier trim       T tier bright    c baby blush cheek
//   w pure white baby eye sparkle

const TEMPLATE_REGULAR: readonly string[] = [
  '................',
  '.....OOOOOO.....',
  '...OOHHHHLLOO...',
  '..OHHLLBBBLBMO..',
  '..OLLBBvVBMaBO..',
  '.OBLRRRRRRRRMBO.',
  '.OBLEGBNNBGEMMO.',
  '.OBLBBMNNMBBMVO.',
  '.OVvBBMNNMBVvVO.',
  '.OfFBBMnnMBMfVO.',
  '.OvVBBBBBBBMvVO.',
  '.ODVMvBBBMvMVDO.',
  '.ODvVMBBBBMVvDO.',
  '..ODaMVVMMVaDO..',
  '...OOODDDDOOO...',
  '................',
];

const TEMPLATE_BABY: readonly string[] = [
  '................',
  '................',
  '......fFf.......',
  '.....vVVVv......',
  '....OOHHHOO.....',
  '...OHHLLBLOO....',
  '..OHLBBBBBMMO...',
  '..OBLEwBBwEMMO..',
  '..OBLEENNEEMMO..',
  '..OBcBBnnBBcMO..',
  '..ODBBBBBBBMDO..',
  '...ODMBBBBMDO...',
  '...OODDDDDDOO...',
  '.....OOOOOO.....',
  '................',
  '................',
];

const TEMPLATE_SMALL: readonly string[] = [
  '................',
  '................',
  '.....OOOOOO.....',
  '....OHHHHLOO....',
  '...OHLLBBBMOO...',
  '..OBLRRRRRRMBO..',
  '..OBLEGBBGEMMO..',
  '..OBLBMNNMBMMO..',
  '..OVvBMNNMBaMO..',
  '..OfFBMnnMBMVO..',
  '..OvVMBBBBMvVO..',
  '..ODtMBBBBMtDO..',
  '...ODtTBBTtDO...',
  '....OODDDDOO....',
  '................',
  '................',
];

const TEMPLATE_BIG: readonly string[] = [
  '................',
  '....OOOOOOOO....',
  '..OOHHHHHHLLOO..',
  '.OHHLLBBvVBBMMO.',
  '.OLLBBBvVBBLBMO.',
  'OOBRRRRRRRRRMMOO',
  'OBBLEGBNNBGEMMBO',
  'OBLLBBMNNMBLMMBO',
  'OVvLBBMNNMBVvVBO',
  'OfFVBBMnnMBMfVVO',
  'OtTvBMBBBBMVvTtO',
  'OTtDMBBBBBBMDtTO',
  'ODtDMvVBBVvMDtDO',
  '.ODTMMBBBBMMTDO.',
  '..OOODDDDDDOOO..',
  '................',
];

const TEMPLATE_LARGE: readonly string[] = [
  '....OTOTTOTO....',
  '...OOTTTTTTOO...',
  '..OOHHHTTHHLOO..',
  '.OHHLLBBvVBBMMO.',
  '.OLLBBBvVBBLBMO.',
  'OOBRRRRRRRRRMMOO',
  'OBBLEGBNNBGEMMBO',
  'OBLLBBMNNMBLMMBO',
  'OVvLBBMNNMBVvVBO',
  'OfFVBBMnnMBMfVVO',
  'OTtVBMAAaAMVvTtO',
  'OTtDMBaAAaBMDtTO',
  'ODtDMvVBBVvMDtDO',
  '.ODTTMBBBBMTTDO.',
  '..OOOTTTTTTOOO..',
  '................',
];

const TIER_TEMPLATES: Record<GolemEggTier, readonly string[]> = {
  baby: TEMPLATE_BABY,
  small: TEMPLATE_SMALL,
  regular: TEMPLATE_REGULAR,
  big: TEMPLATE_BIG,
  large: TEMPLATE_LARGE,
};

const TIER_TRIM_COLORS: Record<GolemEggTier, { trim: string; trimBright: string }> = {
  baby: { trim: '#f472b6', trimBright: '#fce7f3' },
  small: { trim: '#94a3b8', trimBright: '#e2e8f0' },
  regular: { trim: '#78716c', trimBright: '#d6d3d1' },
  big: { trim: '#b45309', trimBright: '#f59e0b' },
  large: { trim: '#ca8a04', trimBright: '#fef08a' },
};

/**
 * Generates raw 16×16 RGBA pixel data for any ore × tier × gender Golem Spawn Egg.
 * - random: authentic MC 26.2 Iron Golem creature-shaped egg
 * - male: adds sky-blue iron shield/collar corner badges for instant visual clarity
 * - female: adds pink/rose blossom flower crown + ruby eye glint + rosy blush cheeks
 */
export function buildGolemSpawnEggRgba(
  oreId: GolemOreId,
  tier: GolemEggTier,
  gender: GolemEggGender = 'random',
): Uint8ClampedArray {
  const pal = GOLEM_EGG_PALETTES[oreId];
  const trim = TIER_TRIM_COLORS[tier];
  const template = TIER_TEMPLATES[tier];
  const rgba = new Uint8ClampedArray(16 * 16 * 4);

  const setPx = (x: number, y: number, hex: string) => {
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return;
    const i = (y * 16 + x) * 4;
    rgba[i] = parseInt(hex.slice(1, 3), 16);
    rgba[i + 1] = parseInt(hex.slice(3, 5), 16);
    rgba[i + 2] = parseInt(hex.slice(5, 7), 16);
    rgba[i + 3] = 255;
  };

  const colorMap: Record<string, string> = {
    O: pal.outline,
    H: pal.highlight,
    L: pal.light,
    B: pal.base,
    M: pal.mid,
    D: pal.shadow,
    R: pal.brow,
    E: pal.eye,
    G: gender === 'female' ? '#fb7185' : gender === 'male' ? '#38bdf8' : pal.glint,
    N: pal.nose,
    n: pal.noseShadow,
    a: pal.accent,
    A: pal.accentHi,
    v: pal.vineDark,
    V: pal.vineLight,
    f: tier === 'baby' || gender === 'female' ? '#fb7185' : pal.flower,
    F: tier === 'baby' || gender === 'female' ? '#ffe4e6' : pal.flowerCenter,
    t: trim.trim,
    T: trim.trimBright,
    c: pal.blush,
    w: '#ffffff',
  };

  for (let y = 0; y < 16; y++) {
    const row = template[y];
    for (let x = 0; x < 16; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      setPx(x, y, colorMap[ch] ?? pal.base);
    }
  }

  // Dedicated Male badge: crisp sky-blue chevron/corner mark along lower shoulders + blue headband pip
  if (gender === 'male') {
    const badgeY = tier === 'baby' ? 11 : tier === 'small' ? 12 : 13;
    const badgeTop = tier === 'baby' ? 4 : tier === 'small' ? 2 : tier === 'large' ? 1 : 2;
    setPx(7, badgeTop, '#38bdf8');
    setPx(8, badgeTop, '#bae6fd');
    // Subtle corner shield dots (safe inside silhouette)
    setPx(2, badgeY - 1, '#0284c7');
    setPx(3, badgeY - 1, '#38bdf8');
    setPx(12, badgeY - 1, '#38bdf8');
    setPx(13, badgeY - 1, '#0284c7');
    if (tier === 'baby') {
      // Replace baby pink flower top with a tiny crisp sky-blue cap tuft
      setPx(6, 2, '#38bdf8');
      setPx(7, 2, '#bae6fd');
      setPx(8, 2, '#38bdf8');
      setPx(6, 9, '#0284c7');
      setPx(9, 9, '#0284c7');
    }
  }

  // Dedicated Female badge: adorable pink/white blossom flower crown + rosy cheeks
  if (gender === 'female') {
    const crownY = tier === 'baby' ? 4 : tier === 'small' ? 3 : 2;
    // Leafy band across forehead edge
    for (let x = 4; x <= 11; x++) {
      setPx(x, crownY, x % 2 === 0 ? '#4d7c0f' : '#84cc16');
    }
    // Three signature blossoms (left pink, center gold/cream, right pink)
    setPx(4, crownY - 1, '#f43f5e');
    setPx(5, crownY - 1, '#fecdd3');
    setPx(7, crownY - 1, '#fbbf24');
    setPx(8, crownY - 1, '#fef9c3');
    setPx(10, crownY - 1, '#f43f5e');
    setPx(11, crownY - 1, '#fecdd3');
    // Soft blush cheeks on face
    const cheekY = tier === 'baby' ? 9 : tier === 'small' ? 8 : 7;
    setPx(3, cheekY, '#fb7185');
    setPx(12, cheekY, '#fb7185');
  }

  return rgba;
}

export function createGolemSpawnEggCanvas(
  oreId: GolemOreId,
  tier: GolemEggTier,
  gender: GolemEggGender = 'random',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const rgba = buildGolemSpawnEggRgba(oreId, tier, gender);
  const imgData = new ImageData(new Uint8ClampedArray(rgba), 16, 16);
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}
