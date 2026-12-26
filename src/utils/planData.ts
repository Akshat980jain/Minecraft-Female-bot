import type { AuditFinding, ModConfig, PlanStep } from '../types/mod';
import { DEFAULT_MOD_CONFIG } from './modConfigDefaults';

export const FEMALE_BASE_TEXTURE_URL = '/assets/aistudio/Female-Base-img_7d7eb709.png';
export const BABY_MALE_TEXTURE_URL = '/assets/aistudio/villager_baby_29cd846e.png';
export const BABY_FEMALE_TEXTURE_URL = '/assets/aistudio/Girl_Baby_villager_83def20a.png';

export function getAuditFindings(config: ModConfig): AuditFinding[] {
  const uvFixed =
    config.renderStrategy === 'vanilla_converted' || config.renderStrategy === 'humanoid';
  const paletteMatched = Boolean(config.skinPalette?.enabled);

  return [
    {
      id: 'uv-mismatch',
      severity: uvFixed ? 'resolved' : 'critical',
      title: uvFixed
        ? config.renderStrategy === 'vanilla_converted'
          ? 'UV mapped to Classic Villager layout'
          : 'Using Humanoid Rig for Player Skin UVs'
        : 'Uploaded PNG uses Player Skin UVs, not Villager UVs',
      detail:
        config.renderStrategy === 'vanilla_converted'
          ? 'Female-Base-img_7d7eb709.png is originally Player Skin UV, so the studio auto-remaps head, nose, robe, legs, and folded arms onto vanilla VillagerModel coordinates.'
          : config.renderStrategy === 'humanoid'
            ? 'FemaleVillagerModel.java renders your uploaded 64×64 player-skin PNG cleanly without stretching or scrambling UVs.'
            : 'Pixel inspection shows populated left leg (16,48) and left arm (32,48) with empty villager robe rows (32–47) and nose region (24,0). Dropping it raw scrambles the model.',
      resolution:
        'A Blockbench-ready 64×64 guide PNG (docs/villager-uv-guide-64x64.png) is bundled in the ZIP if you want to hand-paint further.',
      actionLabel: 'Open UV & Color Converter',
      targetTab: 'uv',
    },
    {
      id: 'baked-clothing',
      severity: paletteMatched ? 'resolved' : 'warning',
      title: paletteMatched
        ? 'Clothes & skin matched to Vanilla Villager palette'
        : 'Texture includes baked-in green dress, hair & boots',
      detail: paletteMatched
        ? `Recoloring is active: skin ${config.skinPalette.skinColor.toUpperCase()}, clothes/robe ${config.skinPalette.clothColor.toUpperCase()}, and belt/boots ${config.skinPalette.bootColor.toUpperCase()}${config.skinPalette.recolorHair ? `, hair ${config.skinPalette.hairColor.toUpperCase()}` : ' (original blonde hair kept)'}. Shading highlights and eyes are preserved.`
        : 'The original PNG contains a bright green dress, pale peach skin, and black boots. Vanilla profession overlays may clash visually against the green dress.',
      resolution: config.hideFemaleProfessionOverlays
        ? 'Female profession overlays are suppressed via VillagerProfessionLayerMixin.java (toggleable in 3D Inspector or Code & Mixins).'
        : 'Vanilla profession overlays are currently enabled on female villagers to layer over the matching base robe.',
      actionLabel: 'Customize Skin & Clothes',
      targetTab: 'inspector',
    },
    {
      id: 'java-25',
      severity: 'resolved',
      title: 'Fabric Maven added & unobfuscated MC 26.2 configured',
      detail:
        'Minecraft 26.2 ships official Mojang names on Java 25 under Fabric Loom 1.17+. Adding a legacy mappings line breaks Gradle sync, and missing Fabric Maven blocks downloads.',
      resolution:
        'Generated build.gradle declares https://maven.fabricmc.net/ inside repositories {} and omits mappings as required for MC 26.2.',
      actionLabel: 'Review Gradle Config',
      targetTab: 'code',
      targetFile: 'build.gradle',
    },
    {
      id: 'mc26-apis',
      severity: 'info',
      title: 'MC 26.2 API shifts & IDE verification checklist included',
      detail:
        'Uses ValueOutput/ValueInput instead of NbtCompound, unified Identifier, two-phase VillagerRenderState extraction, and SubmitNodeCollector for VillagerProfessionLayer#submit (Blaze3D OpenGL & Vulkan safe).',
      resolution:
        'Verify exact descriptors against your decompiled 26.2 jar on first Gradle compile using MC26_VERIFICATION.md.',
      actionLabel: 'View Verification Checklist',
      targetTab: 'code',
      targetFile: 'MC26_VERIFICATION.md',
    },
  ];
}

export const AUDIT_FINDINGS: AuditFinding[] = getAuditFindings(DEFAULT_MOD_CONFIG);

export const PLAN_STEPS: PlanStep[] = [
  {
    id: 1,
    title: 'Project Setup Check',
    summary: 'Confirm Gradle, Fabric Loader 0.19.5+, Fabric API, and Loom for Minecraft 26.2.',
    whyItMatters:
      'Mismatched versions or legacy remapping Loom plugins are the #1 cause of mods failing to load.',
    tasks: [
      'Initialize Fabric mod structure (main + client split source sets, fabric.mod.json, mod ID chosen)',
      'Pin Minecraft 26.2, Fabric Loader 0.19.5+, and matching Fabric API in gradle.properties',
      'Use net.fabricmc.fabric-loom (unobfuscated) with Java 25 compatibility',
    ],
    targetTab: 'code',
    targetFile: 'build.gradle',
    mc26Note: 'MC 26.2 uses official unobfuscated names and requires Java 25.',
  },
  {
    id: 2,
    title: 'Add the Gender Data Tracker (Mixin)',
    summary: 'Register synchronized integer gender data (0 = MALE, 1 = FEMALE) on Villager.',
    whyItMatters:
      'Syncs each villager’s gender from server to client automatically so both texture rendering and nametags share one source of truth.',
    tasks: [
      'Create VillagerMixin targeting Villager',
      'Register EntityDataAccessor<Integer> via SynchedEntityData.defineId(...)',
      'Expose getter/setter methods via VillagerGenderAccess duck interface',
    ],
    targetTab: 'code',
    targetFile: 'VillagerMixin.java',
    mc26Note: 'Yarn TrackedData maps to EntityDataAccessor inside defineSynchedData(Builder).',
  },
  {
    id: 3,
    title: 'Assign Gender on Spawn',
    summary: 'Randomize MALE / FEMALE once when a villager first spawns.',
    whyItMatters:
      'Randomizing inside finalizeSpawn (not on load/tick) guarantees a ~50/50 split without flipping genders later.',
    tasks: [
      'Inject into finalizeSpawn at TAIL',
      'Guard assignment behind an initialized flag',
      'Use entity random with configurable female probability (default 50%)',
    ],
    targetTab: 'simulator',
  },
  {
    id: 4,
    title: 'Persist Gender Across Save/Load',
    summary: 'Save and restore the gender integer through world save serialization.',
    whyItMatters:
      'Without persistence, every villager reverts to MALE (default 0) on chunk unload or world restart.',
    tasks: [
      'Inject into addAdditionalSaveData(ValueOutput) to call output.putInt("Gender", id)',
      'Inject into readAdditionalSaveData(ValueInput) to call input.getIntOr("Gender", -1)',
      'Verify 0 gender mismatches across simulated save & reload',
    ],
    targetTab: 'simulator',
  },
  {
    id: 5,
    title: 'Configure the Female Texture',
    summary: 'Verify 64×64 dimensions, UV layout, and baked clothing layers.',
    whyItMatters:
      'Your uploaded Female-Base-img_7d7eb709.png uses Player Skin UVs rather than Villager UVs — resolve this before rendering.',
    tasks: [
      'Confirm dimensions are exactly 64×64 px',
      'Resolve UV layout (use FemaleVillagerModel or convert to Villager UVs)',
      'Place final texture at assets/<modid>/textures/entity/villager/female/base.png',
    ],
    targetTab: 'uv',
  },
  {
    id: 6,
    title: 'Texture-Swapping Renderer Mixin',
    summary: 'Swap texture (and optional humanoid model) safely inside VillagerRenderer.',
    whyItMatters:
      'Connects the synced data tracker to the visual output while staying Blaze3D-safe for both OpenGL and Vulkan backends.',
    tasks: [
      'Add boolean female field to VillagerRenderState via VillagerRenderStateMixin',
      'Extract gender inside extractRenderState (never read live entity during draw)',
      'Return female Identifier inside getTextureLocation(VillagerRenderState)',
    ],
    targetTab: 'inspector',
  },
  {
    id: 7,
    title: 'Name Tag / Visual Indicator',
    summary: 'Append a gender symbol (♂ / ♀) to villager display names.',
    whyItMatters:
      'Makes gender immediately readable from a distance and simplifies in-game testing.',
    tasks: [
      'Inject into getName() at RETURN and append configured symbol',
      'Choose hover-only (cleaner) vs always-visible (setCustomNameVisible(true))',
      'Guard against double-appending symbols on repeated calls',
    ],
    targetTab: 'inspector',
  },
  {
    id: 8,
    title: 'Build & Test via runClient',
    summary: 'Run the generated Gradle project and verify spawn split, visuals, and persistence.',
    whyItMatters:
      'Only an end-to-end spawn → save → quit → reload test proves all mixins work together cleanly.',
    tasks: [
      'Download & extract the mod ZIP from the top bar',
      'Run ./gradlew build and ./gradlew runClient',
      'Spawn 20+ villagers, inspect textures & nametags, reload world to confirm persistence',
    ],
    targetTab: 'code',
    targetFile: 'README.md',
  },
];
