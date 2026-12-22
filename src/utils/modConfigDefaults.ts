import type { ModConfig, TargetMcVersion } from '../types/mod';
import { DEFAULT_SKIN_PALETTE } from './skinRecolor';

export const MC_VERSION_PROFILES: Record<
  TargetMcVersion,
  {
    minecraftVersion: string;
    fabricLoaderVersion: string;
    fabricApiVersion: string;
    loomVersion: string;
    javaTarget: '25' | '21';
    label: string;
    note: string;
  }
> = {
  '26.2': {
    minecraftVersion: '26.2',
    fabricLoaderVersion: '0.19.5',
    fabricApiVersion: '0.161.2+26.2',
    loomVersion: '1.17.1',
    javaTarget: '25',
    label: 'MC 26.2 (Unobfuscated)',
    note: 'Official Mojang names, Java 25, no mappings line.',
  },
  '1.21.5': {
    minecraftVersion: '1.21.5',
    fabricLoaderVersion: '0.16.14',
    fabricApiVersion: '0.128.0+1.21.5',
    loomVersion: '1.10.5',
    javaTarget: '21',
    label: 'MC 1.21.5 (Legacy Loom)',
    note: 'Java 21 with officialMojangMappings() and modImplementation.',
  },
  '1.21.4': {
    minecraftVersion: '1.21.4',
    fabricLoaderVersion: '0.16.10',
    fabricApiVersion: '0.119.2+1.21.4',
    loomVersion: '1.9.2',
    javaTarget: '21',
    label: 'MC 1.21.4 (Legacy Loom)',
    note: 'Java 21 with officialMojangMappings() and modImplementation.',
  },
};

export const DEFAULT_MOD_CONFIG: ModConfig = {
  modId: 'villagergender',
  modName: 'Villager Gender',
  packageName: 'com.example.villagergender',
  modVersion: '1.0.0',
  author: 'ModAuthor',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',
  femaleChance: 50,
  nbtKey: 'Gender',
  maleSymbol: '♂',
  femaleSymbol: '♀',
  nametagMode: 'hover',
  renderStrategy: 'vanilla_converted',
  hideFemaleProfessionOverlays: true,
  includeProfessionsNote: true,
  includeTestCommand: true,
  includeBiomeVariants: true,
  enableBiomeTextureSwitching: true,
  enableCustomNames: true,
  enableFemaleVoicePitch: true,
  femaleVoicePitchScale: 1.18,
  enableGenderedBreeding: true,

  // 1. Visuals, Models & Skins
  enableFemaleVariants: true,
  enableMaleVariants: true,
  enableFemaleProfessionOutfits: true,
  enableBabySkins: true,
  enableFemaleSilhouette: true,
  enableZombiePersistence: true,
  enableWanderingTraderGender: true,
  enableSleepingBlinking: true,
  enableCoupleParticles: true,
  enableColoredNametags: true,
  maleNametagColor: '#7cb5ec',
  femaleNametagColor: '#f4a4c0',

  // 2. Names, Lore & Social Identity
  enableSurnames: true,
  enableFamilyTree: true,
  nameCulture: 'english',
  nameDisplayFormat: 'first_last_symbol',
  enableTradeGreetings: true,

  // 3. Breeding, Family & Village Life
  enableGrowthStages: true,
  enableTwins: true,
  twinChancePct: 8,
  enableCourtshipAI: true,
  enableFamilyProtection: true,
  avoidInbreeding: true,
  enableGiftItems: true,

  // 4. Audio & Immersion
  enableCustomSoundPack: true,
  enableBabyVoice: true,
  enableVoicePitchJitter: true,

  // 5. In-Game Tools, UI & Player Features
  enableModMenuConfig: true,
  enableInspectorItem: true,
  enableRingAndScroll: true,
  expandCommands: true,
  enableSpawnEggs: true,
  enableAdvancements: true,
  enableGamerules: true,

  // 6. Compatibility & Technical Polish
  enableResourcePackFriendly: true,
  enableCompatDocs: true,
  enableDeterministicBackfill: true,
  includeGradleWrapperScripts: true,
  includePublishingAssets: true,

  skinPalette: DEFAULT_SKIN_PALETTE,
};
