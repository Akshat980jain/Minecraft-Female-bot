import type { ModConfig } from '../types/mod';

export type FeatureCategoryId =
  | 'visuals'
  | 'identity'
  | 'family'
  | 'audio'
  | 'tools'
  | 'polish';

export type BooleanFeatureKey = {
  [K in keyof ModConfig]: ModConfig[K] extends boolean ? K : never;
}[keyof ModConfig];

export interface FeatureCatalogItem {
  key: BooleanFeatureKey;
  category: FeatureCategoryId;
  title: string;
  description: string;
  outputHint: string;
  statusTag?: 'generated' | 'template';
}

export interface FeatureCategoryMeta {
  id: FeatureCategoryId;
  title: string;
  subtitle: string;
}

export const FEATURE_CATEGORIES: FeatureCategoryMeta[] = [
  {
    id: 'visuals',
    title: '1. Visuals, Models & Skins',
    subtitle: 'Skin variants, profession outfits, baby skins, zombie persistence, animations, and nametag colors.',
  },
  {
    id: 'identity',
    title: '2. Names, Lore & Social Identity',
    subtitle: 'Inherited surnames, NBT family tree, localized name pools, display formats, and trade greetings.',
  },
  {
    id: 'family',
    title: '3. Breeding, Family & Village Life',
    subtitle: 'Growth stages, twins, courtship pairing, family protection, inbreeding guard, and gift items.',
  },
  {
    id: 'audio',
    title: '4. Audio & Immersion',
    subtitle: 'Custom female sounds.json hooks, soft baby voices, and per-villager pitch variation.',
  },
  {
    id: 'tools',
    title: '5. In-Game Tools, UI & Player Features',
    subtitle: 'Mod Menu config screen, Inspector/Ring/Scroll items, expanded commands, spawn eggs, advancements, and gamerules.',
  },
  {
    id: 'polish',
    title: '6. Compatibility & Technical Polish',
    subtitle: 'Resource-pack layout, mod compatibility guides, deterministic backfill, multi-version Gradle, wrapper scripts, and metadata.',
  },
];

export const FEATURE_CATALOG: FeatureCatalogItem[] = [
  // 1. Visuals, Models & Skins (10)
  {
    key: 'enableFemaleVariants',
    category: 'visuals',
    title: 'Multiple female skin variants',
    description: '4 distinct 64×64 hair, eye, and dress PNG variants selected deterministically by entity UUID.',
    outputHint: 'variants/female_1..4.png',
    statusTag: 'generated',
  },
  {
    key: 'enableMaleVariants',
    category: 'visuals',
    title: 'Multiple male skin variants',
    description: '3 distinct vanilla-style male robe/beard/hair PNG variants for livelier villages.',
    outputHint: 'variants/male_1..3.png',
    statusTag: 'generated',
  },
  {
    key: 'enableFemaleProfessionOutfits',
    category: 'visuals',
    title: 'Custom female profession outfits',
    description: 'Generates 5 custom 64×64 female apron/hat overlay PNGs (Farmer, Librarian, Cleric, Blacksmith, Fletcher).',
    outputHint: 'female/profession/*.png',
    statusTag: 'generated',
  },
  {
    key: 'enableBabySkins',
    category: 'visuals',
    title: 'Custom female baby & child texture',
    description: 'Bundles a dedicated 64×64 child dress PNG routed automatically when state.isBaby is true.',
    outputHint: 'female/baby.png',
    statusTag: 'generated',
  },
  {
    key: 'enableFemaleSilhouette',
    category: 'visuals',
    title: 'Distinct female silhouette tweaks',
    description: 'Subtler nose/brow/eyelash render config hook and Blockbench offset notes in VillagerRendererMixin.',
    outputHint: 'VillagerSilhouette.java',
    statusTag: 'generated',
  },
  {
    key: 'enableZombiePersistence',
    category: 'visuals',
    title: 'Zombie villager gender persistence',
    description: 'Preserves gender, name, surname, variant, and family UUIDs across zombification and curing.',
    outputHint: 'ZombieVillagerMixin.java',
    statusTag: 'generated',
  },
  {
    key: 'enableWanderingTraderGender',
    category: 'visuals',
    title: 'Wandering trader gender',
    description: 'Assigns persistent gender and optional female trader hook to WanderingTrader entities.',
    outputHint: 'WanderingTraderMixin.java',
    statusTag: 'generated',
  },
  {
    key: 'enableSleepingBlinking',
    category: 'visuals',
    title: 'Sleeping & blinking animations',
    description: 'Deterministic eye-blink cadence and bed-sleeping state helper wired into VillagerRenderState.',
    outputHint: 'VillagerAnimationHelper.java',
    statusTag: 'generated',
  },
  {
    key: 'enableCoupleParticles',
    category: 'visuals',
    title: 'Wedding ring / couple heart visuals',
    description: 'Spawns subtle heart particles when married villagers stand near each other or pair up.',
    outputHint: 'VillagerSocialTicker.java',
    statusTag: 'generated',
  },
  {
    key: 'enableColoredNametags',
    category: 'visuals',
    title: 'Gender-colored nametags',
    description: 'Tints male and female display names using customizable hex colors in VillagerMixin#getName.',
    outputHint: 'VillagerMixin.java',
    statusTag: 'generated',
  },

  // 2. Names, Lore & Social Identity (5)
  {
    key: 'enableSurnames',
    category: 'identity',
    title: 'Inherited family surnames',
    description: 'Assigns last names on spawn and passes parent surnames down to newborn children and twins.',
    outputHint: 'VillagerGenderNames.java',
    statusTag: 'generated',
  },
  {
    key: 'enableFamilyTree',
    category: 'identity',
    title: 'NBT family tree (spouse, parents, kids)',
    description: 'Stores SpouseUUID, ParentAUUID, ParentBUUID, and ChildUUIDs via ValueOutput/ValueInput.',
    outputHint: 'VillagerFamilyData.java',
    statusTag: 'generated',
  },
  {
    key: 'enableCustomNames',
    category: 'identity',
    title: 'Localized name pools (JSON)',
    description: 'Exports switchable English, Nordic, Japanese, Fantasy, or Mixed JSON pools under assets/<modid>/names/.',
    outputHint: 'assets/*/names/*.json',
    statusTag: 'generated',
  },
  {
    key: 'enableTradeGreetings',
    category: 'identity',
    title: 'Custom trade greetings & dialogue',
    description: 'Rare subtle action-bar/chat greetings when opening villager trades, editable inside en_us.json.',
    outputHint: 'VillagerGreetings.java',
    statusTag: 'generated',
  },

  // 3. Breeding, Family & Village Life (6)
  {
    key: 'enableGrowthStages',
    category: 'family',
    title: 'Growth stages (Newborn → Adult)',
    description: 'Tracks Newborn, Child, Teen, and Adult life stages with configurable age progression helpers.',
    outputHint: 'VillagerLifeStage.java',
    statusTag: 'generated',
  },
  {
    key: 'enableTwins',
    category: 'family',
    title: 'Twins & rare sibling spawns',
    description: 'Adds a configurable chance for opposite-gender parents to welcome twins sharing surname & parents.',
    outputHint: 'VillagerBreedingMixin.java',
    statusTag: 'generated',
  },
  {
    key: 'enableCourtshipAI',
    category: 'family',
    title: 'Courtship & pairing AI',
    description: 'Opposite-gender adults form permanent couple links and keep spouse references saved in NBT.',
    outputHint: 'VillagerSocialTicker.java',
    statusTag: 'generated',
  },
  {
    key: 'enableFamilyProtection',
    category: 'family',
    title: 'Family protection behavior',
    description: 'Alerts nearby spouse, parents, and Iron Golems when a family member is attacked.',
    outputHint: 'VillagerProtectionHelper.java',
    statusTag: 'generated',
  },
  {
    key: 'avoidInbreeding',
    category: 'family',
    title: 'Avoid close-relative breeding',
    description: 'Blocks siblings, parents, and children from breeding together when family tree data is active.',
    outputHint: 'VillagerGenderBreeding.java',
    statusTag: 'generated',
  },
  {
    key: 'enableGiftItems',
    category: 'family',
    title: 'Gift items to boost pairing',
    description: 'Gifting bread, poppies, or dandelions boosts courtship affinity and triggers heart feedback.',
    outputHint: 'VillagerGiftHandler.java',
    statusTag: 'generated',
  },

  // 4. Audio & Immersion (3)
  {
    key: 'enableCustomSoundPack',
    category: 'audio',
    title: 'Custom female sound pack hooks',
    description: 'Generates sounds.json mapping female ambient, trade, yes, no, and hurt events (bring your own .ogg files).',
    outputHint: 'sounds.json + README',
    statusTag: 'template',
  },
  {
    key: 'enableBabyVoice',
    category: 'audio',
    title: 'Baby & child soft voice variation',
    description: 'Adjusts voice pitch gently for newborn and child villagers inside getVoicePitch.',
    outputHint: 'VillagerMixin.java',
    statusTag: 'generated',
  },
  {
    key: 'enableVoicePitchJitter',
    category: 'audio',
    title: 'Per-villager pitch jitter',
    description: 'Adds deterministic UUID-hashed ±6% pitch offset so individual villagers sound distinct.',
    outputHint: 'VillagerMixin.java',
    statusTag: 'generated',
  },

  // 5. In-Game Tools, UI & Player Features (7)
  {
    key: 'enableModMenuConfig',
    category: 'tools',
    title: 'In-game config (Mod Menu & JSON)',
    description: 'JSON config loader/saver plus Mod Menu entrypoint bridge to tweak ratios and toggles without rebuilding.',
    outputHint: 'ModMenuIntegration.java',
    statusTag: 'generated',
  },
  {
    key: 'enableInspectorItem',
    category: 'tools',
    title: 'Villager Inspector item',
    description: 'Right-click any villager to inspect name, gender, biome, life stage, variant, spouse, and children.',
    outputHint: 'VillagerInspectorItem.java',
    statusTag: 'generated',
  },
  {
    key: 'enableRingAndScroll',
    category: 'tools',
    title: 'Wedding Ring & Name Scroll items',
    description: 'Survival-friendly items to pair couples, rename villagers, or swap gender in-game.',
    outputHint: 'VillagerSocialItems.java',
    statusTag: 'generated',
  },
  {
    key: 'expandCommands',
    category: 'tools',
    title: 'Expanded /villagergender commands',
    description: 'Adds list, biome, rename, family, rebalance, and reload alongside info, spawn, and set.',
    outputHint: 'VillagerGenderCommand.java',
    statusTag: 'generated',
  },
  {
    key: 'enableSpawnEggs',
    category: 'tools',
    title: 'Separate Male & Female spawn eggs',
    description: 'Registers dedicated male_villager_spawn_egg and female_villager_spawn_egg items & models.',
    outputHint: 'VillagerSpawnEggs.java',
    statusTag: 'generated',
  },
  {
    key: 'enableAdvancements',
    category: 'tools',
    title: 'Advancements / achievements',
    description: 'Bundles data pack JSON advancements for First Family, Wedding Bells, and Thriving Village.',
    outputHint: 'data/*/advancement/*.json',
    statusTag: 'generated',
  },
  {
    key: 'enableGamerules',
    category: 'tools',
    title: 'Server-friendly gamerules',
    description: 'Registers per-world gamerules for breeding checks, female spawn %, and custom names.',
    outputHint: 'VillagerGenderGameRules.java',
    statusTag: 'generated',
  },

  // 6. Compatibility & Technical Polish (5)
  {
    key: 'enableResourcePackFriendly',
    category: 'polish',
    title: 'Resource-pack friendly textures',
    description: 'Documents exact resource-pack override paths so players swap skins without touching the .jar.',
    outputHint: 'RESOURCE_PACK_GUIDE.md',
    statusTag: 'generated',
  },
  {
    key: 'enableCompatDocs',
    category: 'polish',
    title: 'Mod compatibility guide',
    description: 'Covers MCA Reborn, Villager Recruits, Guard Villagers, and Easy Villagers coexistence & mix notes.',
    outputHint: 'MOD_COMPATIBILITY.md',
    statusTag: 'generated',
  },
  {
    key: 'enableDeterministicBackfill',
    category: 'polish',
    title: 'Deterministic old-world UUID backfill',
    description: 'Hashes entity UUID instead of randomizing so legacy pre-mod villagers always keep consistent genders.',
    outputHint: 'VillagerMixin.java',
    statusTag: 'generated',
  },
  {
    key: 'includeGradleWrapperScripts',
    category: 'polish',
    title: 'Gradle wrapper scripts (gradlew / .bat)',
    description: 'Includes gradlew, gradlew.bat, and gradle-wrapper.properties (run `gradle wrapper` once for binary JAR).',
    outputHint: 'gradlew + gradlew.bat',
    statusTag: 'template',
  },
  {
    key: 'includePublishingAssets',
    category: 'polish',
    title: 'Mod icon, en_us.json & store metadata',
    description: 'Generates a real 128×128 icon.png, complete en_us.json translations, LICENSE, and Modrinth/CurseForge draft.',
    outputHint: 'icon.png + en_us.json',
    statusTag: 'generated',
  },
];

export const FEATURE_PRESETS: {
  id: 'starter' | 'balanced' | 'full';
  label: string;
  summary: string;
  apply: () => Partial<ModConfig>;
}[] = [
  {
    id: 'starter',
    label: 'Minimal Starter',
    summary: 'Core gender, biome robes, names, voice pitch, breeding check, and test command only.',
    apply: () => ({
      enableFemaleVariants: false,
      enableMaleVariants: false,
      enableFemaleProfessionOutfits: false,
      enableBabySkins: false,
      enableFemaleSilhouette: false,
      enableZombiePersistence: false,
      enableWanderingTraderGender: false,
      enableSleepingBlinking: false,
      enableCoupleParticles: false,
      enableColoredNametags: false,
      enableSurnames: false,
      enableFamilyTree: false,
      enableTradeGreetings: false,
      enableGrowthStages: false,
      enableTwins: false,
      enableCourtshipAI: false,
      enableFamilyProtection: false,
      avoidInbreeding: false,
      enableGiftItems: false,
      enableCustomSoundPack: false,
      enableBabyVoice: false,
      enableVoicePitchJitter: false,
      enableModMenuConfig: false,
      enableInspectorItem: false,
      enableRingAndScroll: false,
      expandCommands: false,
      enableSpawnEggs: false,
      enableAdvancements: false,
      enableGamerules: false,
      enableResourcePackFriendly: true,
      enableCompatDocs: false,
      enableDeterministicBackfill: true,
      includeGradleWrapperScripts: true,
      includePublishingAssets: true,
    }),
  },
  {
    id: 'balanced',
    label: 'Balanced Village',
    summary: 'Variants, baby skins, zombie persistence, surnames, family tree, inspector item, and gamerules.',
    apply: () => ({
      enableFemaleVariants: true,
      enableMaleVariants: true,
      enableFemaleProfessionOutfits: true,
      enableBabySkins: true,
      enableFemaleSilhouette: true,
      enableZombiePersistence: true,
      enableWanderingTraderGender: false,
      enableSleepingBlinking: true,
      enableCoupleParticles: true,
      enableColoredNametags: true,
      enableSurnames: true,
      enableFamilyTree: true,
      enableTradeGreetings: false,
      enableGrowthStages: false,
      enableTwins: true,
      enableCourtshipAI: true,
      enableFamilyProtection: false,
      avoidInbreeding: true,
      enableGiftItems: false,
      enableCustomSoundPack: false,
      enableBabyVoice: true,
      enableVoicePitchJitter: true,
      enableModMenuConfig: true,
      enableInspectorItem: true,
      enableRingAndScroll: false,
      expandCommands: true,
      enableSpawnEggs: true,
      enableAdvancements: true,
      enableGamerules: true,
      enableResourcePackFriendly: true,
      enableCompatDocs: true,
      enableDeterministicBackfill: true,
      includeGradleWrapperScripts: true,
      includePublishingAssets: true,
    }),
  },
  {
    id: 'full',
    label: 'Full Life Sim (All On)',
    summary: 'Enables every single visual, family, audio, tool, and compatibility feature in the studio.',
    apply: () => {
      const patch: Partial<ModConfig> = {};
      for (const item of FEATURE_CATALOG) {
        patch[item.key] = true;
      }
      return patch;
    },
  },
];

export function countEnabledFeatures(config: ModConfig): {
  enabled: number;
  total: number;
  byCategory: Record<FeatureCategoryId, { enabled: number; total: number }>;
} {
  const byCategory: Record<FeatureCategoryId, { enabled: number; total: number }> = {
    visuals: { enabled: 0, total: 0 },
    identity: { enabled: 0, total: 0 },
    family: { enabled: 0, total: 0 },
    audio: { enabled: 0, total: 0 },
    tools: { enabled: 0, total: 0 },
    polish: { enabled: 0, total: 0 },
  };

  let enabled = 0;
  for (const item of FEATURE_CATALOG) {
    byCategory[item.category].total += 1;
    if (config[item.key]) {
      enabled += 1;
      byCategory[item.category].enabled += 1;
    }
  }

  return { enabled, total: FEATURE_CATALOG.length, byCategory };
}
