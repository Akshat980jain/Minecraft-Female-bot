import type { JavaTarget, TargetMcVersion } from './mod';
import type { GolemOreId, GolemSizeId } from '../utils/golemVariants';

export type { GolemOreId, GolemSizeId };

export type GolemGender = 'MALE' | 'FEMALE' | 'BABY';

export type GolemLifeStage = 'BABY' | 'ADULT' | 'ELDER';

export type GolemFemaleResolution = 'original' | '512' | '256' | '128';

export type CardinalDirection = 'NORTH' | 'EAST' | 'SOUTH' | 'WEST';

export type BuildWorkerTier = 'small' | 'medium' | 'large';

export type BuilderState = 'IDLE' | 'BUILDING' | 'BLOCKED' | 'RETRY' | 'ABANDON';

export type GolemSubTab = 'overview' | 'features' | 'code' | 'simulator';

export type GolemFeatureCategoryId =
  | 'core'
  | 'extended'
  | 'village'
  | 'builder'
  | 'roadmap';

export interface GolemModConfig {
  modId: string;
  modName: string;
  packageName: string;
  modVersion: string;
  author: string;
  targetMcVersion: TargetMcVersion;
  minecraftVersion: string;
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  javaTarget: JavaTarget;

  // Numeric tuning
  femaleChance: number; // 0..100
  pregnancyDurationTicks: number;
  growthDurationTicks: number;
  ironCostPerBirth: number;
  maxBuildRange: number;
  blocksPerTick: number;
  golemVillageThreshold: number;
  femaleTextureExportSize: GolemFemaleResolution;

  // Core Golem Family & Breeding (4)
  enableGolemFamilyIdentity: boolean;
  enableFemaleGolemVariant: boolean;
  enablePoppyBreeding: boolean;
  enablePregnancyTimer: boolean;

  // Accepted Extended Feature Set (15)
  enableBabyVulnerability: boolean;
  enableIronGrowthBoost: boolean;
  enableBirthAnnouncements: boolean;
  enableParentalProtection: boolean;
  enableFamilyFollowing: boolean;
  enableMourningBehavior: boolean;
  enableRareMutations: boolean;
  enableInbreedingPrevention: boolean;
  enableFamilyJournalUi: boolean;
  enableVillageIronEconomy: boolean;
  enableElderLifeStage: boolean;
  enableNaturalLifespan: boolean;
  enableNameTagAdoption: boolean;
  enableGolemNurseryStructures: boolean;
  enableBreedingAdvancements: boolean;

  // Golem Village
  enableGolemVillage: boolean;

  // Builder Villager System
  enableBuilderProfession: boolean;
  enableBuilderDepositGui: boolean;
  enableUnifiedBuildOrderGui: boolean;
  enableCreativeModeBypass: boolean;
  enableTickBatchedBuildEngine: boolean;
  enableFarmPostProcessor: boolean;
  enableSharedResourceLedger: boolean;
  enableMultiplayerOwnershipLock: boolean;
  enableDeathAndCancelHandling: boolean;

  // Future v2 Roadmap docs
  includeBuilderLeaderV2Docs: boolean;
  includeGradleWrapperScripts: boolean;
}

export type GolemBooleanConfigKey = {
  [K in keyof GolemModConfig]: GolemModConfig[K] extends boolean ? K : never;
}[keyof GolemModConfig];

export interface GolemFeatureItem {
  key: GolemBooleanConfigKey;
  title: string;
  category: GolemFeatureCategoryId;
  description: string;
  outputHint: string;
  deferredV2?: boolean;
}

export interface GolemBlueprintMaterial {
  itemId: string;
  label: string;
  required: number;
}

export interface GolemBlueprint {
  id: string;
  name: string;
  category: 'house' | 'farm' | 'golem' | 'village';
  description: string;
  width: number; // X axis when facing NORTH
  length: number; // Z axis when facing NORTH
  height: number;
  workerTier: BuildWorkerTier;
  isFarm: boolean;
  materials: GolemBlueprintMaterial[];
}

export interface SimulatedGolem {
  id: string;
  name: string;
  gender: 'MALE' | 'FEMALE';
  stage: GolemLifeStage;
  familyId: string;
  familyTint: string;
  mutationTrait: string | null;
  parentAId: string | null;
  parentBId: string | null;
  hasPoppy: boolean;
  pregnantTicksRemaining: number;
  ageTicks: number;
  maxHealth: number;
}

export interface BuildReservation {
  id: string;
  blueprintId: string;
  blueprintName: string;
  owner: string;
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  direction: CardinalDirection;
}

export interface LocationCheckResult {
  valid: boolean;
  reason: string;
  distanceFromBuilder: number;
  rotatedWidth: number;
  rotatedLength: number;
  bounds: { minX: number; minZ: number; maxX: number; maxZ: number };
  overlapsWith: BuildReservation | null;
}

export interface FlawAndFix {
  number: number;
  flaw: string;
  fix: string;
}

export interface GolemGeneratedFile {
  path: string;
  name: string;
  language: 'java' | 'json' | 'groovy' | 'properties' | 'markdown' | 'text';
  category: 'build' | 'config' | 'common' | 'mixin' | 'client' | 'data' | 'docs';
  content: string;
  description: string;
}
