import type {
  BuildWorkerTier,
  FlawAndFix,
  GolemBlueprint,
  GolemFeatureCategoryId,
  GolemFeatureItem,
  GolemModConfig,
} from '../types/golemMod';

export const GOLEM_TEXTURE_URLS = {
  male: '/assets/aistudio/iron_golem_37b8337e.png',
  female: '/assets/aistudio/final_female_golem_1d01dd30.png',
  baby: '/assets/aistudio/Baby_iron_golem_9783a9c1.png',
} as const;

export const GOLEM_TEXTURE_META = {
  male: {
    label: 'Male Iron Golem',
    sourceFile: 'iron_golem_37b8337e.png',
    dimensions: '128×128 px',
    sizeLabel: '1.9 KB',
    targetPath: 'textures/entity/iron_golem/male.png',
    note: 'Vanilla Iron Golem UV layout with brown-red eyes and mossy vines.',
  },
  female: {
    label: 'Female Iron Golem',
    sourceFile: 'final_female_golem_1d01dd30.png',
    dimensions: '256×256 px (auto-converted)',
    sizeLabel: '2048×2048 src',
    targetPath: 'textures/entity/iron_golem/female.png',
    note: 'Converted to 100% opaque vanilla Iron Golem UV with prominent flower crown, ruby eyes, lashes, blush, and blossom vines.',
  },
  baby: {
    label: 'Baby Iron Golem',
    sourceFile: 'Baby_iron_golem_9783a9c1.png',
    dimensions: '128×128 px (auto-converted)',
    sizeLabel: '64×64 src',
    targetPath: 'textures/entity/iron_golem/baby.png',
    note: 'Converted from 64×64 player UV to 100% opaque vanilla Iron Golem UV with bright blue eyes.',
  },
} as const;

export const WORKER_TIER_COUNTS: Record<BuildWorkerTier, number> = {
  small: 1,
  medium: 3,
  large: 6,
};

export const DEFAULT_GOLEM_MOD_CONFIG: GolemModConfig = {
  modId: 'golemfamily',
  modName: 'Golem Family & Builders',
  packageName: 'com.example.golemfamily',
  modVersion: '1.0.0',
  author: 'ModAuthor',
  targetMcVersion: '26.2',
  minecraftVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',

  femaleChance: 50,
  pregnancyDurationTicks: 2400, // 2 minutes (120 seconds)
  growthDurationTicks: 24000, // 20 minutes
  ironCostPerBirth: 18,
  maxBuildRange: 32,
  blocksPerTick: 4,
  golemVillageThreshold: 8,
  femaleTextureExportSize: '256',

  // Core (4)
  enableGolemFamilyIdentity: true,
  enableFemaleGolemVariant: true,
  enablePoppyBreeding: true,
  enablePregnancyTimer: true,

  // Extended (15)
  enableBabyVulnerability: true,
  enableIronGrowthBoost: true,
  enableBirthAnnouncements: true,
  enableParentalProtection: true,
  enableFamilyFollowing: true,
  enableMourningBehavior: true,
  enableRareMutations: true,
  enableInbreedingPrevention: true,
  enableFamilyJournalUi: true,
  enableVillageIronEconomy: true,
  enableElderLifeStage: true,
  enableNaturalLifespan: true,
  enableNameTagAdoption: true,
  enableGolemNurseryStructures: true,
  enableBreedingAdvancements: true,

  // Golem Village
  enableGolemVillage: true,

  // Builder Villager
  enableBuilderProfession: true,
  enableBuilderDepositGui: true,
  enableUnifiedBuildOrderGui: true,
  enableCreativeModeBypass: true,
  enableTickBatchedBuildEngine: true,
  enableFarmPostProcessor: true,
  enableSharedResourceLedger: true,
  enableMultiplayerOwnershipLock: true,
  enableDeathAndCancelHandling: true,

  // v2 Roadmap & build helpers
  includeBuilderLeaderV2Docs: true,
  includeGradleWrapperScripts: true,
};

export const GOLEM_FEATURE_CATEGORIES: { id: GolemFeatureCategoryId; label: string }[] = [
  { id: 'core', label: 'Core Golem Family' },
  { id: 'extended', label: 'Extended Lifecycle (15)' },
  { id: 'village', label: 'Golem Village' },
  { id: 'builder', label: 'Builder Villager' },
  { id: 'roadmap', label: 'Roadmap & Packaging' },
];

export const GOLEM_FEATURE_CATALOG: GolemFeatureItem[] = [
  // Core (4)
  {
    key: 'enableGolemFamilyIdentity',
    title: 'Golem Family Identity',
    category: 'core',
    description: 'Golems from the same village share a persistent family ID, tint, and marking traits.',
    outputHint: 'GolemFamilyData.java',
  },
  {
    key: 'enableFemaleGolemVariant',
    title: 'Male / Female / Baby Variants',
    category: 'core',
    description: 'Uses your 3 uploaded textures (128×128 male, 2048×2048 female, 64×64 baby) via two-phase Fabric rendering.',
    outputHint: 'IronGolemRendererMixin.java',
  },
  {
    key: 'enablePoppyBreeding',
    title: 'Poppy-Based Breeding',
    category: 'core',
    description: 'Offer a poppy to one male and one female golem to pair them, building on vanilla poppy-holding.',
    outputHint: 'IronGolemMixin.java',
  },
  {
    key: 'enablePregnancyTimer',
    title: 'Pregnancy Timer & Countdown',
    category: 'core',
    description: 'Gestation countdown saved to entity NBT/ValueOutput with visible action-bar and inspector progress.',
    outputHint: 'pregnancyTicks field',
  },

  // Extended (15)
  {
    key: 'enableBabyVulnerability',
    title: 'Baby Golem Vulnerability',
    category: 'extended',
    description: 'Newborn golems spawn smaller with reduced HP and attack damage until reaching adulthood.',
    outputHint: 'Attributes scaling',
  },
  {
    key: 'enableIronGrowthBoost',
    title: 'Iron Ingot Growth Boost',
    category: 'extended',
    description: 'Feed iron ingots to baby golems to accelerate growth and repair minor cracks.',
    outputHint: 'mobInteract hook',
  },
  {
    key: 'enableBirthAnnouncements',
    title: 'Birth Announcement Effects',
    category: 'extended',
    description: 'Heart/blossom particles, anvil chime, and nearby player notification on baby birth.',
    outputHint: 'spawnBirthEffects()',
  },
  {
    key: 'enableParentalProtection',
    title: 'Parental Protection AI',
    category: 'extended',
    description: 'Parent golems prioritize attackers who threaten their baby offspring.',
    outputHint: 'IronGolemProtectionGoal.java',
  },
  {
    key: 'enableFamilyFollowing',
    title: 'Family Following Behavior',
    category: 'extended',
    description: 'Baby golems stay near their mother or father when not chasing hostiles.',
    outputHint: 'IronGolemFollowFamilyGoal.java',
  },
  {
    key: 'enableMourningBehavior',
    title: 'Mourning Behavior',
    category: 'extended',
    description: 'Family members pause and drop poppy tributes when a parent, mate, or child dies.',
    outputHint: 'IronGolemMourningGoal.java',
  },
  {
    key: 'enableRareMutations',
    title: 'Rare Trait Mutations',
    category: 'extended',
    description: 'Small chance for offspring to inherit rare floral, golden, or iron-plated traits.',
    outputHint: 'MutationTrait enum',
  },
  {
    key: 'enableInbreedingPrevention',
    title: 'Inbreeding Prevention',
    category: 'extended',
    description: 'Blocks parent-child and sibling pairs from breeding using saved lineage UUIDs.',
    outputHint: 'areCloseRelatives()',
  },
  {
    key: 'enableFamilyJournalUi',
    title: 'Lineage / Family Journal UI',
    category: 'extended',
    description: 'Inspect family ID, parents, mate, offspring, gestation, and mutations via command or journal.',
    outputHint: 'GolemJournalScreen.java',
  },
  {
    key: 'enableVillageIronEconomy',
    title: 'Village Iron Economy Cost',
    category: 'extended',
    description: 'Deducts configurable iron ingot cost per birth from the shared village resource ledger.',
    outputHint: 'VillageResourceLedger.java',
  },
  {
    key: 'enableElderLifeStage',
    title: 'Golem Elder Life Stage',
    category: 'extended',
    description: 'Senior golems enter Elder stage with weathered tint, slower stride, and calmer aggro.',
    outputHint: 'GolemLifeStage.ELDER',
  },
  {
    key: 'enableNaturalLifespan',
    title: 'Natural Lifespan & Retirement',
    category: 'extended',
    description: 'Elder golems gracefully retire after their lifespan, dropping mossy iron tributes.',
    outputHint: 'ageTicks check',
  },
  {
    key: 'enableNameTagAdoption',
    title: 'Adoption via Name Tag',
    category: 'extended',
    description: 'Name-tagging an orphan baby golem binds it to the nearest adult pair or village family.',
    outputHint: 'adoptBaby()',
  },
  {
    key: 'enableGolemNurseryStructures',
    title: 'Golem Pens / Nursery Blueprint',
    category: 'extended',
    description: 'Adds a sheltered Golem Nursery blueprint to BlueprintRegistry for Builder construction.',
    outputHint: 'BlueprintRegistry.java',
  },
  {
    key: 'enableBreedingAdvancements',
    title: 'Breeding Advancements',
    category: 'extended',
    description: 'Datapack JSON advancements for first baby golem, growing a family, and Golem Village.',
    outputHint: 'data/.../advancement/*.json',
  },

  // Golem Village
  {
    key: 'enableGolemVillage',
    title: 'On-Demand Golem Village',
    category: 'village',
    description: 'Triggers NBT structure placement when nearby golem population hits your threshold, reusing the Builder engine.',
    outputHint: 'GolemVillagePlacer.java',
  },

  // Builder Villager
  {
    key: 'enableBuilderProfession',
    title: 'Builder Profession & Job Site',
    category: 'builder',
    description: 'Registers the Builder profession and Builder Workbench POI block.',
    outputHint: 'BuilderWorkbenchBlock.java',
  },
  {
    key: 'enableBuilderDepositGui',
    title: 'Per-Builder Inventory & Deposit Slot',
    category: 'builder',
    description: 'Right-click always opens the GUI; materials enter only through the furnace-style deposit slot.',
    outputHint: 'BuilderOrderScreenHandler.java',
  },
  {
    key: 'enableUnifiedBuildOrderGui',
    title: 'Unified Build-Order GUI',
    category: 'builder',
    description: 'Blueprint → X/Z/auto-Y or Use My Position → N/E/S/W → Check Location → capped 100% checklist → Start/Cancel.',
    outputHint: 'BuilderOrderScreen.java',
  },
  {
    key: 'enableCreativeModeBypass',
    title: 'Server-Side Creative Bypass',
    category: 'builder',
    description: 'Skips material requirements in Creative mode based on server player ability check.',
    outputHint: 'player.getAbilities().instabuild',
  },
  {
    key: 'enableTickBatchedBuildEngine',
    title: 'Tick-Batched Build State Machine',
    category: 'builder',
    description: 'Places blocks across ticks with IDLE / BUILDING / BLOCKED / RETRY / ABANDON recovery.',
    outputHint: 'BuilderBuildEngine.java',
  },
  {
    key: 'enableFarmPostProcessor',
    title: 'Farm Post-Placement Validator',
    category: 'builder',
    description: 'Hydrates farmland next to water and plants crops at valid growth states after placement.',
    outputHint: 'FarmPostPlacementValidator.java',
  },
  {
    key: 'enableSharedResourceLedger',
    title: 'Shared Village Resource Ledger',
    category: 'builder',
    description: 'Single per-village storage pool shared by Golem breeding iron costs and Builder materials.',
    outputHint: 'VillageResourceLedger.java',
  },
  {
    key: 'enableMultiplayerOwnershipLock',
    title: 'Multiplayer Assigned-Player Lock',
    category: 'builder',
    description: 'Locks active orders to the assigned player while showing read-only status to others.',
    outputHint: 'assignedPlayerUuid',
  },
  {
    key: 'enableDeathAndCancelHandling',
    title: 'Death Drop & Cancel Refund Handling',
    category: 'builder',
    description: 'Mid-build death leaves partial blocks, drops reserved items, and frees the reservation immediately.',
    outputHint: 'BuildReservationTable.java',
  },

  // Roadmap & Packaging
  {
    key: 'includeBuilderLeaderV2Docs',
    title: 'Builder Leader v2 Design Spec',
    category: 'roadmap',
    description: 'Documents deferred foreman desk job site, fixed 1/3/6 worker tiers, and zone splitting.',
    outputHint: 'DESIGN_SPEC.md',
    deferredV2: true,
  },
  {
    key: 'includeGradleWrapperScripts',
    title: 'Gradle Wrapper & CI Workflow',
    category: 'roadmap',
    description: 'Bundles gradlew, gradlew.bat, gradle-wrapper.properties, and .github/workflows/build.yml.',
    outputHint: 'gradlew + build.yml',
  },
];

export const BUILDER_BLUEPRINTS: GolemBlueprint[] = [
  {
    id: 'small_house',
    name: 'Small Villager House',
    category: 'house',
    description: 'Starter timber cottage for end-to-end Builder testing.',
    width: 7,
    length: 5,
    height: 5,
    workerTier: 'small',
    isFarm: false,
    materials: [
      { itemId: 'minecraft:oak_planks', label: 'Oak Planks', required: 64 },
      { itemId: 'minecraft:cobblestone', label: 'Cobblestone', required: 48 },
      { itemId: 'minecraft:glass_pane', label: 'Glass Panes', required: 8 },
      { itemId: 'minecraft:oak_door', label: 'Oak Door', required: 1 },
    ],
  },
  {
    id: 'wheat_farm',
    name: 'Irrigated Wheat Farm',
    category: 'farm',
    description: 'Runs post-placement farmland hydration and crop planting.',
    width: 9,
    length: 7,
    height: 3,
    workerTier: 'medium',
    isFarm: true,
    materials: [
      { itemId: 'minecraft:oak_log', label: 'Oak Logs', required: 16 },
      { itemId: 'minecraft:dirt', label: 'Dirt', required: 40 },
      { itemId: 'minecraft:wheat_seeds', label: 'Wheat Seeds', required: 36 },
      { itemId: 'minecraft:water_bucket', label: 'Water Bucket', required: 2 },
    ],
  },
  {
    id: 'golem_nursery',
    name: 'Golem Nursery Pen',
    category: 'golem',
    description: 'Sheltered mossy stone enclosure for baby iron golems and poppy offerings.',
    width: 11,
    length: 7,
    height: 5,
    workerTier: 'medium',
    isFarm: false,
    materials: [
      { itemId: 'minecraft:mossy_cobblestone', label: 'Mossy Cobblestone', required: 72 },
      { itemId: 'minecraft:iron_bars', label: 'Iron Bars', required: 24 },
      { itemId: 'minecraft:poppy', label: 'Poppies', required: 8 },
      { itemId: 'minecraft:lantern', label: 'Lanterns', required: 4 },
    ],
  },
  {
    id: 'golem_village_hall',
    name: 'Golem Village Hall',
    category: 'village',
    description: 'On-demand Golem Village centerpiece placed at population threshold.',
    width: 15,
    length: 11,
    height: 9,
    workerTier: 'large',
    isFarm: false,
    materials: [
      { itemId: 'minecraft:stone_bricks', label: 'Stone Bricks', required: 160 },
      { itemId: 'minecraft:iron_block', label: 'Iron Blocks', required: 12 },
      { itemId: 'minecraft:moss_block', label: 'Moss Blocks', required: 40 },
      { itemId: 'minecraft:lantern', label: 'Lanterns', required: 12 },
    ],
  },
  {
    id: 'golem_statue_regular',
    name: 'Ore Golem Monument',
    category: 'golem',
    description: 'Permanent voxel Ore Golem statue on a 3×3 stone-brick pedestal with glowing eyes.',
    width: 5,
    length: 3,
    height: 7,
    workerTier: 'small',
    isFarm: false,
    materials: [
      { itemId: 'minecraft:stone_bricks', label: 'Stone Bricks', required: 12 },
      { itemId: 'minecraft:iron_block', label: 'Iron Blocks', required: 11 },
      { itemId: 'minecraft:redstone_lamp', label: 'Redstone Lamp', required: 1 },
    ],
  },
  {
    id: 'golem_statue_large',
    name: 'Colossal Ore Golem Build',
    category: 'golem',
    description: 'Monumental 5×5×10 Ore Golem statue with corner lanterns and sculpted arms.',
    width: 5,
    length: 5,
    height: 10,
    workerTier: 'large',
    isFarm: false,
    materials: [
      { itemId: 'minecraft:stone_bricks', label: 'Stone Bricks', required: 25 },
      { itemId: 'minecraft:iron_block', label: 'Iron Blocks', required: 38 },
      { itemId: 'minecraft:lantern', label: 'Lanterns', required: 4 },
    ],
  },
  {
    id: 'golem_foundry_pad',
    name: 'Ore Golem Foundry Pad',
    category: 'golem',
    description: '9×9 stone-brick summoning pad with ore inlay ring, corner lanterns, and an anvil.',
    width: 9,
    length: 9,
    height: 2,
    workerTier: 'medium',
    isFarm: false,
    materials: [
      { itemId: 'minecraft:stone_bricks', label: 'Stone Bricks', required: 32 },
      { itemId: 'minecraft:iron_block', label: 'Iron Blocks', required: 16 },
      { itemId: 'minecraft:lantern', label: 'Lanterns', required: 4 },
      { itemId: 'minecraft:anvil', label: 'Anvil', required: 1 },
    ],
  },
];

export const KNOWN_FLAWS_AND_FIXES: FlawAndFix[] = [
  {
    number: 1,
    flaw: '"Use My Position" could grab coordinates far beyond Builder reach.',
    fix: 'Server-side max distance cap enforced; GUI auto-closes if player walks out of range.',
  },
  {
    number: 2,
    flaw: 'Right-click conflicted between opening GUI and depositing materials.',
    fix: 'Right-click always opens the GUI; deposits happen only through the furnace-style GUI slot.',
  },
  {
    number: 3,
    flaw: 'Two Builders could be ordered to build on overlapping footprints.',
    fix: 'Location-indexed reservation table rejects overlapping orders at Check Location.',
  },
  {
    number: 4,
    flaw: 'Undefined state when a Builder dies mid-construction.',
    fix: 'Partial structure remains as-is, reserved materials drop at death, reservation frees immediately.',
  },
  {
    number: 5,
    flaw: 'No multiplayer ownership lock against hijacking active orders.',
    fix: 'Tracks assigned player UUID while active; other players see a read-only view.',
  },
  {
    number: 6,
    flaw: 'Material checklist could display over 100% when over-deposited.',
    fix: 'Checklist progress always clamps displayed counts to the required maximum (100% cap).',
  },
  {
    number: 7,
    flaw: 'Rotated N/E/S/W builds could validate against the wrong axis footprint.',
    fix: 'Rotation validator always uses axis-swapped bounding boxes for EAST and WEST.',
  },
  {
    number: 8,
    flaw: 'No way to back out of a queued order before starting construction.',
    fix: 'Cancel button available before Start; refunds deposited items and releases reservation.',
  },
];

export const RECOMMENDED_BUILD_ORDER = [
  'Shared village resource ledger (iron + builder materials)',
  'Blueprint / constructable registry with worker tiers (1 / 3 / 6)',
  'Builder villager inventory + furnace-style GUI deposit slot',
  'Location validation (rotation-aware footprint, range cap, overlap check)',
  'Unified build-order GUI (blueprint → coords → N/E/S/W → check → checklist)',
  'Tick-batched Build AI state machine (IDLE / BUILDING / BLOCKED / RETRY / ABANDON)',
  'Interruption edge cases (mid-build death, cancel refund, multiplayer lock)',
  'End-to-end test with Small Villager House blueprint',
  'Add Irrigated Wheat Farm + Golem Nursery Pen blueprints',
  'On-demand Golem Village reusing the exact same placement engine',
  'Builder Leader & Worker Groups (v2 future addition)',
];

export function countEnabledGolemFeatures(config: GolemModConfig): {
  enabled: number;
  total: number;
} {
  let enabled = 0;
  for (const item of GOLEM_FEATURE_CATALOG) {
    if (config[item.key]) enabled += 1;
  }
  return { enabled, total: GOLEM_FEATURE_CATALOG.length };
}
