import { DEFAULT_CONFIG, type VRConfig } from '../utils/relationsEngine';

export interface RelationsModConfig {
  modId: string;
  modName: string;
  packageName: string;
  modVersion: string;
  minecraftVersion: string;
  targetMcVersion: '26.2';
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  gradleVersion: string;
  javaTarget: '25';
  giveGuideBookOnJoin: boolean;
  rules: VRConfig;
}

export const DEFAULT_RELATIONS_MOD_CONFIG: RelationsModConfig = {
  modId: 'villagerrelations',
  modName: 'Villager Relations',
  packageName: 'com.yourname.villagerrelations',
  modVersion: '1.0.0',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.20.2',
  gradleVersion: '9.9.4',
  javaTarget: '25',
  giveGuideBookOnJoin: true,
  rules: DEFAULT_CONFIG,
};

export interface RelationsTextureSpec {
  id: string;
  label: string;
  category: 'block' | 'item' | 'overlay' | 'ui';
  relPath: string; // relative to assets/villagerrelations/
  url: string;
  size: number;
}

export const RELATIONS_TEXTURE_SPECS: RelationsTextureSpec[] = [
  { id: 'icon', label: 'Mod Icon (64×64)', category: 'ui', relPath: 'icon.png', url: '/assets/relations/icon.png', size: 64 },
  { id: 'status_icons', label: 'Status Icon Sheet', category: 'ui', relPath: 'textures/gui/status_icons.png', url: '/assets/relations/textures/gui/status_icons.png', size: 64 },
  { id: 'altar_stand_top', label: 'Altar Stand (Top)', category: 'block', relPath: 'textures/block/altar_stand_top.png', url: '/assets/relations/textures/block/altar_stand_top.png', size: 32 },
  { id: 'altar_stand_side', label: 'Altar Stand (Side)', category: 'block', relPath: 'textures/block/altar_stand_side.png', url: '/assets/relations/textures/block/altar_stand_side.png', size: 32 },
  { id: 'registry_board_top', label: 'Registry Board (Top)', category: 'block', relPath: 'textures/block/registry_board_top.png', url: '/assets/relations/textures/block/registry_board_top.png', size: 32 },
  { id: 'registry_board_side', label: 'Registry Board (Side)', category: 'block', relPath: 'textures/block/registry_board_side.png', url: '/assets/relations/textures/block/registry_board_side.png', size: 32 },
  { id: 'cradle_wood', label: 'Nursery Cradle Wood', category: 'block', relPath: 'textures/block/cradle_wood.png', url: '/assets/relations/textures/block/cradle_wood.png', size: 32 },
  { id: 'wedding_ring_iron', label: 'Iron Wedding Ring', category: 'item', relPath: 'textures/item/wedding_ring_iron.png', url: '/assets/relations/textures/item/wedding_ring_iron.png', size: 32 },
  { id: 'wedding_ring_gold', label: 'Gold Wedding Ring', category: 'item', relPath: 'textures/item/wedding_ring_gold.png', url: '/assets/relations/textures/item/wedding_ring_gold.png', size: 32 },
  { id: 'wedding_ring_diamond', label: 'Diamond Wedding Ring', category: 'item', relPath: 'textures/item/wedding_ring_diamond.png', url: '/assets/relations/textures/item/wedding_ring_diamond.png', size: 32 },
  { id: 'divorce_scroll', label: 'Divorce Scroll', category: 'item', relPath: 'textures/item/divorce_scroll.png', url: '/assets/relations/textures/item/divorce_scroll.png', size: 32 },
  { id: 'guide_book', label: 'Relations Guide Book', category: 'item', relPath: 'textures/item/guide_book.png', url: '/assets/relations/textures/item/guide_book.png', size: 32 },
  { id: 'officiant', label: 'Officiant Profession', category: 'overlay', relPath: 'textures/entity/villager/profession/officiant.png', url: '/assets/relations/textures/entity/villager/profession/officiant.png', size: 64 },
  { id: 'bride_flower_crown', label: 'Bride Flower Crown', category: 'overlay', relPath: 'textures/entity/villager/overlay/bride_flower_crown.png', url: '/assets/relations/textures/entity/villager/overlay/bride_flower_crown.png', size: 64 },
  { id: 'mayor_sash', label: 'Mayor Sash Overlay', category: 'overlay', relPath: 'textures/entity/villager/overlay/mayor_sash.png', url: '/assets/relations/textures/entity/villager/overlay/mayor_sash.png', size: 64 },
  { id: 'elder_overlay', label: 'Elder Overlay', category: 'overlay', relPath: 'textures/entity/villager/overlay/elder_overlay.png', url: '/assets/relations/textures/entity/villager/overlay/elder_overlay.png', size: 64 },
  { id: 'baby_boy_outfit', label: 'Baby Boy Outfit', category: 'overlay', relPath: 'textures/entity/villager/overlay/baby_boy_outfit.png', url: '/assets/relations/textures/entity/villager/overlay/baby_boy_outfit.png', size: 64 },
  { id: 'baby_girl_outfit', label: 'Baby Girl Outfit', category: 'overlay', relPath: 'textures/entity/villager/overlay/baby_girl_outfit.png', url: '/assets/relations/textures/entity/villager/overlay/baby_girl_outfit.png', size: 64 },
];

export interface RelationsGuidePage {
  page: number;
  title: string;
  subtitle: string;
  bullets: string[];
  tip: string;
}

export const RELATIONS_GUIDE_PAGES: RelationsGuidePage[] = [
  {
    page: 1,
    title: 'Welcome & Overview',
    subtitle: 'Marriage, families & village governance in Minecraft 26.2',
    bullets: [
      'Villager Relations tracks a persistent relationship state machine across reloads: SINGLE, COURTING, ENGAGED, MARRIED, and WIDOWED.',
      'Pairs with Villager Gender, Golem Family, and Builder Villager via soft detection—zero hard cross-mod dependencies required.',
      'Every player receives this 7-page Guide Book once on first world join (configurable in config/villagerrelations.json).',
    ],
    tip: 'Shift-right-click any villager with an empty hand to open the Courtship & Affection panel.',
  },
  {
    page: 2,
    title: 'Courtship & Gifts',
    subtitle: 'Raising affection from strangers to engaged',
    bullets: [
      'Poppy (+8), Emerald (+5), Cake (+15), Enchanted Book (+20), and Netherite Scrap (+30) build pair affection toward 100.',
      'Reaching 60 affection transitions the pair to COURTING; reaching 85 transitions them to ENGAGED.',
      'After 3 inactive days, affection decays by 1 per day unless the couple exchanges gifts or shares a home.',
    ],
    tip: 'Pair affection values and gift tables are fully tunable in the Interactive GUIs → Config Tuner tab.',
  },
  {
    page: 3,
    title: 'Officiant & Wedding Ceremony',
    subtitle: 'Altar Stand POI & 100-tick ceremony task',
    bullets: [
      'Craft an Altar Stand to claim a village Officiant profession villager with custom ceremonial vestments.',
      'Bring an Engaged pair near the Altar Stand with an Iron, Gold, or Diamond Wedding Ring to start the 100-tick ceremony.',
      'On completion, both spouses link bidirectionally, gain +10 standing bonus, and trigger the Until Death Do Us Part advancement.',
    ],
    tip: 'Higher-tier rings add extra affection buffer and richer particle celebrations.',
  },
  {
    page: 4,
    title: 'Double Beds & Nursery Cradles',
    subtitle: 'Family home detection inside an 8×8×4 volume',
    bullets: [
      'All 16 dye colors of Double Bed blocks restrict shared sleeping strictly to confirmed married spouses.',
      'Place a Nursery Cradle within an 8×8×4 bounding box around a claimed Double Bed to register a Family Home.',
      'Raising a child to adulthood awards both parents +15 standing and unlocks the Growing Family advancement.',
    ],
    tip: 'Check the Registry Board → Housing Map tab to confirm every couple has a valid home link.',
  },
  {
    page: 5,
    title: 'Divorce & Mourning',
    subtitle: 'Separation handling & widow recovery',
    bullets: [
      'Use a Divorce Scroll—or let affection fall below 10 for 7 days—to cleanly clear spouse links on both villagers.',
      'Divorce applies a -5 standing penalty while strictly preserving all parent-to-child family-tree references.',
      'If a married spouse dies, the survivor enters WIDOWED for 24,000 ticks with a 20% work-speed debuff before returning to SINGLE.',
    ],
    tip: 'Try the Simulate Spouse Death button inside the Simulator tab to watch mourning & recovery.',
  },
  {
    page: 6,
    title: 'Registry Board & Mayor Elections',
    subtitle: 'Standing Ledger & deterministic town leadership',
    bullets: [
      'Right-click a Village Registry Board to open the 5-tab GUI: Directory, Housing Map, Standing Ledger, Elections, and Help.',
      'Villagers earn +1 standing per day working, +10 for marriage, and +15 for raising a child; idling deducts -1.',
      'Candidates with ≥20 standing qualify for Mayor elections resolved deterministically from standing scores.',
    ],
    tip: 'Elected Mayors wear the gilded Mayor Sash overlay and unlock daily village decree cooldowns.',
  },
  {
    page: 7,
    title: 'Commands & GameTests',
    subtitle: '/vrelations suite & 9 automated specification tests',
    bullets: [
      'Available subcommands: /vrelations info, setaffection, marry, divorce, standing, election start, and reload.',
      'GitHub Actions runs both gradle test runGametest (9 GameTests matching Sec. 21.1) and gradle build on Java 25.',
      'Download the standalone JAR directly from the Actions tab artifact or tagged GitHub Releases.',
    ],
    tip: 'All 9 GameTests can be executed live right inside the Studio Simulator tab.',
  },
];

export const RELATIONS_HIGHLIGHTS: string[] = [
  'Officiant, Altar Stand, 16 Double Beds & Nursery Cradle',
  '14 systems, 6 soft mod hooks & 3 custom GUIs',
  '18 Faithful-style PNGs, Mayor elections & 9 GameTests',
];

export type RelationsModuleCategory = 'relationships' | 'ceremonies' | 'governance';

export interface RelationsIncludedModule {
  id: string;
  title: string;
  category: RelationsModuleCategory;
  primaryFile: string;
  summary: string;
}

export const RELATIONS_INCLUDED_MODULES: RelationsIncludedModule[] = [
  {
    id: 'state-machine',
    title: 'Relationship State Machine',
    category: 'relationships',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/data/RelationshipComponent.java',
    summary: 'Tracks SINGLE, COURTING, ENGAGED, MARRIED, and WIDOWED states with TrackedData and NBT persistence across reloads.',
  },
  {
    id: 'courtship-gifts',
    title: 'Courtship Gifts & Affection Panel',
    category: 'relationships',
    primaryFile: 'src/client/java/com/yourname/villagerrelations/screen/GiftExchangeScreen.java',
    summary: 'Poppy, Emerald, Cake, Enchanted Book, and Netherite Scrap gifts build affection; shift-right-click opens the affection GUI.',
  },
  {
    id: 'divorce-separation',
    title: 'Divorce & Separation Handling',
    category: 'relationships',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/item/DivorceScrollItem.java',
    summary: 'Clears spouse links cleanly via Divorce Scroll or prolonged low affection while preserving parent-to-child family trees.',
  },
  {
    id: 'mourning-ai',
    title: 'Mourning & Widow Behavior',
    category: 'relationships',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/VillagerRelations.java',
    summary: 'Listens to AFTER_DEATH events to trigger WIDOWED mourning duration, work-speed debuff, and recovery back to SINGLE.',
  },
  {
    id: 'officiant-ai',
    title: 'Officiant Profession & Ceremony AI',
    category: 'ceremonies',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/profession/OfficiantBrain.java',
    summary: 'Custom Officiant villager runs the 100-tick CeremonyTask, invites up to 12 nearby guests, spawns particles, and chimes bells.',
  },
  {
    id: 'altar-rings',
    title: 'Altar Stand & Wedding Rings',
    category: 'ceremonies',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/block/AltarStandBlock.java',
    summary: 'Altar Stand workstation POI opens the 3-panel OfficiantScreen with Iron (+0), Gold (+2), and Diamond (+5) ring bonuses.',
  },
  {
    id: 'double-beds',
    title: '16-Color Double Beds',
    category: 'ceremonies',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/block/DoubleBedBlock.java',
    summary: 'Registers all 16 Minecraft dye colors of Double Bed blocks with provisional spouse claiming and shared sleeping checks.',
  },
  {
    id: 'nursery-cradle',
    title: 'Nursery Cradle & Family Homes',
    category: 'ceremonies',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/block/CradleBlock.java',
    summary: 'Detects valid Family Homes within an 8×8×4 volume around claimed Double Beds and tracks child upbringing to adulthood.',
  },
  {
    id: 'wedding-hall-blueprint',
    title: 'Wedding Hall Blueprint Hook',
    category: 'ceremonies',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/structure/WeddingHallBlueprint.java',
    summary: 'Soft-registers the 12-seat Wedding Hall / Chapel schematic (wedding_hall.nbt) when villagerbuilder is installed.',
  },
  {
    id: 'registry-board',
    title: '5-Tab Village Registry Board GUI',
    category: 'governance',
    primaryFile: 'src/client/java/com/yourname/villagerrelations/screen/RegistryBoardScreen.java',
    summary: 'Provides Directory, Housing Map, Standing Ledger, Elections, and Help tabs from a single town-square workstation block.',
  },
  {
    id: 'standing-elections',
    title: 'Standing Ledger, Elder & Mayor Elections',
    category: 'governance',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/data/StandingLedger.java',
    summary: 'Awards standing for work, marriage, children, and raid defense; runs deterministic Mayor elections and Elder eligibility.',
  },
  {
    id: 'nametag-overlays',
    title: 'Nametag Icons & Outfit Overlays',
    category: 'governance',
    primaryFile: 'src/client/java/com/yourname/villagerrelations/mixin/client/VillagerEntityRendererMixin.java',
    summary: 'Renders relationship status icons alongside gender symbols plus Officiant, Mayor Sash, Elder, Bride, and Baby overlays.',
  },
  {
    id: 'commands-suite',
    title: '/vrelations Command Suite',
    category: 'governance',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/command/VillagerRelationsCommand.java',
    summary: 'Full admin and debugging commands: info, setaffection, marry, divorce, standing, election start, and config reload.',
  },
  {
    id: 'guide-and-gametests',
    title: '7-Page Guide Book & 9 GameTests',
    category: 'governance',
    primaryFile: 'src/main/java/com/yourname/villagerrelations/gametest/VillagerRelationsGameTests.java',
    summary: 'Grants the in-game Guide Book once on first join and ships 9 automated Fabric GameTests matching Spec Sec. 21.1.',
  },
];

export interface RelationsCompatMod {
  modId: string;
  name: string;
  loaderFlag: string;
  availability: 'studio' | 'workforce-job' | 'external';
  studioTarget?: 'studio' | 'golem' | 'builder' | 'workforce';
  studioLabel?: string;
  integrationNote: string;
}

export const RELATIONS_COMPAT_MODS: RelationsCompatMod[] = [
  {
    modId: 'villagergender',
    name: 'Villager Gender',
    loaderFlag: 'HAS_VILLAGER_GENDER',
    availability: 'studio',
    studioTarget: 'studio',
    studioLabel: 'Open Villager Gender',
    integrationNote: 'Pairs matchmaking nametag status icons cleanly beside gender symbols without overriding male/female skins.',
  },
  {
    modId: 'golemfamily',
    name: 'Golem Family',
    loaderFlag: 'HAS_GOLEM_FAMILY',
    availability: 'studio',
    studioTarget: 'golem',
    studioLabel: 'Open Golem Family',
    integrationNote: 'Optional family-village detection hook allowing Golem Family companions to coexist alongside married villagers.',
  },
  {
    modId: 'villagerbuilder',
    name: 'Builder Villager',
    loaderFlag: 'HAS_VILLAGER_BUILDER',
    availability: 'studio',
    studioTarget: 'builder',
    studioLabel: 'Open Builder Villager',
    integrationNote: 'Soft-registers the 12-seat Wedding Hall / Chapel schematic (wedding_hall.nbt) via WeddingHallBlueprint.',
  },
  {
    modId: 'townbanker',
    name: 'Town Banker',
    loaderFlag: 'HAS_TOWN_BANKER',
    availability: 'workforce-job',
    studioTarget: 'workforce',
    studioLabel: 'View in Workforce',
    integrationNote: 'Suggested in fabric.mod.json & detected at init for treasury/economy synergy; also built as a Village Workforce guild job.',
  },
  {
    modId: 'siegetinker',
    name: 'Siege Tinker',
    loaderFlag: 'HAS_SIEGE_TINKER',
    availability: 'workforce-job',
    studioTarget: 'workforce',
    studioLabel: 'View in Workforce',
    integrationNote: 'Suggested in fabric.mod.json & detected at init for raid-defense synergy; also built as a Village Workforce guild job.',
  },
  {
    modId: 'festivalorganizer',
    name: 'Festival Organizer',
    loaderFlag: 'HAS_FESTIVAL_ORGANIZER',
    availability: 'external',
    integrationNote: 'Suggested in fabric.mod.json & detected via FabricLoader.isModLoaded for optional village celebration events.',
  },
];

export type RelationsProfessionGroup = 'custom' | 'overlay' | 'vanilla' | 'companion';

export interface RelationsProfessionSpec {
  id: string;
  name: string;
  group: RelationsProfessionGroup;
  workstation: string;
  eligibility: string;
  textureUrl?: string;
  sourceRef: string;
  summary: string;
}

export const RELATIONS_PROFESSIONS: RelationsProfessionSpec[] = [
  {
    id: 'officiant',
    name: 'Officiant',
    group: 'custom',
    workstation: 'Altar Stand (altar_stand POI)',
    eligibility: 'Any adult unassigned villager within 48 blocks',
    textureUrl: '/assets/relations/textures/entity/villager/profession/officiant.png',
    sourceRef: 'MRRegistries.java · OfficiantBrain.java',
    summary: 'Registered custom profession (villagerrelations:officiant) that hosts the 3-panel OfficiantScreen and runs 100-tick wedding ceremonies.',
  },
  {
    id: 'mayor',
    name: 'Village Mayor',
    group: 'overlay',
    workstation: 'Village Registry Board',
    eligibility: 'Standing ≥ 20 & winner of deterministic election',
    textureUrl: '/assets/relations/textures/entity/villager/overlay/mayor_sash.png',
    sourceRef: 'RelationshipComponent.java (IS_MAYOR)',
    summary: 'Civic title layered onto any adult profession; displays the gilded Mayor Sash overlay and manages daily decree cooldowns.',
  },
  {
    id: 'elder',
    name: 'Village Elder',
    group: 'overlay',
    workstation: 'Village Registry Board',
    eligibility: 'Standing ≥ 10 & senior village age',
    textureUrl: '/assets/relations/textures/entity/villager/overlay/elder_overlay.png',
    sourceRef: 'RelationshipComponent.java (IS_ELDER)',
    summary: 'Honored elder title layered onto veteran villagers with its own visual overlay and priority standing tracking.',
  },
  {
    id: 'bride',
    name: 'Bride / Ceremony Crown',
    group: 'overlay',
    workstation: 'Altar Stand',
    eligibility: 'Active participant in CEREMONY_POSE',
    textureUrl: '/assets/relations/textures/entity/villager/overlay/bride_flower_crown.png',
    sourceRef: 'VillagerEntityRendererMixin.java',
    summary: 'Temporary wedding overlay rendered automatically during the 100-tick ceremony at the Altar Stand.',
  },
  {
    id: 'child',
    name: 'Child (Baby Boy / Girl)',
    group: 'overlay',
    workstation: 'Nursery Cradle (8×8×4 Home)',
    eligibility: 'Born to married pair; excluded from romance',
    textureUrl: '/assets/relations/textures/entity/villager/overlay/baby_boy_outfit.png',
    sourceRef: 'CradleBlock.java · baby_boy/girl_outfit.png',
    summary: 'Wears baby boy/girl outfits while raised in a Nursery Cradle; grants parents +15 standing upon reaching adulthood.',
  },
  {
    id: 'farmer',
    name: 'Farmer',
    group: 'vanilla',
    workstation: 'Composter',
    eligibility: 'Adult · Full marriage, standing & election support',
    sourceRef: 'relationsEngine.ts (Elena)',
    summary: 'Earns daily work standing, exchanges gifts, claims Double Beds, and can serve as Mayor (seed Mayor in simulator).',
  },
  {
    id: 'blacksmith',
    name: 'Blacksmith',
    group: 'vanilla',
    workstation: 'Blast Furnace / Smithing Table',
    eligibility: 'Adult · Full marriage, standing & election support',
    sourceRef: 'relationsEngine.ts (Marcus)',
    summary: 'Full relationship state machine participant; gains marriage/child bonuses and defends family home standing.',
  },
  {
    id: 'librarian',
    name: 'Librarian',
    group: 'vanilla',
    workstation: 'Lectern',
    eligibility: 'Adult · Full marriage, standing & election support',
    sourceRef: 'relationsEngine.ts (Clara)',
    summary: 'Supports courtship gifts (loves Enchanted Books), wedding ceremonies, Registry Board tracking, and Mayor candidacy.',
  },
  {
    id: 'mason',
    name: 'Mason',
    group: 'vanilla',
    workstation: 'Stonecutter',
    eligibility: 'Adult · Full marriage, standing & election support',
    sourceRef: 'relationsEngine.ts (Julian)',
    summary: 'Builds daily standing from workstation cycles, claims family housing, and joins village ceremony guest lists.',
  },
  {
    id: 'cleric',
    name: 'Cleric',
    group: 'vanilla',
    workstation: 'Brewing Stand',
    eligibility: 'Adult · Full marriage, standing & election support',
    sourceRef: 'relationsEngine.ts (Mira)',
    summary: 'Participates in courtship, mourning recovery, standing ledger, and deterministic town elections.',
  },
  {
    id: 'shepherd',
    name: 'Shepherd',
    group: 'vanilla',
    workstation: 'Loom',
    eligibility: 'Adult · Full marriage, standing & election support',
    sourceRef: 'relationsEngine.ts (Arthur)',
    summary: 'Full compatibility with mourning/widow state transitions and Elder status overlays (seed Elder in simulator).',
  },
  {
    id: 'butcher',
    name: 'Butcher',
    group: 'vanilla',
    workstation: 'Smoker',
    eligibility: 'Adult · Full marriage, standing & election support',
    sourceRef: 'relationsEngine.ts (Sylvie)',
    summary: 'Eligible for courtship, Double Bed ownership, Registry Board standing rankings, and Mayor elections.',
  },
  {
    id: 'unassigned',
    name: 'Unassigned / Nitwit',
    group: 'vanilla',
    workstation: 'None (eligible to claim Altar Stand)',
    eligibility: 'Adult · Transitions to Officiant near Altar Stand',
    sourceRef: 'RelationshipComponent.java · relationsEngine.ts (Rowan)',
    summary: 'Jobless adult villagers retain full relationship eligibility and are the primary candidates to claim an open Altar Stand.',
  },
  {
    id: 'townbanker',
    name: 'Town Banker',
    group: 'companion',
    workstation: 'Vault Counter (optional mod)',
    eligibility: 'Soft-linked via HAS_TOWN_BANKER',
    sourceRef: 'fabric.mod.json · VillagerRelations.java',
    summary: 'Optional companion profession hook for emerald treasury integration; also implemented inside the Village Workforce mod.',
  },
  {
    id: 'siegetinker',
    name: 'Siege Tinker',
    group: 'companion',
    workstation: 'Ballista Anvil (optional mod)',
    eligibility: 'Soft-linked via HAS_SIEGE_TINKER',
    sourceRef: 'fabric.mod.json · VillagerRelations.java',
    summary: 'Optional companion profession hook for raid-defense standing synergy; also implemented inside the Village Workforce mod.',
  },
  {
    id: 'festivalorganizer',
    name: 'Festival Organizer',
    group: 'companion',
    workstation: 'External Companion Mod',
    eligibility: 'Soft-linked via HAS_FESTIVAL_ORGANIZER',
    sourceRef: 'fabric.mod.json · VillagerRelations.java',
    summary: 'Optional companion profession hook for coordinating village celebrations with weddings and Mayor elections.',
  },
];

export function sanitizeRelationsModId(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32) || 'villagerrelations';
}

export function sanitizeRelationsPackage(raw: string): string {
  const parts = raw
    .toLowerCase()
    .split('.')
    .map((p) => p.replace(/[^a-z0-9_]/g, ''))
    .filter(Boolean);
  return parts.length >= 2 ? parts.join('.') : 'com.yourname.villagerrelations';
}
