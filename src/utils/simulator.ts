import type {
  ModConfig,
  NameCulture,
  NameDisplayFormat,
  SimulatedVillager,
  VillagerGender,
} from '../types/mod';
import { getMergedNamePool } from './extraGenerators';

export const VILLAGER_PROFESSIONS = [
  'Villager',
  'Farmer',
  'Librarian',
  'Blacksmith',
  'Cleric',
  'Fletcher',
  'Cartographer',
  'Butcher',
  'Mason',
  'Shepherd',
];

export const VILLAGER_BIOMES = ['Plains', 'Taiga', 'Savanna', 'Desert', 'Snow', 'Swamp', 'Jungle'];

export const MALE_FIRST_NAMES = [
  'Arthur',
  'Bram',
  'Caleb',
  'Doran',
  'Elias',
  'Finn',
  'Gideon',
  'Henrik',
  'Isaac',
  'Jonas',
  'Kieran',
  'Lucas',
  'Milo',
  'Nolan',
  'Owen',
  'Peter',
  'Rowan',
  'Silas',
  'Theo',
  'Victor',
  'Willem',
  'Ezra',
  'Gavin',
  'Tomas',
];

export const FEMALE_FIRST_NAMES = [
  'Ada',
  'Brenna',
  'Clara',
  'Dahlia',
  'Elena',
  'Freya',
  'Greta',
  'Hanna',
  'Iris',
  'Julia',
  'Klara',
  'Lina',
  'Mara',
  'Nora',
  'Opal',
  'Petra',
  'Rosie',
  'Sylvia',
  'Tessa',
  'Vera',
  'Wren',
  'Etta',
  'Maren',
  'Sofia',
];

// Deterministic Mulberry32 PRNG for reproducible tests and consistent UI behavior
export function createPrng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pseudoUuid(rng: () => number): string {
  const hex = '0123456789abcdef';
  const seg = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i++) out += hex[Math.floor(rng() * 16)];
    return out;
  };
  return `${seg(8)}-${seg(4)}-4${seg(3)}-a${seg(3)}-${seg(12)}`;
}

type SimConfig = Pick<ModConfig, 'femaleChance' | 'nametagMode' | 'maleSymbol' | 'femaleSymbol'> & {
  enableCustomNames?: boolean;
  enableSurnames?: boolean;
  nameCulture?: NameCulture;
  nameDisplayFormat?: NameDisplayFormat;
  enableGenderedBreeding?: boolean;
  enableTwins?: boolean;
  twinChancePct?: number;
  enableGrowthStages?: boolean;
};

export function pickVillagerName(
  gender: VillagerGender,
  rng: () => number,
  culture: NameCulture = 'english',
): string {
  const merged = getMergedNamePool(culture);
  const pool = gender === 'FEMALE' ? merged.female : merged.male;
  return pool[Math.floor(rng() * pool.length)];
}

export function pickVillagerSurname(
  rng: () => number,
  culture: NameCulture = 'english',
): string {
  const merged = getMergedNamePool(culture);
  return merged.surnames[Math.floor(rng() * merged.surnames.length)];
}

export function formatVillagerDisplayName(
  profession: string,
  gender: VillagerGender,
  config: Pick<ModConfig, 'nametagMode' | 'maleSymbol' | 'femaleSymbol'> & {
    enableCustomNames?: boolean;
    enableSurnames?: boolean;
    nameDisplayFormat?: NameDisplayFormat;
  },
  firstName?: string,
  lastName?: string,
): string {
  const fmt = config.nameDisplayFormat || 'first_last_symbol';
  const hasCustom = Boolean(config.enableCustomNames && firstName);
  const fullName =
    hasCustom && config.enableSurnames && lastName ? `${firstName} ${lastName}` : firstName || '';

  let baseLabel = profession;
  if (hasCustom) {
    if (fmt === 'first_symbol') baseLabel = firstName!;
    else if (fmt === 'profession_only') baseLabel = profession;
    else if (fmt === 'first_profession_symbol') baseLabel = `${firstName} — ${profession}`;
    else baseLabel = fullName;
  }

  if (config.nametagMode === 'hidden') {
    return baseLabel;
  }
  const symbol = gender === 'FEMALE' ? config.femaleSymbol || '♀' : config.maleSymbol || '♂';
  return `${baseLabel} ${symbol}`;
}

export function spawnVillagerBatch(
  count: number,
  config: SimConfig,
  existingCount: number,
  seed: number,
): SimulatedVillager[] {
  const rng = createPrng(seed);
  const threshold = Math.max(0, Math.min(100, config.femaleChance)) / 100;
  const culture = config.nameCulture || 'english';
  const result: SimulatedVillager[] = [];

  for (let i = 0; i < count; i++) {
    const isFemale = rng() < threshold;
    const gender: VillagerGender = isFemale ? 'FEMALE' : 'MALE';
    const genderCode: 0 | 1 = isFemale ? 1 : 0;
    const firstName = pickVillagerName(gender, rng, culture);
    const lastName = pickVillagerSurname(rng, culture);
    const profession = VILLAGER_PROFESSIONS[Math.floor(rng() * VILLAGER_PROFESSIONS.length)];
    const biome = VILLAGER_BIOMES[Math.floor(rng() * VILLAGER_BIOMES.length)];
    const idx = existingCount + i + 1;
    const variantIndex = Math.floor(rng() * (isFemale ? 4 : 3));

    result.push({
      id: `v-${idx}`,
      uuid: pseudoUuid(rng),
      firstName,
      lastName,
      isBaby: false,
      lifeStage: 'Adult',
      variantIndex,
      profession,
      biome,
      gender,
      genderCode,
      savedGenderCode: genderCode,
      loadedGenderCode: genderCode,
      persistedOk: true,
      displayName: formatVillagerDisplayName(profession, gender, config, firstName, lastName),
      spawnTick: idx * 20,
    });
  }

  return result;
}

/**
 * Simulates chunk unload -> NBT save (ValueOutput.putInt) -> world restart -> NBT load (ValueInput.getIntOr).
 * When simulateBug is true, reproduces the common mistake of re-rolling gender inside the constructor/load path.
 */
export function simulateSaveAndReload(
  villagers: SimulatedVillager[],
  config: Pick<ModConfig, 'femaleChance' | 'nametagMode' | 'maleSymbol' | 'femaleSymbol'> & {
    enableCustomNames?: boolean;
  },
  seed: number,
  simulateBug = false,
): SimulatedVillager[] {
  const rng = createPrng(seed);
  const threshold = Math.max(0, Math.min(100, config.femaleChance)) / 100;

  // Step 4a: serialize to simulated NBT map keyed by UUID
  const nbtStore = new Map<string, 0 | 1>();
  for (const v of villagers) {
    nbtStore.set(v.uuid, v.genderCode);
  }

  // Step 4b: wipe live instances and deserialize
  return villagers.map((v) => {
    const saved = nbtStore.get(v.uuid) ?? 0;
    const loaded: 0 | 1 = simulateBug ? (rng() < threshold ? 1 : 0) : saved;
    const gender: VillagerGender = loaded === 1 ? 'FEMALE' : 'MALE';
    return {
      ...v,
      savedGenderCode: saved,
      loadedGenderCode: loaded,
      genderCode: loaded,
      gender,
      persistedOk: saved === loaded,
      displayName: formatVillagerDisplayName(v.profession, gender, config, v.firstName),
    };
  });
}

export interface BreedingAttemptResult {
  allowed: boolean;
  reason: string;
  baby: SimulatedVillager | null;
  twin?: SimulatedVillager | null;
}

/**
 * Mirrors VillagerGenderBreeding.canPairBreed(...) and gender-aware offspring rolling.
 */
export function simulateBreedingPair(
  parentA: Pick<SimulatedVillager, 'gender' | 'biome' | 'firstName' | 'lastName'>,
  parentB: Pick<SimulatedVillager, 'gender' | 'biome' | 'firstName' | 'lastName'>,
  config: SimConfig,
  existingCount: number,
  seed: number,
): BreedingAttemptResult {
  const requireOpposite = config.enableGenderedBreeding ?? true;
  if (requireOpposite && parentA.gender === parentB.gender) {
    return {
      allowed: false,
      reason: `Blocked: both parents are ${parentA.gender}. Pair one MALE and one FEMALE villager to breed.`,
      baby: null,
    };
  }

  const rng = createPrng(seed);
  const threshold = Math.max(0, Math.min(100, config.femaleChance)) / 100;
  const culture = config.nameCulture || 'english';
  const familySurname = parentA.lastName || parentB.lastName || pickVillagerSurname(rng, culture);

  const makeOffspring = (idSuffix: string, isTwin: boolean): SimulatedVillager => {
    const isFemale = rng() < threshold;
    const gender: VillagerGender = isFemale ? 'FEMALE' : 'MALE';
    const genderCode: 0 | 1 = isFemale ? 1 : 0;
    const firstName = pickVillagerName(gender, rng, culture);
    const biome = rng() < 0.5 ? parentA.biome : parentB.biome;
    const idx = existingCount + (isTwin ? 2 : 1);
    return {
      id: `v-baby-${idx}-${idSuffix}`,
      uuid: pseudoUuid(rng),
      firstName,
      lastName: familySurname,
      isBaby: true,
      isTwin,
      lifeStage: config.enableGrowthStages ? 'Newborn' : 'Child',
      variantIndex: Math.floor(rng() * (isFemale ? 4 : 3)),
      profession: 'Unemployed (Baby)',
      biome,
      gender,
      genderCode,
      savedGenderCode: genderCode,
      loadedGenderCode: genderCode,
      persistedOk: true,
      displayName: formatVillagerDisplayName(
        'Baby Villager',
        gender,
        config,
        firstName,
        familySurname,
      ),
      spawnTick: idx * 20,
    };
  };

  const baby = makeOffspring('a', false);
  const twinChance = config.enableTwins ? Math.max(0, Math.min(100, config.twinChancePct ?? 8)) / 100 : 0;
  const twin = twinChance > 0 && rng() < twinChance ? makeOffspring('b', true) : null;

  return {
    allowed: true,
    reason: twin
      ? `Twins born! ${baby.displayName} & ${twin.displayName} (${baby.biome} robe, shared surname ${familySurname}).`
      : requireOpposite
        ? `Allowed: opposite-gender pair produced baby ${baby.displayName} (${baby.biome} robe).`
        : `Allowed (breeding check disabled): produced baby ${baby.displayName} (${baby.biome} robe).`,
    baby,
    twin,
  };
}

export interface SimulationStats {
  total: number;
  maleCount: number;
  femaleCount: number;
  malePct: number;
  femalePct: number;
  mismatches: number;
  deviationFromTargetPct: number;
}

export function computeSimulationStats(
  villagers: SimulatedVillager[],
  targetFemaleChance: number,
): SimulationStats {
  const total = villagers.length;
  if (total === 0) {
    return {
      total: 0,
      maleCount: 0,
      femaleCount: 0,
      malePct: 0,
      femalePct: 0,
      mismatches: 0,
      deviationFromTargetPct: 0,
    };
  }
  const femaleCount = villagers.filter((v) => v.gender === 'FEMALE').length;
  const maleCount = total - femaleCount;
  const femalePct = Math.round((femaleCount / total) * 1000) / 10;
  const malePct = Math.round((maleCount / total) * 1000) / 10;
  const mismatches = villagers.filter((v) => !v.persistedOk).length;
  const deviationFromTargetPct = Math.round(Math.abs(femalePct - targetFemaleChance) * 10) / 10;

  return {
    total,
    maleCount,
    femaleCount,
    malePct,
    femalePct,
    mismatches,
    deviationFromTargetPct,
  };
}
