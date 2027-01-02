export type GolemAlloyId = 'bronze' | 'rose_gold' | 'starforge';
export type GolemJobRoleId = 'guardian' | 'hauler' | 'mason' | 'leveler';

export interface GolemAlloySpec {
  id: GolemAlloyId;
  label: string;
  ingotId: string;
  ingotLabel: string;
  blockId: string;
  blockLabel: string;
  mixIngredients: readonly string[];
  mixSummary: string;
  ingotCount: number;
  baseHex: string;
  lightHex: string;
  highlightHex: string;
  shadowHex: string;
  accentHex: string;
}

export const GOLEM_ALLOYS: readonly GolemAlloySpec[] = [
  {
    id: 'bronze',
    label: 'Bronze',
    ingotId: 'bronze_ingot',
    ingotLabel: 'Bronze Ingot',
    blockId: 'bronze_block',
    blockLabel: 'Block of Bronze',
    mixIngredients: ['minecraft:copper_ingot', 'minecraft:iron_ingot', 'minecraft:coal'],
    mixSummary: 'Copper Ingot + Iron Ingot + Coal',
    ingotCount: 2,
    baseHex: '#b87643',
    lightHex: '#d99e62',
    highlightHex: '#f5cfa0',
    shadowHex: '#5c3318',
    accentHex: '#4ea88b',
  },
  {
    id: 'rose_gold',
    label: 'Rose Gold',
    ingotId: 'rose_gold_ingot',
    ingotLabel: 'Rose Gold Ingot',
    blockId: 'rose_gold_block',
    blockLabel: 'Block of Rose Gold',
    mixIngredients: ['minecraft:gold_ingot', 'minecraft:copper_ingot', 'minecraft:redstone'],
    mixSummary: 'Gold Ingot + Copper Ingot + Redstone',
    ingotCount: 2,
    baseHex: '#e08982',
    lightHex: '#f7b4ab',
    highlightHex: '#ffe5dc',
    shadowHex: '#7d373b',
    accentHex: '#f7c948',
  },
  {
    id: 'starforge',
    label: 'Starforge',
    ingotId: 'starforge_ingot',
    ingotLabel: 'Starforge Ingot',
    blockId: 'starforge_block',
    blockLabel: 'Block of Starforge',
    mixIngredients: [
      'minecraft:netherite_ingot',
      'minecraft:diamond',
      'minecraft:gold_ingot',
      'minecraft:lapis_lazuli',
    ],
    mixSummary: 'Netherite Ingot + Diamond + Gold Ingot + Lapis Lazuli',
    ingotCount: 1,
    baseHex: '#2b4d7a',
    lightHex: '#54c7db',
    highlightHex: '#d4fcff',
    shadowHex: '#101a2e',
    accentHex: '#f5c542',
  },
];

export const GOLEM_COMMAND_BATON_ID = 'golem_command_baton';

export interface GolemExtraRecipeSpec {
  id: string;
  json: Record<string, unknown>;
}

export function getGolemExtraRecipes(modId = 'golemfamily'): readonly GolemExtraRecipeSpec[] {
  const recipes: GolemExtraRecipeSpec[] = [];

  for (const alloy of GOLEM_ALLOYS) {
    // 1) Mixed alloy ingot (shapeless)
    recipes.push({
      id: alloy.ingotId,
      json: {
        type: 'minecraft:crafting_shapeless',
        category: 'misc',
        ingredients: [...alloy.mixIngredients],
        result: { id: `${modId}:${alloy.ingotId}`, count: alloy.ingotCount },
      },
    });
    // 2) 9× Alloy Ingot -> Alloy Block
    recipes.push({
      id: alloy.blockId,
      json: {
        type: 'minecraft:crafting_shaped',
        category: 'building',
        pattern: ['III', 'III', 'III'],
        key: { I: `${modId}:${alloy.ingotId}` },
        result: { id: `${modId}:${alloy.blockId}`, count: 1 },
      },
    });
    // 3) 1× Alloy Block -> 9× Alloy Ingot (unpack recipe)
    recipes.push({
      id: `${alloy.ingotId}_from_block`,
      json: {
        type: 'minecraft:crafting_shapeless',
        category: 'misc',
        ingredients: [`${modId}:${alloy.blockId}`],
        result: { id: `${modId}:${alloy.ingotId}`, count: 9 },
      },
    });
  }

  // Golem Command Baton: Stick + Copper Ingot + Gold Nugget
  recipes.push({
    id: GOLEM_COMMAND_BATON_ID,
    json: {
      type: 'minecraft:crafting_shaped',
      category: 'equipment',
      pattern: ['  G', ' C ', 'S  '],
      key: {
        G: 'minecraft:gold_nugget',
        C: 'minecraft:copper_ingot',
        S: 'minecraft:stick',
      },
      result: { id: `${modId}:${GOLEM_COMMAND_BATON_ID}`, count: 1 },
    },
  });

  return recipes;
}

export interface GolemJobRoleSpec {
  id: GolemJobRoleId;
  enumName: string;
  label: string;
  badgeColor: string;
  command: string;
  batonHint: string;
  summary: string;
  highlights: readonly string[];
}

export const GOLEM_JOB_ROLES: readonly GolemJobRoleSpec[] = [
  {
    id: 'guardian',
    enumName: 'GUARDIAN',
    label: 'Guardian',
    badgeColor: '#64748b',
    command: '/golemfamily job guardian',
    batonHint: 'Default role — protects villagers & family with ore powers.',
    summary: 'Classic village defender using its native ore power, particles, and family protection AI.',
    highlights: ['All 14 ore powers active', 'Protects baby golems & villagers'],
  },
  {
    id: 'hauler',
    enumName: 'HAULER',
    label: 'Hauler',
    badgeColor: '#d97706',
    command: '/golemfamily haul ~ ~ ~ ~6 ~ ~',
    batonHint: 'Right-click source chest, then right-click destination block.',
    summary: 'Carries single OR full double chests overhead with 100% preserved items, names, and enchants.',
    highlights: [
      'Atomic double-chest transfer',
      'Spiral fallback if target spot is full (6-block radius)',
      'Safe drop-all recovery if golem dies mid-carry',
    ],
  },
  {
    id: 'mason',
    enumName: 'MASON',
    label: 'Road & Crater Mason',
    badgeColor: '#0f766e',
    command: '/golemfamily mason repair',
    batonHint: 'Auto-repairs Creeper craters; Sneak+click 2 blocks for a road/bridge.',
    summary: 'Walks to each damaged spot and visibly places 1 block per swing to patch craters, lay cobble roads, and bridge gaps.',
    highlights: [
      'Tracks Creeper & TNT craters automatically',
      'Physical walk → face → swing → sound cadence',
      'Creative self-supply (zero stalled builds)',
    ],
  },
  {
    id: 'leveler',
    enumName: 'LEVELER',
    label: 'Village Leveler',
    badgeColor: '#4f46e5',
    command: '/golemfamily leveler start',
    batonHint: 'Sneak+click ground to lock anchor & Y-level; radius 16–32.',
    summary: 'Expands flat buildable village space block-by-block inside a safe 16–32 block radius.',
    highlights: [
      'Safe radius 16–32 blocks (default 24)',
      'Skips houses, chests, beds, doors, crops & stairs',
      'Visible 1-block-at-a-time flattening & filling',
    ],
  },
];

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function setPx(rgba: Uint8ClampedArray, x: number, y: number, hex: string): void {
  if (x < 0 || x >= 16 || y < 0 || y >= 16) return;
  const [r, g, b] = hexToRgb(hex);
  const idx = (y * 16 + x) * 4;
  rgba[idx] = r;
  rgba[idx + 1] = g;
  rgba[idx + 2] = b;
  rgba[idx + 3] = 255;
}

/** Crisp 16×16 vanilla-style Minecraft ingot sprite for Bronze, Rose Gold, or Starforge. */
export function buildAlloyIngotRgba(alloy: GolemAlloySpec): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(16 * 16 * 4);
  const O = alloy.shadowHex;
  const D = alloy.baseHex;
  const L = alloy.lightHex;
  const H = alloy.highlightHex;
  const A = alloy.accentHex;

  const template = [
    '................',
    '................',
    '................',
    '........OOOOO...',
    '......OOLHHHLO..',
    '....OOLHLLAHHLO.',
    '..OOLHLLALLLLDO.',
    '.OLHHLLLLLLDDOO.',
    '.OLHLLLLLLDDDO..',
    '.OLLDLLLLDDDO...',
    '.ODDDDLLDDDO....',
    '..ODDDDDDDO.....',
    '...ODDDDDO......',
    '....OOOOO.......',
    '................',
    '................',
  ];

  const map: Record<string, string> = { O, D, L, H, A };
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const ch = template[y][x];
      if (ch !== '.') setPx(rgba, x, y, map[ch]);
    }
  }
  return rgba;
}

/** Crisp 16×16 beveled metallic alloy block texture. */
export function buildAlloyBlockRgba(alloy: GolemAlloySpec): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(16 * 16 * 4);
  const O = alloy.shadowHex;
  const D = alloy.baseHex;
  const L = alloy.lightHex;
  const H = alloy.highlightHex;
  const A = alloy.accentHex;

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const isEdge = x === 0 || y === 0 || x === 15 || y === 15;
      const isInnerTop = (x === 1 || y === 1) && !isEdge;
      const isInnerBot = (x === 14 || y === 14) && !isEdge;
      const isCorner = (x === 2 || x === 13) && (y === 2 || y === 13);

      let hex = D;
      if (isEdge) hex = x === 0 || y === 0 ? L : O;
      else if (isInnerTop) hex = H;
      else if (isInnerBot) hex = O;
      else if (isCorner) hex = A;
      else {
        const wave = ((x * 3 + y * 5) % 7);
        if (alloy.id === 'starforge') {
          const star = (x === 7 || x === 8) && (y === 7 || y === 8);
          const glint = (x === 5 && y === 4) || (x === 11 && y === 10) || (x === 4 && y === 11);
          hex = star ? A : glint ? H : wave < 2 ? L : wave === 6 ? O : D;
        } else {
          hex = wave < 2 ? L : wave === 5 ? H : wave === 6 ? O : D;
        }
      }
      setPx(rgba, x, y, hex);
    }
  }
  return rgba;
}

/** Crisp 16×16 Golem Command Baton sprite (dark oak shaft, copper band, glowing gold orb head). */
export function buildCommandBatonRgba(): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(16 * 16 * 4);
  const template = [
    '................',
    '...........GGG..',
    '..........GYYYG.',
    '..........GYWYG.',
    '.........CGYYYG.',
    '........CCCGGG..',
    '.......SCC......',
    '......SSS.......',
    '.....SSs........',
    '....SSs.........',
    '...SSs..........',
    '..SSs...........',
    '..ss............',
    '................',
    '................',
    '................',
  ];
  const map: Record<string, string> = {
    G: '#b45309',
    Y: '#facc15',
    W: '#fef9c3',
    C: '#d97745',
    S: '#784824',
    s: '#4a2a12',
  };
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const ch = template[y][x];
      if (ch !== '.') setPx(rgba, x, y, map[ch]);
    }
  }
  return rgba;
}
