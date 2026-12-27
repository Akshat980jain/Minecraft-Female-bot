export type TopLevelTab = 'overview' | 'studio' | 'golem' | 'builder' | 'architect' | 'workforce' | 'relations' | 'charter' | 'world' | 'watch' | 'builderkit' | 'trailkit';

export type StudioSubTab =
  | 'overview'
  | 'inspector'
  | 'uv'
  | 'features'
  | 'code'
  | 'simulator';

export type BuildSubTab = 'features' | 'code' | 'simulator';

export type BuilderSubTab =
  | 'overview'
  | 'preview'
  | 'simulator'
  | 'roster'
  | 'guide'
  | 'skins'
  | 'code';

export type StudioTab =
  | 'overview'
  | 'inspector'
  | 'uv'
  | 'features'
  | 'code'
  | 'simulator'
  | 'golem'
  | 'builder'
  | 'architect'
  | 'workforce'
  | 'relations'
  | 'charter'
  | 'world'
  | 'watch'
  | 'builderkit'
  | 'trailkit';

export type NametagMode = 'hover' | 'always' | 'hidden';

export type RenderStrategy = 'humanoid' | 'vanilla_converted' | 'vanilla_asis';

export type JavaTarget = '25' | '21';

export type TargetMcVersion = '26.2' | '1.21.5' | '1.21.4';

export type NameCulture = 'english' | 'nordic' | 'japanese' | 'fantasy' | 'mixed';

export type NameDisplayFormat =
  | 'first_symbol'
  | 'first_last_symbol'
  | 'first_profession_symbol'
  | 'profession_only';

export type ProfessionOverlay =
  | 'none'
  | 'farmer'
  | 'librarian'
  | 'blacksmith'
  | 'cleric';

export type SkinPalettePresetId =
  | 'vanilla-villager'
  | 'plains-robe'
  | 'savanna-terracotta'
  | 'taiga-pine'
  | 'original'
  | 'custom';

export interface FemaleSkinPalette {
  enabled: boolean;
  presetId: SkinPalettePresetId;
  skinColor: string;
  clothColor: string;
  bootColor: string;
  hairColor: string;
  recolorHair: boolean;
}

export interface ModConfig {
  modId: string;
  modName: string;
  packageName: string;
  modVersion: string;
  author: string;
  minecraftVersion: string;
  targetMcVersion: TargetMcVersion;
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  javaTarget: JavaTarget;
  femaleChance: number; // 0..100
  nbtKey: string;
  maleSymbol: string;
  femaleSymbol: string;
  nametagMode: NametagMode;
  renderStrategy: RenderStrategy;
  hideFemaleProfessionOverlays: boolean;
  includeProfessionsNote: boolean;
  includeTestCommand: boolean;
  includeBiomeVariants: boolean;
  enableBiomeTextureSwitching: boolean;
  enableCustomNames: boolean;
  enableFemaleVoicePitch: boolean;
  femaleVoicePitchScale: number;
  enableGenderedBreeding: boolean;

  // 1. Visuals, Models & Skins
  enableFemaleVariants: boolean;
  enableMaleVariants: boolean;
  enableFemaleProfessionOutfits: boolean;
  enableBabySkins: boolean;
  enableFemaleSilhouette: boolean;
  enableZombiePersistence: boolean;
  enableWanderingTraderGender: boolean;
  enableSleepingBlinking: boolean;
  enableCoupleParticles: boolean;
  enableColoredNametags: boolean;
  maleNametagColor: string;
  femaleNametagColor: string;

  // 2. Names, Lore & Social Identity
  enableSurnames: boolean;
  enableFamilyTree: boolean;
  nameCulture: NameCulture;
  nameDisplayFormat: NameDisplayFormat;
  enableTradeGreetings: boolean;

  // 3. Breeding, Family & Village Life
  enableGrowthStages: boolean;
  enableTwins: boolean;
  twinChancePct: number;
  enableCourtshipAI: boolean;
  enableFamilyProtection: boolean;
  avoidInbreeding: boolean;
  enableGiftItems: boolean;

  // 4. Audio & Immersion
  enableCustomSoundPack: boolean;
  enableBabyVoice: boolean;
  enableVoicePitchJitter: boolean;

  // 5. In-Game Tools, UI & Player Features
  enableModMenuConfig: boolean;
  enableInspectorItem: boolean;
  enableRingAndScroll: boolean;
  expandCommands: boolean;
  enableSpawnEggs: boolean;
  enableAdvancements: boolean;
  enableGamerules: boolean;

  // 6. Compatibility & Technical Polish
  enableResourcePackFriendly: boolean;
  enableCompatDocs: boolean;
  enableDeterministicBackfill: boolean;
  includeGradleWrapperScripts: boolean;
  includePublishingAssets: boolean;

  skinPalette: FemaleSkinPalette;
}

export interface GeneratedFile {
  path: string;
  name: string;
  language: 'java' | 'json' | 'groovy' | 'properties' | 'markdown' | 'text';
  category: 'build' | 'config' | 'common' | 'mixin' | 'client' | 'data' | 'docs';
  content: string;
  description: string;
}

export interface PlanStep {
  id: number;
  title: string;
  summary: string;
  whyItMatters: string;
  tasks: string[];
  targetTab: StudioTab;
  targetFile?: string;
  mc26Note?: string;
}

export interface AuditFinding {
  id: string;
  severity: 'resolved' | 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  resolution: string;
  actionLabel: string;
  targetTab: StudioTab;
  targetFile?: string;
}

export type VillagerGender = 'MALE' | 'FEMALE';

export interface SimulatedVillager {
  id: string;
  uuid: string;
  firstName: string;
  lastName?: string;
  spouseId?: string | null;
  parentAId?: string | null;
  parentBId?: string | null;
  lifeStage?: 'Newborn' | 'Child' | 'Teen' | 'Adult';
  isBaby?: boolean;
  isTwin?: boolean;
  variantIndex?: number;
  profession: string;
  biome: string;
  gender: VillagerGender;
  genderCode: 0 | 1;
  savedGenderCode: 0 | 1;
  loadedGenderCode: 0 | 1;
  persistedOk: boolean;
  displayName: string;
  spawnTick: number;
}

export interface RegionCoverage {
  key: string;
  label: string;
  layout: 'player' | 'villager';
  x: number;
  y: number;
  w: number;
  h: number;
  opaquePixels: number;
  totalPixels: number;
  coveragePct: number;
  status: 'populated' | 'empty' | 'partial';
}

export interface UvAnalysisResult {
  width: number;
  height: number;
  detectedLayout: 'player-skin-64x64' | 'villager-64x64' | 'ambiguous' | 'invalid-size';
  confidenceLabel: string;
  totalOpaquePixels: number;
  hasBakedClothing: boolean;
  regions: RegionCoverage[];
  summary: string;
}
