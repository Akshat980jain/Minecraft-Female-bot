import type { BuilderSubTab, ModConfig, StudioTab } from '../types/mod';
import { HeroVillage3D } from './HeroVillage3D';
import { ModDioramaCard3D } from './ModDioramaCard3D';

interface OverviewViewProps {
  config: ModConfig;
  onNavigate: (tab: StudioTab, focusFile?: string) => void;
  onOpenBuilder: (
    subTab?: BuilderSubTab,
    options?: { blueprintId?: string; openZip?: 'preview' | 'build' },
  ) => void;
  customTextureUrl: string | null;
  customBabyMaleUrl: string | null;
  customBabyFemaleUrl: string | null;
  customHeraldSkinUrl: string | null;
  customBarnkeeperSkinUrl: string | null;
  customCaptainSkinUrl: string | null;
  customInnkeeperSkinUrl: string | null;
  darkMode: boolean;
}

export function OverviewView({
  config,
  onNavigate,
  onOpenBuilder,
  customTextureUrl,
  customBabyMaleUrl,
  customBabyFemaleUrl,
  customHeraldSkinUrl,
  customBarnkeeperSkinUrl,
  customCaptainSkinUrl,
  customInnkeeperSkinUrl,
  darkMode,
}: OverviewViewProps) {
  return (
    <div className="space-y-10">
      {/* Full-width interactive golden-hour Minecraft voxel village combining all 6 standalone mods */}
      <HeroVillage3D
        darkMode={darkMode}
        renderStrategy={config.renderStrategy}
        skinPalette={config.skinPalette}
        customTextureUrl={customTextureUrl}
        customBabyMaleUrl={customBabyMaleUrl}
        customBabyFemaleUrl={customBabyFemaleUrl}
        customHeraldSkinUrl={customHeraldSkinUrl}
        customBarnkeeperSkinUrl={customBarnkeeperSkinUrl}
        customCaptainSkinUrl={customCaptainSkinUrl}
        customInnkeeperSkinUrl={customInnkeeperSkinUrl}
        onSelectMod={(mod) => {
          if (mod === 'studio') onNavigate('inspector');
          else if (mod === 'golem') onNavigate('golem');
          else if (mod === 'charter') onNavigate('charter');
          else if (mod === 'world') onNavigate('world');
          else if (mod === 'watch') onNavigate('watch');
          else onOpenBuilder('overview');
        }}
      />

      {/* All 8 genuine standalone Fabric mods — live Three.js diorama cards in a balanced 4×2 grid */}
      <section aria-label="Standalone Minecraft Mods" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-morning-ink dark:text-dusk-ink">
              Genuine Standalone Mods
            </h2>
            <p className="text-sm text-morning-sub dark:text-dusk-sub">
              Hover any mod diorama to see what it adds in Minecraft, or click to enter its dedicated workspace.
            </p>
          </div>
          <span className="text-xs font-mono text-morning-sub dark:text-dusk-sub whitespace-nowrap shrink-0">
            8 mods · MC {config.minecraftVersion} · Fabric {config.fabricLoaderVersion}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
          <ModDioramaCard3D
            kind="villager"
            title="Villager Gender"
            subtitle="villagergender · Male, Female & Babies"
            summary="Gives every village male, female, boy baby, and girl baby villagers with persistent gender NBT, custom biome robes, names, voice pitch, and family-aware breeding."
            bullets={[
              '50/50 gender split saved across world reloads',
              '64×64 female & Tiny Takeover boy/girl baby textures',
              'Gendered names, surnames, voice pitch & breeding',
            ]}
            darkMode={darkMode}
            renderStrategy={config.renderStrategy}
            skinPalette={config.skinPalette}
            customTextureUrl={customTextureUrl}
            customBabyMaleUrl={customBabyMaleUrl}
            customBabyFemaleUrl={customBabyFemaleUrl}
            onOpen={() => onNavigate('inspector')}
          />

          <ModDioramaCard3D
            kind="golem"
            title="Golem Family"
            subtitle="golemfamily · Male, Female & Baby Trio"
            summary="Brings full iron golem families into villages with male and female guardians, poppy-powered breeding, smooth baby golems, and village thresholds."
            bullets={[
              'Male (128×128), Female w/ poppy crown & Baby trio',
              'Auto-converted opaque vanilla UV (no cracked skin)',
              '50/50 baby gender roll & family protection AI',
            ]}
            darkMode={darkMode}
            onOpen={() => onNavigate('golem')}
          />

          <ModDioramaCard3D
            kind="builder"
            title="Builder Villager"
            subtitle="builder_villager · Foreman & Construction Crew"
            summary="Adds Foreman Aldric and Bob Builder villagers who claim custom workstations, validate blueprints, and construct structures block by block."
            bullets={[
              "Foreman's Desk & Builder's Workbench custom 3D blocks",
              'Up to 8 permanently linked builders per leader',
              '6 rotatable blueprints with live zone splitting',
            ]}
            darkMode={darkMode}
            onOpen={() => onOpenBuilder('overview')}
          />
          <ModDioramaCard3D
            kind="charter"
            title="Village Charter & Life"
            subtitle="villagecharter · Town Hall, Homes & Festivals"
            summary="Combines the Village Charter registry (Hamlet → City tiers & territory borders), claimed family doors with nameplates, custom Town Herald skin, and Festival & Market Days."
            bullets={[
              'Charter Lectern, Charter Book & Border Banner',
              'Claim Key, House Signpost & custom 64×64 Herald skin',
              'Festival Pole, bell chimes & dusk fireworks',
            ]}
            darkMode={darkMode}
            customSkinUrl={customHeraldSkinUrl}
            onOpen={() => onNavigate('charter')}
          />

          <ModDioramaCard3D
            kind="world"
            title="Village World & Weather"
            subtitle="villageworld · Roads, Barnkeepers & Weather"
            summary="Combines the Road & Bridge Planner, Barnkeeper livestock & pet caretakers with a custom 64×64 skin, and Storm Umbrellas with dusk lantern life."
            bullets={[
              "Surveyor's Post upgrades dirt paths & river bridges",
              'Feed Trough workstation → custom Barnkeeper villager',
              'Storm Umbrella, dusk lanterns & campfire shelter',
            ]}
            darkMode={darkMode}
            customSkinUrl={customBarnkeeperSkinUrl}
            onOpen={() => onNavigate('world')}
          />

          <ModDioramaCard3D
            kind="watch"
            title="Village Watch & Hearth"
            subtitle="villagewatch · Guards, Tavern & Market"
            summary="Adds Watch Captain patrols with a Guard Post & Training Dummy, a cozy Tavern Innkeeper with Hearth Stew & bubbling kettle, and a covered Notice Board."
            bullets={[
              'Guard Post & Hearth Kettle POI workstations',
              'Custom 64×64 Watch Captain & Innkeeper skins',
              'Brass Watch Horn, Hearth Stew & bounty board',
            ]}
            darkMode={darkMode}
            customSkinUrl={customCaptainSkinUrl}
            customSecondarySkinUrl={customInnkeeperSkinUrl}
            onOpen={() => onNavigate('watch')}
          />

          <ModDioramaCard3D
            kind="builderkit"
            title="Builder's Field Kit"
            subtitle="builderkit · Measure, Chalk & Lights"
            summary="Symmetry Wand hologram guides, Tape Measure block distance ruler, glowing cave chalk markers, Moss & Copper weathering brush, Torch Launcher, and stackable Lantern Poles."
            bullets={[
              'Symmetry X/Z/XZ/Circle guides & scaffold ladders',
              'Mossify, weather copper, or scrub stone clean',
              'Torch Launcher & one-click stackable streetlamps',
            ]}
            darkMode={darkMode}
            onOpen={() => onNavigate('builderkit')}
          />

          <ModDioramaCard3D
            kind="trailkit"
            title="Trail & Camp Kit"
            subtitle="trailkit · Tools, Sorting & Picnics"
            summary="Toolbelt quick-swap pouch with low-durability pickaxe guard, bottom-up Timber Saw & Leaf Rake, Pocket Satchel magnet ring & Deposit Lectern, plus cozy campfire picnics."
            bullets={[
              'Auto-saves pickaxes before they break',
              'Timber Saw fells trees & replants saplings',
              'Magnet quick-stash & starry-night picnic bonuses',
            ]}
            darkMode={darkMode}
            onOpen={() => onNavigate('trailkit')}
          />
        </div>
      </section>
    </div>
  );
}
