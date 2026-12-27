export type WorkforceGuild = 'engineering' | 'logistics' | 'nature' | 'defense';

export type WorkforceControlType = 'slider' | 'toggle' | 'select';

export interface WorkforceControlSpec {
  id: string;
  label: string;
  type: WorkforceControlType;
  min?: number;
  max?: number;
  unit?: string;
  options?: string[];
  defaultValue: number | boolean | string;
}

export interface SpecialistSpec {
  id: string; // e.g. 'master_miner'
  name: string; // e.g. 'Master Miner'
  subtitle: string; // e.g. 'Quarry Foreman'
  guild: WorkforceGuild;
  workstationId: string; // e.g. 'quarry_bench'
  workstationName: string; // e.g. 'Quarry Bench'
  accentHex: string;
  robeHex: string;
  trimHex: string;
  summary: string;
  primaryAction: string;
  secondaryAction: string;
  recipePattern: [string, string, string];
  recipeKey: Record<string, string>;
  controls: WorkforceControlSpec[];
}

export interface WorkforceModConfig {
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
  enabledGuilds: Record<WorkforceGuild, boolean>;
  tickIntervalSeconds: number;
  workstationScanRadius: number;
  enableWorkerGui: boolean;
  enablePersistence: boolean;
  enableOverlayParticles: boolean;
}

export const DEFAULT_WORKFORCE_MOD_CONFIG: WorkforceModConfig = {
  modId: 'villageworkforce',
  modName: 'Village Workforce',
  packageName: 'com.example.villageworkforce',
  modVersion: '1.0.0',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',
  enabledGuilds: {
    engineering: true,
    logistics: true,
    nature: true,
    defense: true,
  },
  tickIntervalSeconds: 3,
  workstationScanRadius: 24,
  enableWorkerGui: true,
  enablePersistence: true,
  enableOverlayParticles: true,
};

export const WORKFORCE_GUILDS: {
  id: WorkforceGuild;
  label: string;
  shortLabel: string;
  accentHex: string;
  description: string;
}[] = [
  {
    id: 'engineering',
    label: 'Building, Engineering & Redstone',
    shortLabel: 'Engineering',
    accentHex: '#B45309',
    description: 'Quarry mining, road & rail laying, terraforming, redstone contraptions, and forestry.',
  },
  {
    id: 'logistics',
    label: 'Logistics, Trade & Town Life',
    shortLabel: 'Logistics',
    accentHex: '#1D4ED8',
    description: 'Supply couriers, shipwright docks, ovens & feasts, treasury banking, and mail delivery.',
  },
  {
    id: 'nature',
    label: 'Nature, Animals & Healing',
    shortLabel: 'Nature',
    accentHex: '#15803D',
    description: 'Beekeeping, harbor fishing, potion brewing & healing, and greenhouse gardening.',
  },
  {
    id: 'defense',
    label: 'Defense, Scouting & Lore',
    shortLabel: 'Defense & Lore',
    accentHex: '#6D28D9',
    description: 'Turret reloading, scouting waypoints, archive scribing, and gear enchanting.',
  },
];

export const SPECIALIST_SPECS: SpecialistSpec[] = [
  // --- Guild 1: Building, Engineering & Redstone (5) ---
  {
    id: 'master_miner',
    name: 'Master Miner',
    subtitle: 'Quarry Foreman',
    guild: 'engineering',
    workstationId: 'quarry_bench',
    workstationName: 'Quarry Bench',
    accentHex: '#9A6324',
    robeHex: '#4B5563',
    trimHex: '#F59E0B',
    summary: 'Digs phased strip mines, stair shafts, and ore tunnels with support beams, torches, and chest hauling.',
    primaryAction: 'Excavate Cycle',
    secondaryAction: 'Place Support',
    recipePattern: ['IPI', 'CRC', 'OCO'],
    recipeKey: { I: 'minecraft:iron_ingot', P: 'minecraft:iron_pickaxe', C: 'minecraft:cobblestone', R: 'minecraft:torch', O: 'minecraft:oak_planks' },
    controls: [
      { id: 'tunnel_depth', label: 'Tunnel Depth', type: 'slider', min: 8, max: 64, unit: 'blk', defaultValue: 24 },
      { id: 'tunnel_width', label: 'Tunnel Width', type: 'slider', min: 2, max: 5, unit: 'blk', defaultValue: 3 },
      { id: 'torch_spacing', label: 'Torch Spacing', type: 'slider', min: 4, max: 12, unit: 'blk', defaultValue: 7 },
      { id: 'loot_filter', label: 'Loot Filter', type: 'select', options: ['All', 'Ores Only', 'Stone & Ores'], defaultValue: 'Stone & Ores' },
    ],
  },
  {
    id: 'road_engineer',
    name: 'Road & Rail Engineer',
    subtitle: 'Transit Builder',
    guild: 'engineering',
    workstationId: 'survey_desk',
    workstationName: 'Survey Desk',
    accentHex: '#B45309',
    robeHex: '#334155',
    trimHex: '#38BDF8',
    summary: 'Lays roads, bridges, streetlamps, and powered minecart rail lines between marked points.',
    primaryAction: 'Lay Segment',
    secondaryAction: 'Check Materials',
    recipePattern: ['PMP', 'RCR', 'OOO'],
    recipeKey: { P: 'minecraft:paper', M: 'minecraft:rail', R: 'minecraft:lantern', C: 'minecraft:compass', O: 'minecraft:spruce_planks' },
    controls: [
      { id: 'route_mode', label: 'Route Selector', type: 'select', options: ['North-South', 'East-West', 'Between Markers'], defaultValue: 'Between Markers' },
      { id: 'style', label: 'Style Picker', type: 'select', options: ['Cobble Road', 'Brick Walkway', 'Powered Rail'], defaultValue: 'Cobble Road' },
      { id: 'slope_mode', label: 'Slope Mode', type: 'toggle', defaultValue: true },
      { id: 'segment_length', label: 'Segment Length', type: 'slider', min: 4, max: 24, unit: 'blk', defaultValue: 12 },
    ],
  },
  {
    id: 'landscape_architect',
    name: 'Landscape Architect',
    subtitle: 'Terraformer',
    guild: 'engineering',
    workstationId: 'grading_table',
    workstationName: 'Grading Table',
    accentHex: '#65A30D',
    robeHex: '#57534E',
    trimHex: '#84CC16',
    summary: 'Levels hills, fills valleys, digs ponds or channels, and plants hedges or flower paths.',
    primaryAction: 'Grade Area',
    secondaryAction: 'Preview Bounds',
    recipePattern: ['SGS', 'OCO', 'DDD'],
    recipeKey: { S: 'minecraft:iron_shovel', G: 'minecraft:moss_block', O: 'minecraft:oak_planks', C: 'minecraft:crafting_table', D: 'minecraft:dirt' },
    controls: [
      { id: 'target_y', label: 'Target Y-Level', type: 'slider', min: -32, max: 160, unit: 'Y', defaultValue: 64 },
      { id: 'brush_shape', label: 'Brush Shape', type: 'select', options: ['Square', 'Circle', 'Path Ribbon'], defaultValue: 'Circle' },
      { id: 'biome_palette', label: 'Biome Palette', type: 'select', options: ['Plains Grass', 'Taiga Moss', 'Desert Sand'], defaultValue: 'Plains Grass' },
      { id: 'brush_radius', label: 'Radius', type: 'slider', min: 3, max: 16, unit: 'blk', defaultValue: 7 },
    ],
  },
  {
    id: 'redstone_machinist',
    name: 'Redstone Machinist',
    subtitle: 'Automation Tech',
    guild: 'engineering',
    workstationId: 'wiring_bench',
    workstationName: 'Wiring Bench',
    accentHex: '#DC2626',
    robeHex: '#27272A',
    trimHex: '#EF4444',
    summary: 'Assembles auto-doors, item sorters, lighting sensors, and crop harvesters from staged chests.',
    primaryAction: 'Build Module',
    secondaryAction: 'Repair Scan',
    recipePattern: ['RQR', 'PCP', 'III'],
    recipeKey: { R: 'minecraft:redstone', Q: 'minecraft:quartz', P: 'minecraft:repeater', C: 'minecraft:comparator', I: 'minecraft:iron_ingot' },
    controls: [
      { id: 'contraption', label: 'Contraption', type: 'select', options: ['Night Lamp Array', 'Auto Iron Door', 'Chest Sorter'], defaultValue: 'Night Lamp Array' },
      { id: 'timing_ticks', label: 'Timing Slider', type: 'slider', min: 1, max: 20, unit: 't', defaultValue: 4 },
      { id: 'auto_repair', label: 'Auto Repair Scan', type: 'toggle', defaultValue: true },
    ],
  },
  {
    id: 'lumberjack',
    name: 'Lumberjack',
    subtitle: 'Forester',
    guild: 'engineering',
    workstationId: 'chopping_block',
    workstationName: 'Chopping Block',
    accentHex: '#78350F',
    robeHex: '#166534',
    trimHex: '#D97706',
    summary: 'Fells marked tree groves, collects logs, apples, and sticks, and replants saplings automatically.',
    primaryAction: 'Harvest Grove',
    secondaryAction: 'Replant Saplings',
    recipePattern: [' A ', 'LLL', 'LLL'],
    recipeKey: { A: 'minecraft:iron_axe', L: '#minecraft:logs' },
    controls: [
      { id: 'grove_radius', label: 'Grove Radius', type: 'slider', min: 6, max: 28, unit: 'blk', defaultValue: 14 },
      { id: 'wood_filter', label: 'Wood Type', type: 'select', options: ['All Woods', 'Oak', 'Spruce', 'Birch'], defaultValue: 'All Woods' },
      { id: 'auto_replant', label: 'Auto-Replant', type: 'toggle', defaultValue: true },
    ],
  },

  // --- Guild 2: Logistics, Trade & Town Life (5) ---
  {
    id: 'quartermaster',
    name: 'Quartermaster',
    subtitle: 'Supply Courier',
    guild: 'logistics',
    workstationId: 'ledger_chest',
    workstationName: 'Ledger Chest',
    accentHex: '#1D4ED8',
    robeHex: '#1E3A8A',
    trimHex: '#EAB308',
    summary: 'Transfers blocks and food automatically between farms, mines, and construction Supply Depots.',
    primaryAction: 'Run Transfer',
    secondaryAction: 'Audit Stock',
    recipePattern: ['BPB', 'ICI', 'OOO'],
    recipeKey: { B: 'minecraft:book', P: 'minecraft:paper', I: 'minecraft:iron_nugget', C: 'minecraft:chest', O: 'minecraft:oak_planks' },
    controls: [
      { id: 'whitelist', label: 'Item Whitelist', type: 'select', options: ['Building Blocks', 'Food & Crops', 'Ores & Ingots', 'All Items'], defaultValue: 'Building Blocks' },
      { id: 'priority', label: 'Priority Order', type: 'select', options: ['Depots First', 'Ovens First', 'Balanced'], defaultValue: 'Depots First' },
      { id: 'stock_threshold', label: 'Min Stock Reserve', type: 'slider', min: 0, max: 128, unit: 'qty', defaultValue: 32 },
      { id: 'routes_enabled', label: 'Route Links Active', type: 'toggle', defaultValue: true },
    ],
  },
  {
    id: 'shipwright',
    name: 'Shipwright',
    subtitle: 'Harbor Master',
    guild: 'logistics',
    workstationId: 'drydock_table',
    workstationName: 'Drydock Table',
    accentHex: '#0284C7',
    robeHex: '#0C4A6E',
    trimHex: '#FDE047',
    summary: 'Builds shoreline docks, piers, cargo barges, and fishing smacks in phased steps.',
    primaryAction: 'Build Phase',
    secondaryAction: 'Inspect Hull',
    recipePattern: ['CBO', 'SSS', 'L L'],
    recipeKey: { C: 'minecraft:compass', B: 'minecraft:oak_boat', O: 'minecraft:white_wool', S: 'minecraft:spruce_planks', L: '#minecraft:logs' },
    controls: [
      { id: 'blueprint', label: 'Vessel/Dock Plan', type: 'select', options: ['Timber Pier', 'Fishing Smack', 'Cargo Barge'], defaultValue: 'Timber Pier' },
      { id: 'facing', label: 'Facing', type: 'select', options: ['N', 'E', 'S', 'W'], defaultValue: 'N' },
      { id: 'phased_build', label: 'Phased Build Mode', type: 'toggle', defaultValue: true },
    ],
  },
  {
    id: 'master_baker',
    name: 'Master Baker',
    subtitle: 'Village Chef',
    guild: 'logistics',
    workstationId: 'brick_oven',
    workstationName: 'Brick Oven',
    accentHex: '#C2410C',
    robeHex: '#F8FAFC',
    trimHex: '#EA580C',
    summary: 'Cooks bread, pumpkin pie, and hearty stews from farm crops to feed workers and boost morale.',
    primaryAction: 'Bake Batch',
    secondaryAction: 'Deliver Feast',
    recipePattern: ['BBB', 'BFC', 'BBB'],
    recipeKey: { B: 'minecraft:bricks', F: 'minecraft:furnace', C: 'minecraft:campfire' },
    controls: [
      { id: 'recipe_queue', label: 'Recipe Queue', type: 'select', options: ['Bread', 'Pumpkin Pie', 'Mushroom Stew'], defaultValue: 'Bread' },
      { id: 'banquet_goal', label: 'Banquet Stock Goal', type: 'slider', min: 8, max: 128, unit: 'qty', defaultValue: 32 },
      { id: 'auto_deliver', label: 'Deliver to Workers', type: 'toggle', defaultValue: true },
    ],
  },
  {
    id: 'town_banker',
    name: 'Town Banker',
    subtitle: 'Mintmaster',
    guild: 'logistics',
    workstationId: 'vault_counter',
    workstationName: 'Vault Counter',
    accentHex: '#047857',
    robeHex: '#064E3B',
    trimHex: '#10B981',
    summary: 'Converts bulk village surplus into emeralds, tracks shared treasury balance, and manages orders.',
    primaryAction: 'Settle Trades',
    secondaryAction: 'View Ledger',
    recipePattern: ['GEG', 'ICI', 'DDD'],
    recipeKey: { G: 'minecraft:gold_ingot', E: 'minecraft:emerald', I: 'minecraft:iron_block', C: 'minecraft:chest', D: 'minecraft:deepslate_tiles' },
    controls: [
      { id: 'exchange_mode', label: 'Exchange Rate', type: 'select', options: ['Conservative (32:1)', 'Balanced (20:1)', 'Guild Discount (14:1)'], defaultValue: 'Balanced (20:1)' },
      { id: 'order_type', label: 'Order Queue', type: 'select', options: ['Sell Surplus', 'Buy Quartz/Glass', 'Hold Treasury'], defaultValue: 'Sell Surplus' },
      { id: 'reserve_goal', label: 'Treasury Reserve', type: 'slider', min: 4, max: 256, unit: 'em', defaultValue: 32 },
    ],
  },
  {
    id: 'postal_carrier',
    name: 'Postal Carrier',
    subtitle: 'Outpost Messenger',
    guild: 'logistics',
    workstationId: 'mail_rack',
    workstationName: 'Mail Rack',
    accentHex: '#2563EB',
    robeHex: '#1E40AF',
    trimHex: '#FCA5A5',
    summary: 'Delivers parcels, written orders, and coordinates between distant outposts and linked mailboxes.',
    primaryAction: 'Dispatch Mail',
    secondaryAction: 'Check Route',
    recipePattern: ['PPP', 'OBO', 'OCO'],
    recipeKey: { P: 'minecraft:paper', O: 'minecraft:oak_planks', B: 'minecraft:blue_dye', C: 'minecraft:barrel' },
    controls: [
      { id: 'destination', label: 'Outpost Address', type: 'select', options: ['Town Square', 'North Quarry', 'Harbor Dock', 'Watchtower'], defaultValue: 'Town Square' },
      { id: 'priority_mail', label: 'Express Dispatch', type: 'toggle', defaultValue: false },
      { id: 'max_stops', label: 'Route Stops', type: 'slider', min: 1, max: 8, unit: 'pts', defaultValue: 4 },
    ],
  },

  // --- Guild 3: Nature, Animals & Healing (4) ---
  {
    id: 'beekeeper',
    name: 'Beekeeper',
    subtitle: 'Apiarist',
    guild: 'nature',
    workstationId: 'apiary_rack',
    workstationName: 'Apiary Rack',
    accentHex: '#D97706',
    robeHex: '#FEF3C7',
    trimHex: '#B45309',
    summary: 'Smokes hives safely, harvests honeycombs and honey bottles, and pollinates nearby crop rows.',
    primaryAction: 'Harvest Hives',
    secondaryAction: 'Pollinate Crops',
    recipePattern: ['HCH', 'OBO', 'OSO'],
    recipeKey: { H: 'minecraft:honeycomb', C: 'minecraft:campfire', O: 'minecraft:oak_planks', B: 'minecraft:glass_bottle', S: 'minecraft:shears' },
    controls: [
      { id: 'harvest_cap', label: 'Harvest Cap', type: 'slider', min: 4, max: 64, unit: 'qty', defaultValue: 16 },
      { id: 'bottle_check', label: 'Bottle Supply Check', type: 'toggle', defaultValue: true },
      { id: 'pollinate_radius', label: 'Pollination Range', type: 'slider', min: 4, max: 20, unit: 'blk', defaultValue: 10 },
    ],
  },
  {
    id: 'fisherman_captain',
    name: 'Fisherman Captain',
    subtitle: 'Master Angler',
    guild: 'nature',
    workstationId: 'tackle_bench',
    workstationName: 'Tackle Bench',
    accentHex: '#0E7490',
    robeHex: '#155E75',
    trimHex: '#FCD34D',
    summary: 'Works harbor shifts catching seafood and treasure into dockside barrels while maintaining nets.',
    primaryAction: 'Cast Shift',
    secondaryAction: 'Repair Nets',
    recipePattern: ['RSR', 'CBC', 'OOO'],
    recipeKey: { R: 'minecraft:fishing_rod', S: 'minecraft:string', C: 'minecraft:cod', B: 'minecraft:barrel', O: 'minecraft:spruce_planks' },
    controls: [
      { id: 'shift_mode', label: 'Shift Schedule', type: 'select', options: ['Daylight', 'Dawn & Dusk', 'Round-the-Clock'], defaultValue: 'Daylight' },
      { id: 'bait_reserve', label: 'Bait Stock Target', type: 'slider', min: 4, max: 64, unit: 'qty', defaultValue: 16 },
      { id: 'keep_treasure', label: 'Keep Treasure Loot', type: 'toggle', defaultValue: true },
    ],
  },
  {
    id: 'herbalist',
    name: 'Herbalist',
    subtitle: 'Apothecary',
    guild: 'nature',
    workstationId: 'drying_rack',
    workstationName: 'Drying Rack',
    accentHex: '#15803D',
    robeHex: '#14532D',
    trimHex: '#86EFAC',
    summary: 'Brews healing, speed, and fire-resistance tonics to mend injured guards, golems, and players.',
    primaryAction: 'Brew Tonic',
    secondaryAction: 'Heal Nearby',
    recipePattern: ['FFF', 'SBS', 'OGO'],
    recipeKey: { F: '#minecraft:small_flowers', S: 'minecraft:stick', B: 'minecraft:glass_bottle', O: 'minecraft:oak_planks', G: 'minecraft:sugar' },
    controls: [
      { id: 'potion_queue', label: 'Potion Queue', type: 'select', options: ['Healing Tonic', 'Swiftness Draft', 'Fire Ward'], defaultValue: 'Healing Tonic' },
      { id: 'auto_heal', label: 'Auto-Heal Priority', type: 'toggle', defaultValue: true },
      { id: 'heal_radius', label: 'Clinic Radius', type: 'slider', min: 6, max: 24, unit: 'blk', defaultValue: 14 },
    ],
  },
  {
    id: 'master_gardener',
    name: 'Master Gardener',
    subtitle: 'Botanist',
    guild: 'nature',
    workstationId: 'potting_bench',
    workstationName: 'Potting Bench',
    accentHex: '#16A34A',
    robeHex: '#3F6212',
    trimHex: '#F472B6',
    summary: 'Tends greenhouses, cross-breeds flowers, trims hedges, and keeps decorative beds stocked.',
    primaryAction: 'Tend Beds',
    secondaryAction: 'Plant Blooms',
    recipePattern: ['PFP', 'DDD', 'OOO'],
    recipeKey: { P: 'minecraft:flower_pot', F: 'minecraft:bone_meal', D: 'minecraft:dirt', O: 'minecraft:oak_planks' },
    controls: [
      { id: 'layout', label: 'Greenhouse Layout', type: 'select', options: ['Flower Borders', 'Herb Rows', 'Mixed Conservatory'], defaultValue: 'Mixed Conservatory' },
      { id: 'seed_reserve', label: 'Seed Reserve', type: 'slider', min: 8, max: 64, unit: 'qty', defaultValue: 24 },
      { id: 'seasonal_rotate', label: 'Seasonal Rotation', type: 'toggle', defaultValue: true },
    ],
  },

  // --- Guild 4: Defense, Scouting & Lore (4) ---
  {
    id: 'siege_tinker',
    name: 'Siege Tinker',
    subtitle: 'Artificer',
    guild: 'defense',
    workstationId: 'ballista_anvil',
    workstationName: 'Ballista Anvil',
    accentHex: '#475569',
    robeHex: '#312E81',
    trimHex: '#F97316',
    summary: 'Places and reloads wall torches, snow-golem turrets, and arrow dispensers on battlements.',
    primaryAction: 'Reload Defenses',
    secondaryAction: 'Test Turrets',
    recipePattern: ['ADA', 'ICI', 'BBB'],
    recipeKey: { A: 'minecraft:arrow', D: 'minecraft:dispenser', I: 'minecraft:iron_ingot', C: 'minecraft:crossbow', B: 'minecraft:polished_deepslate' },
    controls: [
      { id: 'target_filter', label: 'Target Filter', type: 'select', options: ['Hostile Mobs', 'Raiders Only', 'Night Watch'], defaultValue: 'Hostile Mobs' },
      { id: 'ammo_stock', label: 'Ammo Stock Cap', type: 'slider', min: 16, max: 256, unit: 'arr', defaultValue: 64 },
      { id: 'auto_torches', label: 'Maintain Wall Torches', type: 'toggle', defaultValue: true },
    ],
  },
  {
    id: 'scout_guide',
    name: 'Scout Guide',
    subtitle: 'Cartographer',
    guild: 'defense',
    workstationId: 'map_stand',
    workstationName: 'Map Stand',
    accentHex: '#7C3AED',
    robeHex: '#4C1D95',
    trimHex: '#38BDF8',
    summary: 'Patrols beyond village walls, flags structures, biomes, and danger zones, and logs waypoints.',
    primaryAction: 'Log Patrol',
    secondaryAction: 'Mark Waypoint',
    recipePattern: ['CMC', 'SLS', 'OOO'],
    recipeKey: { C: 'minecraft:compass', M: 'minecraft:map', S: 'minecraft:stick', L: 'minecraft:spyglass', O: 'minecraft:spruce_planks' },
    controls: [
      { id: 'expedition_range', label: 'Expedition Range', type: 'slider', min: 32, max: 256, unit: 'blk', defaultValue: 96 },
      { id: 'danger_alerts', label: 'Danger Alerts', type: 'toggle', defaultValue: true },
      { id: 'biome_focus', label: 'Scout Focus', type: 'select', options: ['All Biomes', 'Villages & Ruins', 'Caves & Mines'], defaultValue: 'Villages & Ruins' },
    ],
  },
  {
    id: 'archivist',
    name: 'Archivist',
    subtitle: 'Town Scribe',
    guild: 'defense',
    workstationId: 'scriptorium_desk',
    workstationName: 'Scriptorium Desk',
    accentHex: '#9333EA',
    robeHex: '#581C87',
    trimHex: '#FACC15',
    summary: 'Writes town chronicle books, duplicates maps and scrolls, and sorts chests into labeled aisles.',
    primaryAction: 'Write Chronicle',
    secondaryAction: 'Sort Aisles',
    recipePattern: ['IFP', 'BKB', 'OOO'],
    recipeKey: { I: 'minecraft:ink_sac', F: 'minecraft:feather', P: 'minecraft:paper', B: 'minecraft:book', K: 'minecraft:lectern', O: 'minecraft:dark_oak_planks' },
    controls: [
      { id: 'label_rule', label: 'Label Rules', type: 'select', options: ['By Material', 'By Guild', 'Alphabetical'], defaultValue: 'By Guild' },
      { id: 'auto_copy_scrolls', label: 'Copy Scrolls', type: 'toggle', defaultValue: true },
      { id: 'aisle_radius', label: 'Archive Radius', type: 'slider', min: 6, max: 20, unit: 'blk', defaultValue: 12 },
    ],
  },
  {
    id: 'alchemist',
    name: 'Alchemist',
    subtitle: 'Enchanter',
    guild: 'defense',
    workstationId: 'arcane_lectern',
    workstationName: 'Arcane Lectern',
    accentHex: '#4F46E5',
    robeHex: '#1E1B4B',
    trimHex: '#818CF8',
    summary: 'Repairs worn worker gear, applies basic tool enchantments, and recharges village lamps.',
    primaryAction: 'Repair & Infuse',
    secondaryAction: 'Check Lapis',
    recipePattern: ['LAL', 'BEB', 'OOO'],
    recipeKey: { L: 'minecraft:lapis_lazuli', A: 'minecraft:amethyst_shard', B: 'minecraft:book', E: 'minecraft:obsidian', O: 'minecraft:deepslate_tiles' },
    controls: [
      { id: 'enchant_choice', label: 'Enchantment', type: 'select', options: ['Unbreaking I', 'Efficiency I', 'Mending Pulse'], defaultValue: 'Unbreaking I' },
      { id: 'lapis_reserve', label: 'Lapis Reserve', type: 'slider', min: 4, max: 64, unit: 'qty', defaultValue: 16 },
      { id: 'auto_recharge', label: 'Recharge Beacons', type: 'toggle', defaultValue: true },
    ],
  },
];

export function getSpecialistById(id: string): SpecialistSpec | undefined {
  return SPECIALIST_SPECS.find((s) => s.id === id);
}

export function getSpecialistsByGuild(guild: WorkforceGuild): SpecialistSpec[] {
  return SPECIALIST_SPECS.filter((s) => s.guild === guild);
}

export function sanitizeWorkforceModId(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32) || 'villageworkforce';
}

export function sanitizeWorkforcePackage(raw: string): string {
  const parts = raw
    .toLowerCase()
    .split('.')
    .map((p) => p.replace(/[^a-z0-9_]/g, ''))
    .filter(Boolean);
  return parts.length >= 2 ? parts.join('.') : 'com.example.villageworkforce';
}
