export interface VillagePlotSpec {
  id: string;
  focus:
    | 'villagers'
    | 'golems'
    | 'alloys'
    | 'workers'
    | 'builders'
    | 'architect'
    | 'charter'
    | 'world'
    | 'watch'
    | 'workforce'
    | 'relations'
    | 'builderkit'
    | 'trailkit';
  x: number;
  z: number;
  width: number;
  depth: number;
  title: string;
  subtitle: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export const VILLAGE_ISLAND = {
  width: 88.0,
  depth: 62.0,
  dirtWidth: 87.2,
  dirtDepth: 61.2,
  centerZ: 1.5,
} as const;

export const OVERVIEW_CAMERA = {
  pos: [0.4, 31.0, 80.5] as [number, number, number],
  target: [0.0, 1.6, 3.2] as [number, number, number],
};

/**
 * Evenly spaced 6-row park-avenue grid inside the 88 × 62 island.
 * Every district has generous green lawns and stone promenade walkways separating it from neighbors.
 */
export const VILLAGE_PLOTS: readonly VillagePlotSpec[] = [
  // Row 1 — North Skyline Horizon Ridge (z = -18.5)
  {
    id: 'windmill_ridge',
    focus: 'architect',
    x: -18.5,
    z: -18.5,
    width: 6.2,
    depth: 5.4,
    title: 'Grand Architect Windmill',
    subtitle: 'Timber-framed grain mill overlooking the northwest valley',
    cameraPos: [-12.0, 7.2, -5.0],
    cameraTarget: [-8.5, 3.0, -18.2],
  },
  {
    id: 'architect_keep',
    focus: 'architect',
    x: 0.0,
    z: -18.5,
    width: 10.6,
    depth: 6.4,
    title: 'Grand Architect Stone Keep',
    subtitle: 'Stone Keep, Grand Architect & Mason avatars, Drafting Table & Supply Depot',
    cameraPos: [-6.4, 5.2, -11.4],
    cameraTarget: [0.0, 2.2, -17.8],
  },
  {
    id: 'beacon_ridge',
    focus: 'architect',
    x: 18.5,
    z: -18.5,
    width: 5.4,
    depth: 5.4,
    title: 'Cyan Beacon Watchtower',
    subtitle: 'Survey beacon tower illuminating the eastern skyline',
    cameraPos: [12.0, 7.2, -5.0],
    cameraTarget: [8.5, 3.0, -18.2],
  },
  {
    id: 'nw_pumpkin_patch',
    focus: 'world',
    x: -28.5,
    z: -19.2,
    width: 5.6,
    depth: 4.8,
    title: 'Harvest Pumpkin Patch & Barn Cart',
    subtitle: 'Autumn orchard pumpkins, stacked hay bales & wooden farm cart',
    cameraPos: [-22.0, 5.2, -10.5],
    cameraTarget: [-28.5, 1.0, -19.2],
  },
  {
    id: 'ne_bee_shrine',
    focus: 'trailkit',
    x: 28.5,
    z: -19.2,
    width: 5.6,
    depth: 4.8,
    title: 'Meadow Apiary & Lantern Shrine',
    subtitle: 'Pollinator garden, golden honey hives & lantern shrine',
    cameraPos: [22.0, 5.2, -10.5],
    cameraTarget: [28.5, 1.0, -19.2],
  },

  // Row 2 — North-Mid Civic & Craft Avenue (z = -7.5)
  {
    id: 'charter_wing',
    focus: 'charter',
    x: -18.0,
    z: -7.5,
    width: 5.6,
    depth: 4.8,
    title: 'Village Charter & Life',
    subtitle: 'Charter Lectern, Border Banner, Claim Key, Festival Pole & Town Herald',
    cameraPos: [-20.5, 4.2, -0.8],
    cameraTarget: [-18.0, 1.35, -7.5],
  },
  {
    id: 'builder_courtyard',
    focus: 'builders',
    x: 0.0,
    z: -7.5,
    width: 11.4,
    depth: 5.6,
    title: 'Builder Villager District',
    subtitle: 'Foreman Aldric, Bob Builder, Oak Cottage, Blueprints & Scaffolding Crane',
    cameraPos: [2.8, 4.6, 0.8],
    cameraTarget: [0.4, 1.5, -7.6],
  },
  {
    id: 'world_wing',
    focus: 'world',
    x: 17.6,
    z: -7.5,
    width: 6.4,
    depth: 5.0,
    title: 'Village World & Brook',
    subtitle: 'Surveyor Post, Feed Trough, Storm Umbrella, Grazing Sheep & Barnkeeper',
    cameraPos: [20.8, 4.2, -0.6],
    cameraTarget: [18.5, 1.2, -6.5],
  },

  // Row 3 — Central Commons & Family Heart (z = +2.0)
  {
    id: 'relations_altar',
    focus: 'relations',
    x: -18.0,
    z: 2.0,
    width: 5.2,
    depth: 4.8,
    title: 'Villager Relations Plaza',
    subtitle: 'Officiant, Bride, Mayor, Elder, Child, Altar Stand & Registry Board',
    cameraPos: [-16.6, 4.8, 13.8],
    cameraTarget: [-18.0, 1.1, 4.8],
  },
  {
    id: 'villager_lawn',
    focus: 'villagers',
    x: -7.4,
    z: 2.0,
    width: 5.2,
    depth: 4.4,
    title: 'Villager Gender District',
    subtitle: 'Male, Female, Boy & Girl Baby villagers with custom textures & voice/NBT',
    cameraPos: [-9.2, 3.4, 8.8],
    cameraTarget: [-7.4, 1.25, 2.0],
  },
  {
    id: 'central_well',
    focus: 'watch',
    x: 0.0,
    z: 2.0,
    width: 3.4,
    depth: 3.4,
    title: 'Village Commons Well',
    subtitle: 'Cobblestone water well & central lantern crossroads',
    cameraPos: [2.2, 4.6, 22.8],
    cameraTarget: [0.0, 1.25, 13.0],
  },
  {
    id: 'golem_plaza',
    focus: 'golems',
    x: 7.4,
    z: 2.0,
    width: 5.4,
    depth: 4.6,
    title: 'Golem Family Terraces',
    subtitle: '14 ore & alloy golem lines · Spawn Eggs, Poppy Bed & Male/Female/Baby Trio',
    cameraPos: [9.8, 3.8, 9.0],
    cameraTarget: [7.4, 1.45, 2.0],
  },
  {
    id: 'workforce_main',
    focus: 'workforce',
    x: 17.6,
    z: 2.0,
    width: 4.8,
    depth: 4.6,
    title: 'Workforce Guild Hall & Codex',
    subtitle: 'Central Guild Crest Banner, rotating Workforce Codex & 4 Guild Standards',
    cameraPos: [16.6, 4.4, 9.2],
    cameraTarget: [17.6, 1.2, 2.0],
  },

  // Row 4 — South-Mid Parks, Kits & Biome Villagers (z = +10.2)
  {
    id: 'relations_arbor',
    focus: 'relations',
    x: -18.0,
    z: 10.2,
    width: 4.6,
    depth: 4.2,
    title: 'Double Bed Wedding Arbor',
    subtitle: 'Floral pergola, crimson oak Double Bed & colorful 16-bed swatch display',
    cameraPos: [-16.6, 4.8, 13.8],
    cameraTarget: [-18.0, 1.1, 4.8],
  },
  {
    id: 'builder_kit',
    focus: 'builderkit',
    x: -9.2,
    z: 10.2,
    width: 5.2,
    depth: 4.0,
    title: "Builder's Field Kit",
    subtitle: 'Symmetry Wand, Tape Measure, Chalk Sticks, Moss Brush, Torch Launcher & Lamps',
    cameraPos: [-11.8, 4.0, 16.4],
    cameraTarget: [-9.2, 0.9, 10.2],
  },
  {
    id: 'watch_hearth',
    focus: 'watch',
    x: 0.0,
    z: 10.2,
    width: 6.0,
    depth: 4.2,
    title: 'Watch, Hearth & Market',
    subtitle: 'Watch Captain & Innkeeper avatars, Guard Post, Hearth Kettle & Stew Counter',
    cameraPos: [2.2, 4.6, 22.8],
    cameraTarget: [0.0, 1.25, 13.0],
  },
  {
    id: 'trail_kit',
    focus: 'trailkit',
    x: 9.2,
    z: 10.2,
    width: 5.2,
    depth: 4.0,
    title: 'Trail & Camp Kit',
    subtitle: 'Toolbelt, Timber Saw, Leaf Rake, Pocket Satchel, Deposit Lectern & Picnic',
    cameraPos: [11.8, 4.0, 16.4],
    cameraTarget: [9.2, 0.85, 10.2],
  },
  {
    id: 'biome_villagers',
    focus: 'villagers',
    x: 19.6,
    z: 10.2,
    width: 8.8,
    depth: 4.2,
    title: 'Biome Villager Robe Gallery',
    subtitle: 'Desert, Jungle, Savanna, Snow, Swamp & Taiga villagers in biome robes',
    cameraPos: [19.6, 4.6, 17.6],
    cameraTarget: [19.6, 1.15, 10.2],
  },

  // Row 5 — Waterfront Market, Worker Golems & Alloy Foundry (z = +18.6)
  {
    id: 'worker_golems_yard',
    focus: 'workers',
    x: -16.5,
    z: 18.6,
    width: 8.6,
    depth: 5.0,
    title: 'Worker Golems Yard',
    subtitle: 'Hauler (Double Chest), Crater Mason & Village Leveler',
    cameraPos: [-17.8, 5.0, 28.4],
    cameraTarget: [-16.5, 1.2, 18.6],
  },
  {
    id: 'south_market_plaza',
    focus: 'watch',
    x: 0.0,
    z: 18.6,
    width: 12.6,
    depth: 4.8,
    title: 'South Market & Fountain Plaza',
    subtitle: 'Twin striped market stalls flanking a stone water fountain',
    cameraPos: [1.8, 4.6, 28.0],
    cameraTarget: [0.0, 1.2, 18.6],
  },
  {
    id: 'alloy_foundry',
    focus: 'alloys',
    x: 16.5,
    z: 18.6,
    width: 8.0,
    depth: 5.0,
    title: 'Alloy Foundry Pavilion',
    subtitle: 'Bronze, Rose Gold & Starforge ingots + Golem Command Baton',
    cameraPos: [17.8, 4.8, 28.0],
    cameraTarget: [16.5, 1.2, 18.6],
  },

  // Row 6 — Grand Workforce Guild Promenade: All 18 Specialists in Uniform + 18 Workstations (z = +27.4)
  {
    id: 'workforce_engineering',
    focus: 'workforce',
    x: -22.8,
    z: 27.4,
    width: 13.0,
    depth: 5.2,
    title: 'Workforce Engineering Guild (5)',
    subtitle: 'Master Miner, Road Engineer, Landscape Architect, Redstone Machinist & Lumberjack',
    cameraPos: [-22.8, 5.2, 36.8],
    cameraTarget: [-22.8, 1.15, 27.4],
  },
  {
    id: 'workforce_logistics',
    focus: 'workforce',
    x: -7.4,
    z: 27.4,
    width: 13.0,
    depth: 5.2,
    title: 'Workforce Logistics Guild (5)',
    subtitle: 'Quartermaster, Shipwright, Master Baker, Town Banker & Postal Carrier',
    cameraPos: [-7.4, 5.2, 36.8],
    cameraTarget: [-7.4, 1.15, 27.4],
  },
  {
    id: 'workforce_nature',
    focus: 'workforce',
    x: 6.8,
    z: 27.4,
    width: 10.6,
    depth: 5.2,
    title: 'Workforce Nature Guild (4)',
    subtitle: 'Beekeeper, Fisherman Captain, Herbalist & Master Gardener',
    cameraPos: [6.8, 4.8, 35.8],
    cameraTarget: [6.8, 1.15, 27.4],
  },
  {
    id: 'workforce_defense',
    focus: 'workforce',
    x: 20.6,
    z: 27.4,
    width: 10.6,
    depth: 5.2,
    title: 'Workforce Defense & Lore Guild (4)',
    subtitle: 'Siege Tinker, Scout Guide, Archivist & Alchemist',
    cameraPos: [20.6, 4.8, 35.8],
    cameraTarget: [20.6, 1.15, 27.4],
  },

  // Outer Stepped Ore & Alloy Parade Galleries (Wings)
  {
    id: 'west_ore_terrace',
    focus: 'golems',
    x: -36.5,
    z: -0.5,
    width: 5.4,
    depth: 26.4,
    title: 'West Ore Golem Gallery',
    subtitle: 'Coal, Copper, Gold, Redstone, Lapis & Bronze Golem families',
    cameraPos: [-25.5, 7.8, 12.5],
    cameraTarget: [-36.5, 1.5, -0.5],
  },
  {
    id: 'east_ore_terrace',
    focus: 'golems',
    x: 36.5,
    z: -0.5,
    width: 5.4,
    depth: 27.2,
    title: 'East Gem & Alloy Golem Gallery',
    subtitle: 'Quartz, Amethyst, Emerald, Diamond, Netherite, Rose Gold & Starforge',
    cameraPos: [25.5, 7.8, 12.5],
    cameraTarget: [36.5, 1.5, -0.5],
  },

  // East Brook Canal & Floating Skiff Corridor
  {
    id: 'east_canal',
    focus: 'world',
    x: 27.6,
    z: 0.6,
    width: 3.4,
    depth: 8.2,
    title: 'East Canal & Wooden Skiff',
    subtitle: 'Stone canal waterway, oak footbridge & drifting cargo skiff',
    cameraPos: [24.2, 4.4, 7.2],
    cameraTarget: [27.6, 0.8, 0.6],
  },
];

export interface LayoutValidationResult {
  valid: boolean;
  violations: string[];
  minGap: number;
}

export function validateVillageLayout(
  plots: readonly VillagePlotSpec[] = VILLAGE_PLOTS,
  minRequiredGap = 1.6,
): LayoutValidationResult {
  const violations: string[] = [];
  let minGap = Infinity;

  const halfW = VILLAGE_ISLAND.width / 2;
  const minZ = VILLAGE_ISLAND.centerZ - VILLAGE_ISLAND.depth / 2;
  const maxZ = VILLAGE_ISLAND.centerZ + VILLAGE_ISLAND.depth / 2;

  for (const p of plots) {
    if (p.x - p.width / 2 < -halfW + 0.8 || p.x + p.width / 2 > halfW - 0.8) {
      violations.push(`Plot "${p.id}" exceeds X island margin`);
    }
    if (p.z - p.depth / 2 < minZ + 0.8 || p.z + p.depth / 2 > maxZ - 0.8) {
      violations.push(`Plot "${p.id}" exceeds Z island margin`);
    }
  }

  for (let i = 0; i < plots.length; i++) {
    for (let j = i + 1; j < plots.length; j++) {
      const a = plots[i];
      const b = plots[j];
      const gapX = Math.abs(a.x - b.x) - (a.width + b.width) / 2;
      const gapZ = Math.abs(a.z - b.z) - (a.depth + b.depth) / 2;
      const separation = Math.max(gapX, gapZ);
      minGap = Math.min(minGap, separation);
      if (separation < minRequiredGap) {
        violations.push(
          `Plots "${a.id}" and "${b.id}" are too close (${separation.toFixed(2)} < ${minRequiredGap})`,
        );
      }
    }
  }

  return { valid: violations.length === 0, violations, minGap };
}
