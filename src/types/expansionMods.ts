export type CharterTierId = 'hamlet' | 'village' | 'town' | 'city';

export interface CharterModConfig {
  modId: string;
  modName: string;
  packageName: string;
  modVersion: string;
  minecraftVersion: string;
  targetMcVersion: '26.2' | '1.21.5' | '1.21.4';
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  javaTarget: '25' | '21';

  // Charter & Town Hall
  enableTerritoryBorders: boolean;
  enableTownPerks: boolean;
  baseBorderRadius: number;
  maxBorderRadius: number;

  // Villager Homes & Furniture
  enableFamilyHomeClaims: boolean;
  enableDoorNameplates: boolean;
  enableOakFurniture: boolean;

  // Festival & Market Days
  enableFestivalDays: boolean;
  festivalIntervalDays: number;
  enableFestivalFireworks: boolean;
  enableMarketDiscounts: boolean;
}

export const DEFAULT_CHARTER_MOD_CONFIG: CharterModConfig = {
  modId: 'villagecharter',
  modName: 'Village Charter & Life',
  packageName: 'com.example.villagecharter',
  modVersion: '1.0.0',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',

  enableTerritoryBorders: true,
  enableTownPerks: true,
  baseBorderRadius: 32,
  maxBorderRadius: 96,

  enableFamilyHomeClaims: true,
  enableDoorNameplates: true,
  enableOakFurniture: true,

  enableFestivalDays: true,
  festivalIntervalDays: 7,
  enableFestivalFireworks: true,
  enableMarketDiscounts: true,
};

export interface WorldModConfig {
  modId: string;
  modName: string;
  packageName: string;
  modVersion: string;
  minecraftVersion: string;
  targetMcVersion: '26.2' | '1.21.5' | '1.21.4';
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  javaTarget: '25' | '21';

  // Road & Bridge Planner
  enableRoadUpgrades: boolean;
  enableRiverBridges: boolean;
  enableStreetLanterns: boolean;
  lanternSpacing: number;

  // Pet & Barnkeeper Villagers
  enableBarnkeeperProfession: boolean;
  enableAnimalHerding: boolean;
  enableWoolAndEggTasks: boolean;
  enableNamedVillagePets: boolean;
  herdRadius: number;

  // Dynamic Weather & Seasons Life
  enableWeatherOutfits: boolean;
  enableStormUmbrellas: boolean;
  enableDuskLanterns: boolean;
  enableFireplaceHuddling: boolean;
}

export const DEFAULT_WORLD_MOD_CONFIG: WorldModConfig = {
  modId: 'villageworld',
  modName: 'Village World & Weather',
  packageName: 'com.example.villageworld',
  modVersion: '1.0.0',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',

  enableRoadUpgrades: true,
  enableRiverBridges: true,
  enableStreetLanterns: true,
  lanternSpacing: 6,

  enableBarnkeeperProfession: true,
  enableAnimalHerding: true,
  enableWoolAndEggTasks: true,
  enableNamedVillagePets: true,
  herdRadius: 20,

  enableWeatherOutfits: true,
  enableStormUmbrellas: true,
  enableDuskLanterns: true,
  enableFireplaceHuddling: true,
};

export type WatchShiftId = 'morning' | 'market' | 'patrol' | 'hearth' | 'raid';

export interface WatchModConfig {
  modId: string;
  modName: string;
  packageName: string;
  modVersion: string;
  minecraftVersion: string;
  targetMcVersion: '26.2' | '1.21.5' | '1.21.4';
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  javaTarget: '25' | '21';

  // Village Watch & Patrols
  enableGuardProfession: boolean;
  enableDuskPatrols: boolean;
  enableRaidHornAlerts: boolean;
  enableTrainingSparring: boolean;
  patrolRadius: number;

  // Tavern & Hearth
  enableInnkeeperProfession: boolean;
  enableHearthStewBuffs: boolean;
  enableEveningGatherings: boolean;
  stewWarmthSeconds: number;

  // Market & Notice Board
  enableNoticeBoardBounties: boolean;
  enableMarketBellChimes: boolean;
  enableCaravanRestocks: boolean;
}

export const DEFAULT_WATCH_MOD_CONFIG: WatchModConfig = {
  modId: 'villagewatch',
  modName: 'Village Watch & Hearth',
  packageName: 'com.example.villagewatch',
  modVersion: '1.0.0',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',

  enableGuardProfession: true,
  enableDuskPatrols: true,
  enableRaidHornAlerts: true,
  enableTrainingSparring: true,
  patrolRadius: 28,

  enableInnkeeperProfession: true,
  enableHearthStewBuffs: true,
  enableEveningGatherings: true,
  stewWarmthSeconds: 90,

  enableNoticeBoardBounties: true,
  enableMarketBellChimes: true,
  enableCaravanRestocks: true,
};

export interface WatchShiftInfo {
  id: WatchShiftId;
  label: string;
  hours: string;
  captainAction: string;
  innkeeperAction: string;
  mood: string;
}

export const WATCH_SHIFTS: WatchShiftInfo[] = [
  {
    id: 'morning',
    label: 'Morning Drill',
    hours: '06:00 – 10:00',
    captainAction: 'Spars at Training Dummy and checks perimeter fence posts.',
    innkeeperAction: 'Kindles Hearth Kettle embers and prepares warm stew bowls.',
    mood: 'Crisp dawn whistle & sizzling kettle steam.',
  },
  {
    id: 'market',
    label: 'Market Bell',
    hours: '10:00 – 16:00',
    captainAction: 'Posts bounty notices on the Notice Board and watches traders.',
    innkeeperAction: 'Serves spiced cider & Hearth Stew to passing travelers.',
    mood: 'Bustling trade bell chimes around the town square.',
  },
  {
    id: 'patrol',
    label: 'Dusk Patrol',
    hours: '16:00 – 20:00',
    captainAction: 'Walks the lantern ring and escorts late villagers indoors.',
    innkeeperAction: 'Lights tavern eaves lanterns and sets evening tables.',
    mood: 'Amber watch brazier glow across the square.',
  },
  {
    id: 'hearth',
    label: 'Hearth Evening',
    hours: '20:00 – 23:00',
    captainAction: 'Stands sentry beside the Guard Post with watch horn ready.',
    innkeeperAction: 'Gathers neighbors around the Hearth Kettle for warmth buffs.',
    mood: 'Cozy hearth firelight, stew aroma, and soft chatter.',
  },
  {
    id: 'raid',
    label: 'Raid Alert',
    hours: 'Any Threat',
    captainAction: 'Sounds the brass Watch Horn and rallies defenders to the gate.',
    innkeeperAction: 'Shelters families indoors and distributes emergency stew.',
    mood: 'Urgent horn call echoing between lit lanterns.',
  },
];

export function evaluateWatchShift(id: WatchShiftId): WatchShiftInfo {
  return WATCH_SHIFTS.find((s) => s.id === id) ?? WATCH_SHIFTS[0];
}


export interface CharterTierInfo {
  id: CharterTierId;
  label: string;
  minPopulation: number;
  minBeds: number;
  radiusBonus: number;
  perk: string;
}

export const CHARTER_TIERS: CharterTierInfo[] = [
  {
    id: 'hamlet',
    label: 'Hamlet',
    minPopulation: 2,
    minBeds: 2,
    radiusBonus: 0,
    perk: 'Door claims & household nameplates',
  },
  {
    id: 'village',
    label: 'Village',
    minPopulation: 6,
    minBeds: 6,
    radiusBonus: 16,
    perk: 'Market stalls & scheduled festival days',
  },
  {
    id: 'town',
    label: 'Town',
    minPopulation: 14,
    minBeds: 14,
    radiusBonus: 36,
    perk: 'Faster trade restocks & festival fireworks',
  },
  {
    id: 'city',
    label: 'City',
    minPopulation: 26,
    minBeds: 26,
    radiusBonus: 64,
    perk: 'Full border aura, hero discounts & grand banquets',
  },
];

export function evaluateCharterTier(population: number, beds: number): CharterTierInfo {
  let matched = CHARTER_TIERS[0];
  for (const tier of CHARTER_TIERS) {
    if (population >= tier.minPopulation && beds >= tier.minBeds) {
      matched = tier;
    }
  }
  return matched;
}

export function sanitizeExpansionModId(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned || /^[0-9]/.test(cleaned)) return fallback;
  return cleaned.slice(0, 32);
}

export function sanitizeExpansionPackage(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .replace(/\.+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  if (!cleaned || !cleaned.includes('.')) return fallback;
  return cleaned;
}
