import type { GuideChapter } from '../types/modGuide';
import { MOD_GUIDE_RECIPES, type RawGuideRecipe } from './modGuideRecipes';

export function formatMinecraftIdLabel(rawId: string): string {
  const isTag = rawId.startsWith('#');
  const clean = rawId.replace(/^#/, '');
  const parts = clean.split(':');
  const path = parts.length > 1 ? parts[1] : parts[0];
  const words = path
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return isTag ? `Any ${words}` : words;
}

export function getRecipesForMod(modId: string): readonly RawGuideRecipe[] {
  return MOD_GUIDE_RECIPES[modId] ?? [];
}

export const MOD_GUIDE_CHAPTERS: readonly GuideChapter[] = [
  {
    id: 'intro',
    chapterNumber: '00',
    modId: 'suite',
    title: 'How Villager Jobs & Workstations Work',
    shortTitle: 'How Jobs Work',
    tagline: 'Master POI claiming, crafting grids, and how all 11 standalone Fabric mods fit together.',
    overview:
      'Every mod in this Minecraft 26.2 Fabric suite is 100% standalone—install just one or all eleven together with zero hard cross-mod dependencies. Mods that introduce custom villager professions use Minecraft’s real Point of Interest (POI) registry so villagers walk to crafted workstations, transform automatically, and unlock custom GUIs and work schedules.',
    category: 'overview',
    hasCustomProfessions: true,
    jobClaimHeading: 'Universal 6-Step Job Claiming Flow',
    jobClaimIntro:
      'Almost every custom job in this suite follows the exact vanilla workstation claiming pipeline (the sole exception is Grand Architect’s Architect Mason crew, which is drafted automatically from unemployed villagers by an active project).',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft the Job Block (Workstation)',
        detail:
          'Use the exact 3×3 crafting recipe in each mod’s chapter below. Every recipe is verified directly against the mod’s MC 26.2 JSON recipe files.',
      },
      {
        step: 2,
        title: 'Place It in a Loaded Village Area',
        detail:
          'Set the workstation down in an open, walkable spot with at least 1–2 clear blocks beside it so a villager can path directly to it (default POI scan range is 48 blocks).',
      },
      {
        step: 3,
        title: 'Provide an Unemployed Adult Villager',
        detail:
          'The villager must be an adult (not a baby), must not be a green-robed Nitwit, and must have no locked profession or prior trades (VillagerProfession.NONE).',
      },
      {
        step: 4,
        title: 'Wait for Daytime Work Schedule',
        detail:
          'During daytime hours (roughly 2000–9000 ticks), the nearest unemployed villager scans for an unclaimed POI ticket (max 1 villager per workstation). Green sparkles confirm the claim.',
      },
      {
        step: 5,
        title: 'Transform & Equip Custom Outfit',
        detail:
          'The villager switches profession immediately and puts on the mod’s custom robe overlay—for example Foreman, Builder, Officiant, Barnkeeper, Watch Captain, Innkeeper, or one of the 18 Workforce Guild skins.',
      },
      {
        step: 6,
        title: 'Right-Click to Manage or Give Orders',
        detail:
          'Right-click either the transformed villager or their workstation block to open the dedicated GUI (blueprints, settings, rosters, ceremonies, or pause/return controls).',
      },
    ],
    professions: [],
    features: [
      {
        title: 'Suite Totals (Verified Against Real Mod Source)',
        points: [
          '11 standalone Minecraft 26.2 Fabric mods (Java 25, Fabric Loader ≥0.18.4, Fabric API 0.161.2+26.2).',
          '25 custom villager professions across 6 job-adding mods (18 in Village Workforce, 2 in Builder Villager, 2 in Grand Architect, 1 in Villager Relations, 1 in Village World, 2 in Village Watch — Architect Mason is project-assigned).',
          '302 verified crafting recipes across 210 Golem Spawn Eggs, 3 mixed alloys, the Command Baton, workstations, double beds, rings, cradles, tools, and guide books.',
          'Every single mod ships its own readable in-game guide book (6 delivered as written books on join and via command; 5 with custom illustrated book screens or written books).',
        ],
      },
      {
        title: 'Which Mods Add Custom Workstations?',
        points: [
          'Builder Villager → Builder’s Workbench (Builder) & Foreman’s Desk (Foreman Leader).',
          'Grand Architect → Drafting Table (Grand Architect) plus Supply Depot chests; Architect Masons are drafted from unemployed villagers automatically.',
          'Village Workforce → 18 distinct guild workstations (one per specialist job).',
          'Villager Relations → Altar Stand (Officiant), plus non-POI Registry Board, Nursery Cradle, and 16 couple-only Double Beds.',
          'Village World & Weather → Feed Trough (Barnkeeper), plus Surveyor’s Post for road upgrades.',
          'Village Watch & Hearth → Guard Post (Watch Captain) & Hearth Kettle (Innkeeper).',
        ],
      },
    ],
    commands: [],
    troubleshooting: [
      {
        problem: 'Villager stares at the block and never changes job',
        fix: 'Verify they are not a Nitwit, have zero completed trades, and it is daytime (2000–9000 ticks). Also ensure no other villager already claimed the block’s single POI ticket.',
      },
      {
        problem: 'Only one villager takes the job when I want two',
        fix: 'Each workstation registers maxTickets = 1. Craft and place one workstation block per worker you want.',
      },
      {
        problem: 'Can’t find a mod’s items in Creative mode',
        fix: 'Every mod registers its own dedicated Creative tab plus vanilla Functional Blocks / Tools tabs—or open the mod’s in-game guide book.',
      },
      {
        problem: 'Lost my in-game Guide Book',
        fix: 'Use the mod’s /<modid> guide command (for written-book mods) or craft a replacement copy using the exact 3×3 recipe shown in each chapter.',
      },
    ],
    inGameBook: {
      title: 'Per-Mod In-Game Guide Books',
      howToGet: 'Every mod includes its own standalone in-game book—given on first join, via /<modid> guide, or crafted.',
      itemOrCommand: 'See each mod chapter below',
      pageCount: 11,
      status: 'written_book',
    },
  },
  {
    id: 'villagergender',
    chapterNumber: '01',
    modId: 'villagergender',
    title: 'Villager Gender',
    shortTitle: 'Villager Gender',
    tagline: 'Male, female, boy baby, and girl baby villagers with persistent NBT, biome robes, names, and family-aware breeding.',
    overview:
      'Villager Gender assigns every villager a persistent biological gender (50/50 split saved to world NBT via MC 26.2 ValueInput/ValueOutput), custom biome-aware textures for adult women and boy/girl babies, gendered first names & inherited surnames, higher female voice pitch, and opposite-gender family-aware breeding (including an 8% twin chance).',
    workspaceTab: 'studio',
    category: 'villagers',
    hasCustomProfessions: false,
    jobClaimHeading: 'How Professions Work With Villager Gender',
    jobClaimIntro:
      'Villager Gender does not add custom workstations or replace vanilla professions—both male and female villagers claim every vanilla and modded job block normally.',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Place Any Vanilla or Modded Job Block',
        detail: 'Male and female unemployed adults claim Lecterns, Composter, Builder’s Workbenches, or any other POI identically.',
      },
      {
        step: 2,
        title: 'Custom Female Profession Overlays',
        detail: 'Female villagers render cleanly using converted 64×64 villager UV textures with optional hidden vanilla robe clashes.',
      },
      {
        step: 3,
        title: 'Inspect Gender, Name & Family Tree',
        detail: 'Use the Villager Inspector or /villagergender info while standing within 8 blocks of any villager to see gender, full name, and family status.',
      },
      {
        step: 4,
        title: 'Pair Opposite-Gender Adults to Breed',
        detail: 'When two unrelated opposite-gender adult villagers have beds and food (or via /villagergender breed), a baby boy or girl is born with inherited surname and an 8% twin roll.',
      },
    ],
    professions: [],
    features: [
      {
        title: 'Core Gameplay Features',
        points: [
          'Persistent 50/50 gender split saved safely across world reloads and server restarts.',
          'Biome-aware textures for female adults plus distinct boy and girl baby villager textures.',
          'Colored nametags (male blue #7CB5EC, female pink #F4A4C0) with first names and inherited surnames.',
          'Safe clamped female voice pitch scaling (1.18×) and 8% twin birth probability.',
        ],
      },
    ],
    commands: [
      { syntax: '/villagergender info', description: 'Show gender, name, surname, and family info for the nearest villager (within 8 blocks).' },
      { syntax: '/villagergender spawn', description: 'Spawn a villager with controlled gender assignment.' },
      { syntax: '/villagergender set <male|female>', description: 'Set the nearest villager’s gender explicitly.' },
      { syntax: '/villagergender breedstatus', description: 'Check why two nearby villagers can or cannot breed.' },
      { syntax: '/villagergender breed', description: 'Trigger an opposite-gender breeding check between nearby adults.' },
      { syntax: '/villagergender list', description: 'Report male, female, and baby counts nearby.' },
      { syntax: '/villagergender rename', description: 'Assign a fresh gendered name to the nearest villager.' },
      { syntax: '/villagergender family', description: 'Report family tree tracking status.' },
      { syntax: '/villagergender rebalance', description: 'Rebalance unloaded villager gender ratios toward 50% female.' },
      { syntax: '/villagergender reload', description: 'Reload villagergender config from disk.' },
      { syntax: '/villagergender guide', description: 'Receive the Villager Gender Field Guide book.' },
    ],
    troubleshooting: [
      {
        problem: 'Two villagers won’t breed',
        fix: 'Run /villagergender breedstatus to check if both are the same gender, too closely related, or missing beds/food.',
      },
      {
        problem: 'No crafting recipes appear for this mod',
        fix: 'Villager Gender is purely behavior, model, and command driven—it adds 0 crafting recipes.',
      },
    ],
    inGameBook: {
      title: 'Villager Gender Field Guide',
      howToGet: 'Given once on first world join, or anytime with /villagergender guide.',
      itemOrCommand: '/villagergender guide',
      pageCount: 6,
      status: 'written_book',
    },
  },
  {
    id: 'golemfamily',
    chapterNumber: '02',
    modId: 'golemfamily',
    title: 'Golem Family',
    shortTitle: 'Golem Family',
    tagline: '210 Spawn Eggs (70 Core + 70 Male + 70 Female), 3 Mixed Alloys, Command Baton, and Hauler/Mason/Leveler worker golems.',
    overview:
      'Golem Family turns village iron golems into living families and skilled workers across Baby (0.55×) plus 4 adult sizes (Small 0.70×, Regular 1.00×, Big 1.25×, Large 1.55×), 11 vanilla ores, and 3 balanced mixed alloys (Bronze, Rose Gold, Starforge). Every variant has distinct in-game powers & particle auras, dedicated Male & Female MC 26.2 spawn eggs (210 total), Survival crafting recipes, and assignable jobs via the Golem Command Baton.',
    workspaceTab: 'golem',
    category: 'villagers',
    hasCustomProfessions: false,
    jobClaimHeading: 'How to Summon, Craft Eggs & Assign Golem Jobs',
    jobClaimIntro:
      'Summon any ore or alloy variant by stacking matching blocks + Carved Pumpkin last, craft any of the 210 Spawn Eggs in Survival, and use the Golem Command Baton (Gold Nugget + Copper Ingot + Stick) to command Hauler, Mason, and Leveler golems.',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Baby (0.55×) — 1 Block OR Shaped Egg Recipe',
        detail: 'Stack 1 Carved Pumpkin on 1 ore/alloy block, or craft Baby egg from Carved Pumpkin + 1 ore/alloy item + Egg.',
      },
      {
        step: 2,
        title: 'Small (0.70×) — 2 Blocks OR Shaped Egg Recipe',
        detail: 'Stack 2 matching ore/alloy blocks vertically + Carved Pumpkin, or craft from Carved Pumpkin + 2 items + Egg.',
      },
      {
        step: 3,
        title: 'Regular (1.00×) — 4 Blocks OR Shaped Egg Recipe',
        detail: 'Classic T-shape + Carved Pumpkin, or craft from Carved Pumpkin + 2 items + Egg + Poppy.',
      },
      {
        step: 4,
        title: 'Big (1.25×) & Large (1.55×) — Multiblocks OR Ore-Block Eggs',
        detail: 'Craft Big egg with 3 ore/alloy blocks + Pumpkin + Egg, or Large egg with 5 blocks + 2 items + Pumpkin + Egg.',
      },
      {
        step: 5,
        title: 'Dedicated Male & Female Spawn Eggs (140 Eggs)',
        detail: 'Combine any Core Golem Spawn Egg with Blue Dye for a guaranteed Male egg, or Pink Dye for a guaranteed Female flower-crown egg. Also listed in the Golem Family · M/F Eggs Creative tab!',
      },
    ],
    professions: [],
    features: [
      {
        title: '14 Distinct Ore & Mixed-Alloy Powers',
        points: [
          'Iron: Crit Spark · Coal: Ignites 3s (Flame & Smoke) · Copper: Electric Shock + Thunderstorm Speed.',
          'Gold: Regen Aura (6 blk) · Redstone: Heavy Shock Knockback · Lapis: Resistance Aura + Weakness Hit.',
          'Quartz: Radiant Glowing Hit · Amethyst: Chime + Slowness · Emerald: Heals Nearby Villagers (8 blk).',
          'Diamond: Frost Burst (Slowness II) · Netherite: Fireproof Forge Titan (5s Fire + Soul Flame Shockwave).',
          'Bronze (Copper + Iron + Coal → ×2): Shieldwall Tempo (Resistance bursts) · Rose Gold (Gold + Copper + Redstone → ×2): Luminous Mender (Regen aura, fastest alloy) · Starforge (Netherite + Diamond + Gold + Lapis → ×1): Celestial Sovereign (fireproof Resistance II shockwave).',
        ],
      },
      {
        title: 'Worker Roles & Golem Command Baton',
        points: [
          'Hauler Golem: Right-click source chest then destination block with Command Baton (or /golemfamily haul). Moves single OR full 54-slot double chests atomically, spirals up to radius 6 if occupied, and drops all loot safely on death.',
          'Bridge & Road Mason Golem: Creative self-supply, paced 1-block-per-swing animation (~0.6s). Repairs Creeper craters bottom-to-top and lays cobblestone/stone-brick roads or bridges via Sneak+click 2 blocks.',
          'Village Leveler Golem: Creative self-supply within a safe 16–32 block radius (default 24) locked to target Y-level. Strictly skips houses, chests, barrels, beds, doors, signs, crops, stairs, slabs, and modded blocks.',
        ],
      },
      {
        title: '210 Spawn Eggs, 220 Survival Recipes & Lifecycle',
        points: [
          '70 Core Eggs (50/50 Male/Female, Sneak+use = Female) in Golem Family & vanilla Spawn Eggs tabs.',
          '70 Male (sky-blue crest) + 70 Female (flower crown) eggs in Golem Family · M/F Eggs tab.',
          'All 220 mod recipes (210 eggs + 3 alloy ingots + 3 alloy blocks + 3 unpack + Command Baton) under data/golemfamily/recipe/.',
          'FEMALE_CHANCE = 50% · PREGNANCY = 2,400 ticks · GROWTH = 24,000 ticks · IRON_COST_PER_BIRTH = 18.',
        ],
      },
    ],
    commands: [
      { syntax: '/golemfamily info', description: 'Inspect size, ore, gender, role, HP, stage, and family status of the nearest golem.' },
      { syntax: '/golemfamily spawn <ore> <size> [male|female|baby]', description: 'Spawn any Ore/Alloy × Size/Baby golem variant directly.' },
      { syntax: '/golemfamily job <guardian|hauler|mason|leveler>', description: 'Assign the nearest golem a worker role directly.' },
      { syntax: '/golemfamily haul <fx> <fy> <fz> <tx> <ty> <tz>', description: 'Dispatch the nearest Hauler golem to move a single or double chest.' },
      { syntax: '/golemfamily mason <repair|stop>', description: 'Start or stop automatic Creeper crater repair on the nearest Mason golem.' },
      { syntax: '/golemfamily leveler <start [radius]|stop>', description: 'Level around the anchor within a safe 16–32 block radius (default 24).' },
      { syntax: '/golemfamily build <statue|rig|pad> ...', description: 'Place permanent golem statues, summon rigs, or a 9×9 foundry pad.' },
      { syntax: '/golemfamily set <size|ore|male|female|baby|adult|elder>', description: 'Update the nearest golem’s size, ore material, gender, or life stage.' },
      { syntax: '/golemfamily village', description: 'Show village golem population and trigger Golem Village placement.' },
      { syntax: '/golemfamily ledger [add <n>]', description: 'View or add iron ingots to the village golem birth ledger.' },
      { syntax: '/golemfamily guide', description: 'Receive the updated 8-page Golem Family Handbook book.' },
    ],
    troubleshooting: [
      {
        problem: '1× Copper Block + Carved Pumpkin spawns a Copper Golem instead',
        fix: 'Use any Golem Family Spawn Egg (crafted or from the Golem Family / M/F Eggs Creative tabs) to spawn the exact ore, alloy, tier, and gender with zero mod conflicts.',
      },
      {
        problem: 'Big or Large golem won’t spawn when placing the pumpkin',
        fix: 'Make sure all body blocks match, headroom is clear, and one perpendicular side is open air. Your blocks stay safe if blocked.',
      },
      {
        problem: 'Hauler chest spot is already occupied',
        fix: 'The Hauler automatically spirals outward up to 6 blocks to find a clean floor spot (and enough room for both halves of a double chest) without deleting anything.',
      },
      {
        problem: 'Need a guaranteed Female or Male breeding pair in Survival',
        fix: 'Craft any Core egg with Pink Dye (Female) or Blue Dye (Male), or Sneak + right-click with a Core egg for a Female golem.',
      },
    ],
    inGameBook: {
      title: 'Golem Family Handbook',
      howToGet: 'Given once on first world join, or anytime with /golemfamily guide.',
      itemOrCommand: '/golemfamily guide',
      pageCount: 8,
      status: 'written_book',
    },
  },
  {
    id: 'builder_villager',
    chapterNumber: '03',
    modId: 'builder_villager',
    title: 'Builder Villager',
    shortTitle: 'Builder Villager',
    tagline: 'Hire Bob Builder workers and Foreman Aldric leaders to construct 6 rotatable blueprints block by block.',
    overview:
      'Builder Villager introduces two custom professions with real POI workstations: Builders (claimed at a Builder’s Workbench) construct blueprints block by block, while Foremen (claimed at a Foreman’s Desk) recruit and coordinate crews of up to 8 Builders across parallel build zones.',
    workspaceTab: 'builder',
    category: 'building',
    hasCustomProfessions: true,
    jobClaimHeading: 'How to Make a Builder & Foreman Crew',
    jobClaimIntro:
      'Both professions use standard MC 26.2 POI tickets (max 1 villager per block, 48-block villager scan radius).',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft the Builder’s Workbench',
        detail: '2 Oak Planks over 2 Cobblestone (2×2 pattern). Placing your first workbench automatically grants the Builder’s Guide book.',
      },
      {
        step: 2,
        title: 'Create a Builder Worker',
        detail: 'Bring an unemployed adult villager (not a Nitwit, no prior trades) within 48 blocks during daytime. Green sparkles confirm they claimed the Builder’s Workbench.',
      },
      {
        step: 3,
        title: 'Craft & Place a Foreman’s Desk',
        detail: '3 Paper across the top, Lectern in the center, and 3 Dark Oak Planks along the bottom. An unemployed villager claims it and becomes a Foreman Leader.',
      },
      {
        step: 4,
        title: 'Recruit Up to 8 Free Builders',
        detail: 'Right-click the Foreman to open the Roster GUI. Press Recruit Builder, then click any unlinked Builder worker (max 8 Builders per Foreman; Dismiss unlinks safely).',
      },
      {
        step: 5,
        title: 'Deposit Materials & Start a Blueprint',
        detail: 'Right-click a Builder or Foreman, pick a blueprint, set X/Z or click Use My Position, select N/E/S/W facing, press Check Location, deposit items in the Deposit Slot, and press Start.',
      },
    ],
    professions: [
      {
        name: 'Builder',
        professionId: 'builder_villager:builder',
        workstationName: "Builder's Workbench",
        workstationId: 'builder_villager:builders_workbench',
        poiId: 'builder_villager:builder_poi',
        claimRule: '1 unemployed villager per block (48-block scan)',
        roleSummary: 'Walks to assigned build zone and places blueprint blocks one by one from deposited materials.',
        recipeId: 'builders_workbench',
      },
      {
        name: 'Foreman Leader',
        professionId: 'builder_villager:leader',
        workstationName: "Foreman's Desk",
        workstationId: 'builder_villager:foremans_desk',
        poiId: 'builder_villager:leader_poi',
        claimRule: '1 unemployed villager per block (48-block scan)',
        roleSummary: 'Leads up to 8 linked Builders, splits large blueprints into parallel zones, and runs crew roster UI.',
        recipeId: 'foremans_desk',
      },
    ],
    features: [
      {
        title: 'Blueprint Tiers & Material Rules',
        points: [
          'Crew tiers: Small = 1 Builder, Medium = 3 Builders, Large = 6 Builders (up to 8 linked per Foreman).',
          'Items move ONLY through the GUI Deposit Slot—unneeded items are rejected and surplus stays saved.',
          'Cancel refunds remaining reserved items cleanly; Creative mode skips the material checklist.',
          'If a worker dies, their zone halts while peers finish; if a leader dies, reserved items drop safely.',
        ],
      },
    ],
    commands: [],
    troubleshooting: [
      {
        problem: 'Builder ignores my right-clicked items',
        fix: 'Raw item handing is disabled—right-click the Builder/Foreman to open the GUI and place materials into the Deposit Slot.',
      },
      {
        problem: 'Check Location fails',
        fix: 'Verify the rotated footprint doesn’t overlap an existing build order or lie outside valid range.',
      },
    ],
    inGameBook: {
      title: "Builder's Guide",
      howToGet: "Granted automatically the first time you place a Builder's Workbench, or craft with 2 Oak Planks, 2 Bricks & 1 Book.",
      itemOrCommand: 'builder_villager:builder_guide',
      pageCount: 8,
      status: 'custom_screen',
    },
  },
  {
    id: 'grandarchitect',
    chapterNumber: '04',
    modId: 'grandarchitect',
    title: 'Grand Architect',
    shortTitle: 'Grand Architect',
    tagline: 'Construct 11 massive landmarks (Stone Keep, Cathedral, Lighthouse, Bridges & more) in 4 phased stages from linked Supply Depots.',
    overview:
      'Grand Architect scales village building up to megastructures with 11 built-in monument blueprints, a custom JSON blueprint importer, automated site preparation, and phased construction crews pulling materials directly from Supply Depot chests.',
    workspaceTab: 'architect',
    category: 'building',
    hasCustomProfessions: true,
    jobClaimHeading: 'How Grand Architect & Mason Crews Are Assigned',
    jobClaimIntro:
      'Important accuracy note: only the Grand Architect claims a workstation POI (Drafting Table). Architect Masons are NOT claimed via a job block—the project scheduler drafts them automatically from unemployed villagers!',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft & Place a Drafting Table',
        detail: 'Top row: Paper · Ink Sac · Feather. Middle: Paper · Crafting Table · Paper. Bottom: Paper · Chest · Paper.',
      },
      {
        step: 2,
        title: 'Create the Grand Architect',
        detail: 'Wait for an unemployed adult villager to claim the Drafting Table (architect_poi, 1 villager per table).',
      },
      {
        step: 3,
        title: 'Craft & Fill a Supply Depot',
        detail: 'Surround a Chest with Iron Nuggets and any Logs (pattern in the recipe grid below). Stock it with the blocks listed in /architect shopping.',
      },
      {
        step: 4,
        title: 'Launch a Monument & Draft Masons',
        detail: 'Right-click the Drafting Table to choose one of 11 monuments (or custom JSON blueprints). When started, the Project Scheduler automatically drafts nearby unemployed villagers (VillagerProfession.NONE) into Architect Masons (up to 16 per project).',
      },
      {
        step: 5,
        title: 'Watch the 4-Phase Build Complete',
        detail: 'Builds progress cleanly through P1 Foundation & Plinth → P2 Walls & Framing → P3 Roofs & Spires → P4 Lighting & Trim. Scaffolding & cranes clean up automatically at the end.',
      },
    ],
    professions: [
      {
        name: 'Grand Architect',
        professionId: 'grandarchitect:grand_architect',
        workstationName: 'Drafting Table',
        workstationId: 'grandarchitect:drafting_table',
        poiId: 'grandarchitect:architect_poi',
        claimRule: '1 unemployed villager per Drafting Table',
        roleSummary: 'Plans monument builds, runs site prep, manages shopping lists, and coordinates all 4 phases.',
        recipeId: 'drafting_table',
      },
      {
        name: 'Architect Mason',
        professionId: 'grandarchitect:architect_mason',
        workstationName: 'Project Assigned (No Job Block)',
        workstationId: 'grandarchitect:none',
        poiId: 'none (holder -> false)',
        claimRule: 'Auto-drafted from unemployed villagers by ProjectScheduler (up to 16 per project)',
        roleSummary: 'Hauls blocks from Supply Depots and builds assigned monument phases alongside peers.',
      },
    ],
    features: [
      {
        title: '11 Built-In Monuments',
        points: [
          'Fortifications: Stone Keep (17×17×16), Curtain Wall (18×7×10), Gatehouse (15×11×13).',
          'Civic & Faith: Cathedral (17×25×18), Great Hall (15×21×12), Royal Archive (15×15×13).',
          'Infrastructure: Arched Bridge (9×25×9), Aqueduct (7×23×12), Lighthouse (11×11×24).',
          'Districts: Market Plaza (19×19×8), Town Quarter (21×21×12) + custom JSON blueprints in config/grandarchitect/blueprints/*.json.',
        ],
      },
    ],
    commands: [
      { syntax: '/architect list', description: 'List all built-in and custom loaded monument blueprints.' },
      { syntax: '/architect reload', description: 'Reload custom JSON blueprints from config/grandarchitect/blueprints/.' },
      { syntax: '/architect prep', description: 'Run auto site prep (clears grass/snow/leaves, pads dips with cobble).' },
      { syntax: '/architect shopping', description: 'Calculate exact material stacks needed for the active build.' },
      { syntax: '/architect pause', description: 'Pause the active monument project.' },
      { syntax: '/architect resume', description: 'Resume a paused monument project.' },
      { syntax: '/architect repair', description: 'Scan completed phases and queue damaged or missing blocks.' },
    ],
    troubleshooting: [
      {
        problem: 'Why won’t a villager become an Architect Mason?',
        fix: 'Architect Masons have no POI block—they are drafted automatically when a project starts and unemployed villagers (VillagerProfession.NONE) are nearby.',
      },
      {
        problem: 'Architect’s Codex recipe fails with Paper at top',
        fix: 'The real top-center ingredient is a Blueprint Scroll (Paper + Blue Dye shapeless), NOT plain Paper!',
      },
    ],
    inGameBook: {
      title: "Grand Architect's Codex",
      howToGet: 'Craft with Blueprint Scroll (top), Paper + Book + Ink Sac (middle), and Gold Nugget (bottom).',
      itemOrCommand: 'grandarchitect:architect_codex',
      pageCount: 10,
      status: 'custom_screen',
    },
  },
  {
    id: 'villageworkforce',
    chapterNumber: '05',
    modId: 'villageworkforce',
    title: 'Village Workforce',
    shortTitle: 'Village Workforce',
    tagline: '18 specialist villager professions across 4 guilds—each with its own crafted workstation, robe overlay, and live GUI.',
    overview:
      'Village Workforce is the largest job expansion in the suite. It registers 18 independent professions across Engineering (5), Logistics (5), Nature (4), and Defense & Lore (4). Every workstation is registered with PoiHelper (max 1 worker per block) and opens a custom workstation GUI on right-click.',
    workspaceTab: 'workforce',
    category: 'building',
    hasCustomProfessions: true,
    jobClaimHeading: 'How Villagers Take Any of the 18 Guild Jobs',
    jobClaimIntro:
      'All 18 professions follow the exact same reliable POI workstation rule (workstationId + "_poi", maxTickets = 1, validRange = 1).',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Pick a Specialist & Craft Its Workstation',
        detail: 'Check the exact 3×3 recipe card below for any of the 18 guild blocks (all 19 recipes including the Workforce Codex are shown).',
      },
      {
        step: 2,
        title: 'Place Near an Unemployed Adult Villager',
        detail: 'Place the block in a walkable village location within 48 blocks of an adult villager with no profession and zero prior trades.',
      },
      {
        step: 3,
        title: 'Wait for Daytime Claim & Robe Swap',
        detail: 'During work hours, the villager acquires the POI ticket, spawns green sparkles, and puts on that guild specialist’s custom robe overlay.',
      },
      {
        step: 4,
        title: 'Configure Workstation GUI or Manage Worker',
        detail: 'Right-click the workstation block to tune job sliders, toggles, and targets. Right-click the specialist villager to Pause or send them Home.',
      },
    ],
    professions: [
      { name: 'Master Miner', professionId: 'villageworkforce:master_miner', workstationName: 'Quarry Bench', workstationId: 'villageworkforce:quarry_bench', poiId: 'villageworkforce:quarry_bench_poi', claimRule: '1 unemployed villager', roleSummary: 'Engineering · Excavates organized quarry shafts and collects ore/stone.', recipeId: 'quarry_bench' },
      { name: 'Road & Rail Engineer', professionId: 'villageworkforce:road_engineer', workstationName: 'Survey Desk', workstationId: 'villageworkforce:survey_desk', poiId: 'villageworkforce:survey_desk_poi', claimRule: '1 unemployed villager', roleSummary: 'Engineering · Lays smooth roads, rail lines, and lantern markers.', recipeId: 'survey_desk' },
      { name: 'Landscape Architect', professionId: 'villageworkforce:landscape_architect', workstationName: 'Grading Table', workstationId: 'villageworkforce:grading_table', poiId: 'villageworkforce:grading_table_poi', claimRule: '1 unemployed villager', roleSummary: 'Engineering · Levels uneven terrain and builds terraced plots.', recipeId: 'grading_table' },
      { name: 'Redstone Machinist', professionId: 'villageworkforce:redstone_machinist', workstationName: 'Wiring Bench', workstationId: 'villageworkforce:wiring_bench', poiId: 'villageworkforce:wiring_bench_poi', claimRule: '1 unemployed villager', roleSummary: 'Engineering · Constructs and maintains automated redstone contraptions.', recipeId: 'wiring_bench' },
      { name: 'Lumberjack', professionId: 'villageworkforce:lumberjack', workstationName: 'Chopping Block', workstationId: 'villageworkforce:chopping_block', poiId: 'villageworkforce:chopping_block_poi', claimRule: '1 unemployed villager', roleSummary: 'Engineering · Fells mature trees and replants saplings automatically.', recipeId: 'chopping_block' },
      { name: 'Quartermaster', professionId: 'villageworkforce:quartermaster', workstationName: 'Ledger Chest', workstationId: 'villageworkforce:ledger_chest', poiId: 'villageworkforce:ledger_chest_poi', claimRule: '1 unemployed villager', roleSummary: 'Logistics · Sorts and moves supplies between village storage chests.', recipeId: 'ledger_chest' },
      { name: 'Shipwright', professionId: 'villageworkforce:shipwright', workstationName: 'Drydock Table', workstationId: 'villageworkforce:drydock_table', poiId: 'villageworkforce:drydock_table_poi', claimRule: '1 unemployed villager', roleSummary: 'Logistics · Builds piers, docks, and coastal boats.', recipeId: 'drydock_table' },
      { name: 'Master Baker', professionId: 'villageworkforce:master_baker', workstationName: 'Brick Oven', workstationId: 'villageworkforce:brick_oven', poiId: 'villageworkforce:brick_oven_poi', claimRule: '1 unemployed villager', roleSummary: 'Logistics · Bakes bread, stew, and feasts for village residents.', recipeId: 'brick_oven' },
      { name: 'Town Banker', professionId: 'villageworkforce:town_banker', workstationName: 'Vault Counter', workstationId: 'villageworkforce:vault_counter', poiId: 'villageworkforce:vault_counter_poi', claimRule: '1 unemployed villager', roleSummary: 'Logistics · Manages persistent JSON emerald treasury & town funds.', recipeId: 'vault_counter' },
      { name: 'Postal Carrier', professionId: 'villageworkforce:postal_carrier', workstationName: 'Mail Rack', workstationId: 'villageworkforce:mail_rack', poiId: 'villageworkforce:mail_rack_poi', claimRule: '1 unemployed villager', roleSummary: 'Logistics · Routes parcels and notices between distant outposts.', recipeId: 'mail_rack' },
      { name: 'Beekeeper', professionId: 'villageworkforce:beekeeper', workstationName: 'Apiary Rack', workstationId: 'villageworkforce:apiary_rack', poiId: 'villageworkforce:apiary_rack_poi', claimRule: '1 unemployed villager', roleSummary: 'Nature · Safely harvests honey bottles and honeycombs.', recipeId: 'apiary_rack' },
      { name: 'Fisherman Captain', professionId: 'villageworkforce:fisherman_captain', workstationName: 'Tackle Bench', workstationId: 'villageworkforce:tackle_bench', poiId: 'villageworkforce:tackle_bench_poi', claimRule: '1 unemployed villager', roleSummary: 'Nature · Runs coastal fishing loops and stocks barrels.', recipeId: 'tackle_bench' },
      { name: 'Herbalist', professionId: 'villageworkforce:herbalist', workstationName: 'Drying Rack', workstationId: 'villageworkforce:drying_rack', poiId: 'villageworkforce:drying_rack_poi', claimRule: '1 unemployed villager', roleSummary: 'Nature · Brews tonics and heals injured players nearby.', recipeId: 'drying_rack' },
      { name: 'Master Gardener', professionId: 'villageworkforce:master_gardener', workstationName: 'Potting Bench', workstationId: 'villageworkforce:potting_bench', poiId: 'villageworkforce:potting_bench_poi', claimRule: '1 unemployed villager', roleSummary: 'Nature · Tends greenhouses, flowers, and ornamental beds.', recipeId: 'potting_bench' },
      { name: 'Siege Tinker', professionId: 'villageworkforce:siege_tinker', workstationName: 'Ballista Anvil', workstationId: 'villageworkforce:ballista_anvil', poiId: 'villageworkforce:ballista_anvil_poi', claimRule: '1 unemployed villager', roleSummary: 'Defense & Lore · Maintains and reloads defensive ballista turrets.', recipeId: 'ballista_anvil' },
      { name: 'Scout Guide', professionId: 'villageworkforce:scout_guide', workstationName: 'Map Stand', workstationId: 'villageworkforce:map_stand', poiId: 'villageworkforce:map_stand_poi', claimRule: '1 unemployed villager', roleSummary: 'Defense & Lore · Logs nearby waypoints and biome landmarks.', recipeId: 'map_stand' },
      { name: 'Archivist', professionId: 'villageworkforce:archivist', workstationName: 'Scriptorium Desk', workstationId: 'villageworkforce:scriptorium_desk', poiId: 'villageworkforce:scriptorium_desk_poi', claimRule: '1 unemployed villager', roleSummary: 'Defense & Lore · Organizes books, registries, and village records.', recipeId: 'scriptorium_desk' },
      { name: 'Alchemist', professionId: 'villageworkforce:alchemist', workstationName: 'Arcane Lectern', workstationId: 'villageworkforce:arcane_lectern', poiId: 'villageworkforce:arcane_lectern_poi', claimRule: '1 unemployed villager', roleSummary: 'Defense & Lore · Enchants, repairs tools, and tends arcane stock.', recipeId: 'arcane_lectern' },
    ],
    features: [
      {
        title: 'Dual GUI System & Persistence',
        points: [
          'Every workstation block opens a job-specific control panel (sliders, toggles, and targets).',
          'Right-clicking any assigned specialist opens a worker control panel to Pause or send them Home.',
          'Treasury balances and job states persist across world reloads inside JSON save storage.',
        ],
      },
    ],
    commands: [
      { syntax: '/workforce list', description: 'List all 18 specialist professions and workstation IDs.' },
      { syntax: '/workforce status', description: 'Show active worker counts and guild states.' },
      { syntax: '/workforce pauseall', description: 'Pause every specialist villager’s job loop at once.' },
      { syntax: '/workforce resumeall', description: 'Resume all paused specialist villagers.' },
    ],
    troubleshooting: [
      {
        problem: 'A specialist isn’t switching to the right guild robe',
        fix: 'Make sure the villager was completely unemployed (not a Nitwit and no prior trades). Each workstation accepts at most 1 villager.',
      },
    ],
    inGameBook: {
      title: 'Village Workforce Codex',
      howToGet: 'Craft with Emerald (top), Paper + Book + Compass (middle), and Gold Nugget (bottom).',
      itemOrCommand: 'villageworkforce:workforce_codex',
      pageCount: 13,
      status: 'custom_screen',
    },
  },
  {
    id: 'villagerrelations',
    chapterNumber: '06',
    modId: 'villagerrelations',
    title: 'Villager Relations',
    shortTitle: 'Villager Relations',
    tagline: 'Courtship, Officiant weddings, couple-only side-by-side double beds, nursery cradles, divorce, standing, Elder & Mayor elections.',
    overview:
      'Villager Relations builds a full social life system for villages: gift-driven courtship, engagement proposals, Officiant-led ceremonies at the Altar Stand, functional couple-only 2×2 double beds where spouses sleep side-by-side, nursery cradles for newborns, a Registry Board for residents & Mayor elections, and widow mourning.',
    workspaceTab: 'relations',
    category: 'villagers',
    hasCustomProfessions: true,
    jobClaimHeading: 'How to Make an Officiant & Run a Wedding',
    jobClaimIntro:
      'The Altar Stand registers the custom Officiant POI with a 48-block scan radius (max 1 Officiant per Altar Stand).',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft & Place an Altar Stand',
        detail: 'White Candle over 3 White Wool over any Planks. Place it in your wedding hall or village square.',
      },
      {
        step: 2,
        title: 'Let a Villager Become Officiant',
        detail: 'An unemployed adult villager within 48 blocks claims the Altar Stand during daytime and puts on the Officiant robe.',
      },
      {
        step: 3,
        title: 'Court a Couple to Affection 85+',
        detail: 'Right-click Single/Courting villagers with gifts: Emerald (+5), Poppy (+8), Cake (+15), Enchanted Book (+20), Netherite Scrap (+30). At 60 they become Courting; at 85 they are Engagement Ready.',
      },
      {
        step: 4,
        title: 'Craft a Wedding Ring & Schedule Ceremony',
        detail: 'Craft an Iron (+0 standing), Gold (+2), or Diamond (+5) ring. Right-click the Officiant or Altar Stand, choose an Engaged couple, pick the ring tier, and schedule the 100-tick ceremony.',
      },
      {
        step: 5,
        title: 'Place a Double Bed & Cradle for the Family Home',
        detail: 'Craft any of the 16 Double Beds from 2 matching vanilla beds (only confirmed MARRIED couples can claim or sleep in them—spouses lie side-by-side on separate pillows at night!). Add a Cradle within an 8×8×4 box so newborn babies anchor there.',
      },
    ],
    professions: [
      {
        name: 'Officiant',
        professionId: 'villagerrelations:officiant',
        workstationName: 'Altar Stand',
        workstationId: 'villagerrelations:altar_stand',
        poiId: 'villagerrelations:altar_stand',
        claimRule: '1 unemployed villager per Altar Stand (48-block range)',
        roleSummary: 'Walks to the Altar Stand and runs the 100-tick wedding ceremony, invites guests, chimes wedding bells, and marries couples.',
        recipeId: 'altar_stand',
      },
    ],
    features: [
      {
        title: 'Couple-Only Double Beds (16 Colors)',
        points: [
          'Craft any color Double Bed by placing 2 matching vanilla beds side by side.',
          'Tagged in minecraft:beds and restricted strictly to confirmed MARRIED villager couples.',
          'Both spouses automatically find, claim, path to, and sleep side-by-side on the two pillows at night or during thunderstorms, then wake cleanly in the morning.',
          'Single, courting, engaged, widowed, or third-party villagers are rejected—divorce or spouse death releases the bed claim immediately.',
        ],
      },
      {
        title: 'Standing, Registry Board & Elections',
        points: [
          'Daily work (+1/day), Marriage (+10), Child Raised (+15), Divorce (-5), Idle 3+ days (-1/day).',
          'Oldest eligible villager becomes Elder; open the Registry Board to inspect Residents, Couples, Homes, and call Mayor Elections.',
          'Soft-detects Villager Gender (family checks), Golem Family, Builder Villager (Wedding Hall blueprint), Town Banker, Siege Tinker, and Festival Organizer with zero hard dependencies.',
        ],
      },
    ],
    commands: [
      { syntax: '/vrelations info <target>', description: 'Inspect relationship state, affection, spouse, and standing.' },
      { syntax: '/vrelations setaffection <a> <b> <0-100>', description: 'Set affection directly between two villagers.' },
      { syntax: '/vrelations marry <a> <b>', description: 'Marry two adult villagers immediately.' },
      { syntax: '/vrelations divorce <a> <b>', description: 'Divorce a married couple and release their double bed.' },
      { syntax: '/vrelations standing <id> <delta> <reason>', description: 'Adjust village standing score with an audit note.' },
      { syntax: '/vrelations election start <villageId>', description: 'Start a Mayor election for the specified village.' },
      { syntax: '/vrelations reload', description: 'Reload villagerrelations.json config.' },
    ],
    troubleshooting: [
      {
        problem: 'Double Bed says it’s reserved when I right-click it',
        fix: 'Double Beds are reserved exclusively for confirmed married villager couples. Marry two villagers first and they will use it automatically at night.',
      },
      {
        problem: 'Baby villager didn’t spawn in the Cradle',
        fix: 'Place an unclaimed Nursery Cradle within an 8×8×4 box of the parents’ Double Bed.',
      },
    ],
    inGameBook: {
      title: 'Villager Relations Guide Book',
      howToGet: 'Given automatically once on first world join (toggleable in config/villagerrelations.json).',
      itemOrCommand: 'villagerrelations:guide_book',
      pageCount: 9,
      status: 'custom_screen',
    },
  },
  {
    id: 'villagecharter',
    chapterNumber: '07',
    modId: 'villagecharter',
    title: 'Village Charter & Life',
    shortTitle: 'Village Charter',
    tagline: 'Hamlet-to-City town tiers, territory Border Banners, claimed family doors, House Signposts, and Festival Days.',
    overview:
      'Village Charter & Life brings civic governance to any village: place a Charter Lectern to track population and upgrade from Hamlet through City tier, mark town boundaries with Border Banners, claim houses with Claim Keys & Signposts, and celebrate Festivals with dusk fireworks and bell chimes.',
    workspaceTab: 'charter',
    category: 'villagers',
    hasCustomProfessions: false,
    jobClaimHeading: 'How Town Roles Work (Civic Charter System)',
    jobClaimIntro:
      'Village Charter & Life does not add a separate POI job block—instead it reads existing village professions (checking VillagerProfession.NONE vs employed workers) to score Hamlet → City charter tiers.',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft & Place the Charter Lectern',
        detail: 'Top: Gold Ingot · Book · Gold Ingot. Middle: Lectern. Bottom: 3 Dark Oak Planks.',
      },
      {
        step: 2,
        title: 'Read the Charter Book',
        detail: 'Craft with Gold Nuggets (top & bottom) and Paper · Book · Paper (middle). Right-click to open town status & tiers.',
      },
      {
        step: 3,
        title: 'Mark Territory with Border Banners',
        detail: 'Place crafted Border Banners (2×2 Blue Wool over Stick, yields 2) to establish visible village boundaries.',
      },
      {
        step: 4,
        title: 'Claim Homes & Celebrate Festivals',
        detail: 'Use a Claim Key (Gold Ingot + Iron Nugget) and House Signposts (Oak Sign over 2 Sticks) to name family doors, then place Festival Poles to start market days and fireworks.',
      },
    ],
    professions: [],
    features: [
      {
        title: 'Civic Blocks & Furnishings',
        points: [
          'Charter Lectern opens the Village Charter Dashboard.',
          'Border Banner (×2) sets town boundary markers.',
          'Claim Key & House Signpost (×2) register family homes and door nameplates.',
          'Festival Pole (×2) launches Festival & Market Days; Oak Table furnishes meeting halls.',
        ],
      },
    ],
    commands: [
      { syntax: '/villagecharter status', description: 'Show village charter tier, population, and active services.' },
      { syntax: '/villagecharter homes', description: 'List claimed family homes and signposts.' },
      { syntax: '/villagecharter borders', description: 'Display placed Border Banner territory bounds.' },
      { syntax: '/villagecharter festival start', description: 'Trigger a village festival with chimes and fireworks.' },
    ],
    troubleshooting: [
      {
        problem: 'Town tier isn’t upgrading',
        fix: 'Ensure villagers have active professions (employed villagers count toward town progression in VillageCharterService).',
      },
    ],
    inGameBook: {
      title: 'Charter Book',
      howToGet: 'Craft with 2 Gold Nuggets, 2 Paper, and 1 Book.',
      itemOrCommand: 'villagecharter:charter_book',
      pageCount: 6,
      status: 'custom_screen',
    },
  },
  {
    id: 'villageworld',
    chapterNumber: '08',
    modId: 'villageworld',
    title: 'Village World & Weather',
    shortTitle: 'Village World',
    tagline: 'Barnkeeper livestock caretakers, Surveyor’s Post road/bridge upgrades, directional signposts, dusk lanterns, and Storm Umbrellas.',
    overview:
      'Village World & Weather makes villages feel lived-in through changing weather and infrastructure: Barnkeepers care for nearby livestock and pets around a Feed Trough, Surveyor’s Posts upgrade dirt paths and bridges, Road Lanterns light dusk streets, and Storm Umbrellas shield villagers and players in rain.',
    workspaceTab: 'world',
    category: 'world',
    hasCustomProfessions: true,
    jobClaimHeading: 'How to Make a Barnkeeper Villager',
    jobClaimIntro:
      'The Feed Trough is the POI workstation for the custom Barnkeeper profession (barnkeeper_poi, max 1 villager per trough).',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft & Place a Feed Trough',
        detail: 'Top row: Oak Planks · Wheat · Oak Planks. Bottom row: 3 Oak Planks. Place it beside your pasture, barn, or animal pens.',
      },
      {
        step: 2,
        title: 'Unemployed Villager Claims the Trough',
        detail: 'During daytime, an unemployed adult villager within 48 blocks claims the Feed Trough and equips the custom 64×64 Barnkeeper skin.',
      },
      {
        step: 3,
        title: 'Right-Click for Livestock Controls',
        detail: 'Right-click the Barnkeeper or Feed Trough to open the Barnkeeper GUI and manage herding or feeding tasks.',
      },
      {
        step: 4,
        title: 'Upgrade Roads & Prep for Storms',
        detail: 'Place a Surveyor’s Post (Compass / Oak Planks / Cobblestone) to upgrade paths and bridges, line roads with Road Lanterns, and craft Storm Umbrellas for rainy days.',
      },
    ],
    professions: [
      {
        name: 'Barnkeeper',
        professionId: 'villageworld:barnkeeper',
        workstationName: 'Feed Trough',
        workstationId: 'villageworld:feed_trough',
        poiId: 'villageworld:barnkeeper_poi',
        claimRule: '1 unemployed villager per Feed Trough',
        roleSummary: 'Cares for livestock and village pets nearby, wearing a custom 64×64 Barnkeeper skin.',
        recipeId: 'feed_trough',
      },
    ],
    features: [
      {
        title: 'Roads & Weather Life',
        points: [
          'Surveyor’s Post plans dirt path upgrades and river bridges.',
          'Directional Signpost (×2) and Road Lantern (×2) furnish village walkways.',
          'Storm Umbrella provides shelter during rain while villagers gather around campfires in heavy weather.',
        ],
      },
    ],
    commands: [
      { syntax: '/villageworld roads upgrade', description: 'Run a road and path upgrade pass around the village.' },
      { syntax: '/villageworld barnkeeper herd', description: 'Trigger the Barnkeeper herding check for nearby livestock.' },
      { syntax: '/villageworld weather status', description: 'Report current weather shelter & lantern state.' },
      { syntax: '/villageworld guide', description: 'Receive the Village World & Weather Manual book.' },
    ],
    troubleshooting: [
      {
        problem: 'Barnkeeper won’t claim my Feed Trough',
        fix: 'Confirm the villager is unemployed (no prior trades), not a Nitwit, within 48 blocks, and wait for daytime work hours.',
      },
    ],
    inGameBook: {
      title: 'Village World & Weather Manual',
      howToGet: 'Given once on first world join, or anytime with /villageworld guide.',
      itemOrCommand: '/villageworld guide',
      pageCount: 6,
      status: 'custom_screen',
    },
  },
  {
    id: 'villagewatch',
    chapterNumber: '09',
    modId: 'villagewatch',
    title: 'Village Watch & Hearth',
    shortTitle: 'Village Watch',
    tagline: 'Watch Captain patrols, Training Dummies, cozy Tavern Innkeeper with Hearth Stew, Brass Watch Horn, and Notice Board.',
    overview:
      'Village Watch & Hearth adds both village defense and evening warmth. Watch Captains patrol from crafted Guard Posts and rally to the Brass Watch Horn, while Tavern Innkeepers brew nourishing Hearth Stew at bubbling Hearth Kettles next to a covered Notice Board.',
    workspaceTab: 'watch',
    category: 'villagers',
    hasCustomProfessions: true,
    jobClaimHeading: 'How to Make Watch Captains & Innkeepers',
    jobClaimIntro:
      'Both professions register standard single-ticket POIs (watch_captain_poi on Guard Post, innkeeper_poi on Hearth Kettle).',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft a Guard Post (Watch Captain)',
        detail: 'Top: Iron Ingot · Shield · Iron Ingot. Middle: Oak Planks · Lantern · Oak Planks. Bottom: 3 Cobblestone. Place at village gates or watchtowers.',
      },
      {
        step: 2,
        title: 'Craft a Hearth Kettle (Innkeeper)',
        detail: 'Top: Iron Ingot · empty · Iron Ingot. Middle: Iron Ingot · Cauldron · Iron Ingot. Bottom: Campfire. Place inside your tavern.',
      },
      {
        step: 3,
        title: 'Assign Unemployed Adults',
        detail: 'Each block accepts 1 unemployed adult villager during daytime. They put on the custom 64×64 Watch Captain or Innkeeper skins.',
      },
      {
        step: 4,
        title: 'Patrols, Stew & Bounties',
        detail: 'Place Training Dummies for drills, sound the Brass Watch Horn during raids, cook Hearth Stew (×2) for warmth, and check the Notice Board for town postings.',
      },
    ],
    professions: [
      {
        name: 'Watch Captain',
        professionId: 'villagewatch:watch_captain',
        workstationName: 'Guard Post',
        workstationId: 'villagewatch:guard_post',
        poiId: 'villagewatch:watch_captain_poi',
        claimRule: '1 unemployed villager per Guard Post',
        roleSummary: 'Patrols village perimeters, defends residents, and responds to Watch Horn alerts.',
        recipeId: 'guard_post',
      },
      {
        name: 'Innkeeper',
        professionId: 'villagewatch:innkeeper',
        workstationName: 'Hearth Kettle',
        workstationId: 'villagewatch:hearth_kettle',
        poiId: 'villagewatch:innkeeper_poi',
        claimRule: '1 unemployed villager per Hearth Kettle',
        roleSummary: 'Tends the tavern hearth, serves Hearth Stew, and opens the Innkeeper GUI.',
        recipeId: 'hearth_kettle',
      },
    ],
    features: [
      {
        title: 'Key Gear & Tavern Blocks',
        points: [
          'Brass Watch Horn alerts nearby Watch Captains to rally.',
          'Hearth Stew (×2) restores warmth and hunger from Carrot, Brown Mushroom, Baked Potato & Bowl.',
          'Training Dummy adds a practice target for village patrols.',
          'Notice Board displays town notices and watch updates.',
        ],
      },
    ],
    commands: [
      { syntax: '/villagewatch status', description: 'Check active Watch Captain patrols and tavern status.' },
      { syntax: '/villagewatch horn', description: 'Sound the village Watch Horn alert.' },
      { syntax: '/villagewatch board', description: 'Inspect current Notice Board entries.' },
      { syntax: '/villagewatch guide', description: 'Receive the Village Watch & Hearth Manual book.' },
    ],
    troubleshooting: [
      {
        problem: 'Watch Captain or Innkeeper isn’t spawning',
        fix: 'Verify both ENABLE_GUARD_PROFESSION and ENABLE_INNKEEPER_PROFESSION are enabled and provide an unemployed villager within 48 blocks.',
      },
    ],
    inGameBook: {
      title: 'Village Watch & Hearth Manual',
      howToGet: 'Given once on first world join, or anytime with /villagewatch guide.',
      itemOrCommand: '/villagewatch guide',
      pageCount: 6,
      status: 'custom_screen',
    },
  },
  {
    id: 'builderkit',
    chapterNumber: '10',
    modId: 'builderkit',
    title: "Builder's Field Kit",
    shortTitle: "Builder's Field Kit",
    tagline: 'Symmetry Wand, Tape Measure, Chalk Sticks, Moss Brush, Torch Launcher, Marker Posts & stackable Lantern Poles.',
    overview:
      "Builder's Field Kit is a pure player-utility building pack with zero custom villager jobs and 7 survival-craftable tools & blocks designed to make laying out, measuring, weathering, and lighting village builds effortless.",
    workspaceTab: 'builderkit',
    category: 'world',
    hasCustomProfessions: false,
    jobClaimHeading: 'Player Tool Kit (No Villager Job Block)',
    jobClaimIntro:
      "Builder's Field Kit focuses strictly on player construction tools and decorative streetlamp blocks—craft and use them immediately with no villagers required.",
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft Your Field Tools',
        detail: 'Use the 7 verified 3×3 crafting recipes below for Symmetry Wand, Tape Measure, Chalk Stick (×4), Moss Brush, Torch Launcher, Marker Post (×2), and Lantern Pole (×2).',
      },
      {
        step: 2,
        title: 'Plan With Symmetry & Distance Guides',
        detail: 'Right-click with the Symmetry Wand (or run /builderkit symmetry) to cycle X, Z, XZ, or Circle build guides. Use Tape Measure to measure exact block spans.',
      },
      {
        step: 3,
        title: 'Mark, Weather & Light Quickly',
        detail: 'Place glowing cave Chalk marks, weather stone/copper with the Moss Brush, fire distant torches with Torch Launcher, and stack Lantern Poles in one click.',
      },
    ],
    professions: [],
    features: [
      {
        title: '7 Included Tools & Blocks',
        points: [
          'Symmetry Wand — X, Z, XZ & Circle build symmetry guides.',
          'Tape Measure — exact distance span ruler between two blocks.',
          'Chalk Stick (×4) — glowing cave & site markers.',
          'Moss Brush — toggle mossify, copper weathering, or clean stone mode.',
          'Torch Launcher — launch lights into dark roofs and ravines.',
          'Marker Post (×2) & Lantern Pole (×2) — quick site stakes and stackable streetlamps.',
        ],
      },
    ],
    commands: [
      { syntax: '/builderkit status', description: 'Show active symmetry and moss brush modes.' },
      { syntax: '/builderkit symmetry', description: 'Configure Symmetry Wand mirror plane mode.' },
      { syntax: '/builderkit brush', description: 'Switch Moss Brush weathering/scrubbing mode.' },
      { syntax: '/builderkit guide', description: "Receive the Builder's Field Kit Manual book." },
    ],
    troubleshooting: [
      {
        problem: 'Symmetry mode doesn’t mirror yet',
        fix: 'Verify active mode using /builderkit status or toggle planes with /builderkit symmetry.',
      },
    ],
    inGameBook: {
      title: "Builder's Field Kit Manual",
      howToGet: 'Given once on first world join, or anytime with /builderkit guide.',
      itemOrCommand: '/builderkit guide',
      pageCount: 6,
      status: 'custom_screen',
    },
  },
  {
    id: 'trailkit',
    chapterNumber: '11',
    modId: 'trailkit',
    title: 'Trail & Camp Kit',
    shortTitle: 'Trail & Camp Kit',
    tagline: 'Toolbelt quick-swap with durability guard, Timber Saw, Leaf Rake, Pocket Satchel magnet ring, Deposit Lectern & picnic gear.',
    overview:
      'Trail & Camp Kit is a cozy exploration and gathering toolkit with 8 survival-craftable items & blocks and zero custom villager professions—protecting worn pickaxes, felling trees cleanly with auto-replanting, sorting loot into nearby chests via a Deposit Lectern, and rewarding starry-night campfire picnics.',
    workspaceTab: 'trailkit',
    category: 'world',
    hasCustomProfessions: false,
    jobClaimHeading: 'Player Exploration Kit (No Villager Job Block)',
    jobClaimIntro:
      'Every item in Trail & Camp Kit works directly for players—no villager claiming or POI setup needed.',
    jobClaimSteps: [
      {
        step: 1,
        title: 'Craft Essential Trail Gear',
        detail: 'Start with a Toolbelt (leather + gold), Timber Saw (iron + sticks + oak), Pocket Satchel (string + leather + iron), and Deposit Lectern (planks + chest + slab).',
      },
      {
        step: 2,
        title: 'Protect Tools & Clear Groves Fast',
        detail: 'Toolbelt guards low-durability pickaxes automatically before they break. Timber Saw fells trees bottom-up and replants saplings; Leaf Rake clears foliage quickly.',
      },
      {
        step: 3,
        title: 'Magnet Loot & Quick-Stash at Camp',
        detail: 'Toggle Pocket Satchel magnet mode (/trailkit magnet) while exploring, then use the Deposit Lectern or /trailkit stash to sort items back into chests.',
      },
      {
        step: 4,
        title: 'Unwind With Campfire Picnics',
        detail: 'Lay down Picnic Blankets (×2), toast Roasting Sticks (×4), and sip from the Thermos Flask near a campfire for cozy buffs.',
      },
    ],
    professions: [],
    features: [
      {
        title: '8 Included Items & Blocks',
        points: [
          'Toolbelt — quick-swap pouch with automatic low-durability pickaxe guard.',
          'Timber Saw — bottom-up tree felling with sapling replanting.',
          'Leaf Rake — clears leaves rapidly around build sites.',
          'Pocket Satchel — toggleable magnet pickup ring.',
          'Deposit Lectern — one-action chest quick-stash station.',
          'Picnic Blanket (×2), Roasting Stick (×4), and Thermos Flask — campfire comfort gear.',
        ],
      },
    ],
    commands: [
      { syntax: '/trailkit status', description: 'Show Toolbelt, magnet, and quick-stash status.' },
      { syntax: '/trailkit stash', description: 'Quick-stash matching items into nearby chests.' },
      { syntax: '/trailkit magnet', description: 'Toggle the Pocket Satchel item magnet ring.' },
      { syntax: '/trailkit guide', description: 'Receive the Trail & Camp Kit Manual book.' },
    ],
    troubleshooting: [
      {
        problem: 'Quick-stash doesn’t deposit items',
        fix: 'Stand near a chest/Deposit Lectern that already contains at least one matching item type, or check /trailkit status.',
      },
    ],
    inGameBook: {
      title: 'Trail & Camp Kit Manual',
      howToGet: 'Given once on first world join, or anytime with /trailkit guide.',
      itemOrCommand: '/trailkit guide',
      pageCount: 6,
      status: 'custom_screen',
    },
  },
];
