import { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { BuilderSubTab, ModConfig, StudioTab } from '../types/mod';
import type { GuideChapterId } from '../types/modGuide';
import { HeroVillage3D } from './HeroVillage3D';
import { ModDioramaCard3D } from './ModDioramaCard3D';
import { ModContentsAndUniformsSection } from './ModContentsAndUniformsSection';

interface OverviewViewProps {
  config: ModConfig;
  onNavigate: (tab: StudioTab, focusFile?: string) => void;
  onOpenBuilder: (
    subTab?: BuilderSubTab,
    options?: { blueprintId?: string; openZip?: 'preview' | 'build' },
  ) => void;
  onOpenGuideBook?: (chapterId?: GuideChapterId) => void;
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
  onOpenGuideBook,
  customTextureUrl,
  customBabyMaleUrl,
  customBabyFemaleUrl,
  customHeraldSkinUrl,
  customBarnkeeperSkinUrl,
  customCaptainSkinUrl,
  customInnkeeperSkinUrl,
  darkMode,
}: OverviewViewProps) {
  const [isHeroExpanded, setIsHeroExpanded] = useState(false);

  return (
    <div className="space-y-10">
      {/* Full-width interactive golden-hour Minecraft voxel village combining all 11 standalone mods */}
      <div className="w-[min(100vw-1.5rem,1840px)] sm:w-[min(100vw-2.5rem,1840px)] relative left-1/2 -translate-x-1/2">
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
            else if (mod === 'architect') onNavigate('architect');
            else if (mod === 'charter') onNavigate('charter');
            else if (mod === 'world') onNavigate('world');
            else if (mod === 'watch') onNavigate('watch');
            else if (mod === 'workforce') onNavigate('workforce');
            else if (mod === 'relations') onNavigate('relations');
            else if (mod === 'builderkit') onNavigate('builderkit');
            else if (mod === 'trailkit') onNavigate('trailkit');
            else onOpenBuilder('overview');
          }}
          onExpandedChange={setIsHeroExpanded}
        />
      </div>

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
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0">
            <span className="text-xs font-mono text-morning-sub dark:text-dusk-sub whitespace-nowrap">
              11 mods · MC {config.minecraftVersion} · Fabric {config.fabricLoaderVersion}
            </span>
            {onOpenGuideBook && (
              <button
                type="button"
                onClick={() => onOpenGuideBook('intro')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-pine-700 dark:text-amber-gold hover:underline whitespace-nowrap cursor-pointer"
              >
                <span>Open Guide Book</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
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
            paused={isHeroExpanded}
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
            paused={isHeroExpanded}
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
            paused={isHeroExpanded}
            onOpen={() => onOpenBuilder('overview')}
          />

          <ModDioramaCard3D
            kind="architect"
            title="Grand Architect"
            subtitle="grandarchitect · Keeps, Cathedrals & Megabuilds"
            summary="Builds huge landmarks—castles, cathedrals, bridges, aqueducts, lighthouses, market plazas, and custom JSON blueprints—with phased crews pulling from staged Supply Depot chests."
            bullets={[
              '11 built-in monuments across 4 architectural categories',
              'Validated custom JSON blueprint importer',
              '4-phase crew scheduler & linked Supply Depot chests',
            ]}
            darkMode={darkMode}
            paused={isHeroExpanded}
            onOpen={() => onNavigate('architect')}
          />

          <ModDioramaCard3D
            kind="workforce"
            title="Village Workforce"
            subtitle="villageworkforce · 18 Specialist Guild Jobs"
            summary="Adds 18 specialist villager professions across Engineering, Logistics, Nature, and Defense & Lore—each with its own workstation block, pixel texture, robe overlay, recipe, GUI panel, and 8-page Codex."
            bullets={[
              '18 custom workstations, recipes & worker robe overlays',
              'Dedicated GUI panels for every workstation & villager',
              '8-page Workforce Codex & standalone GitHub .jar CI/CD',
            ]}
            darkMode={darkMode}
            paused={isHeroExpanded}
            onOpen={() => onNavigate('workforce')}
          />

          <ModDioramaCard3D
            kind="relations"
            title="Villager Relations"
            subtitle="villagerrelations · 14 Systems, 6 Hooks & Officiant"
            summary="Adds the custom Officiant profession, 4 civic overlays (Mayor, Elder, Bride, Child), 14 relationship systems, and soft-detects 6 companion mods including Villager Gender, Golem Family, and Builder Villager."
            bullets={[
              'Officiant profession + Mayor, Elder, Bride & Child overlays',
              '6 soft mod hooks: Gender, Golem, Builder, Banker, Tinker & Festival',
              'Registry Board GUI, 16 Double Beds, 18 PNGs & 9 GameTests',
            ]}
            darkMode={darkMode}
            paused={isHeroExpanded}
            onOpen={() => onNavigate('relations')}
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
            paused={isHeroExpanded}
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
            paused={isHeroExpanded}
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
            paused={isHeroExpanded}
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
            paused={isHeroExpanded}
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
            paused={isHeroExpanded}
            onOpen={() => onNavigate('trailkit')}
          />
        </div>
      </section>

      {/* Every villager uniform, workstation, biome robe, alloy golem, and full mod inventory */}
      <ModContentsAndUniformsSection
        onNavigate={onNavigate}
        onOpenBuilder={onOpenBuilder}
        onOpenGuideBook={onOpenGuideBook}
        customTextureUrl={customTextureUrl}
        customBabyMaleUrl={customBabyMaleUrl}
        customBabyFemaleUrl={customBabyFemaleUrl}
        customHeraldSkinUrl={customHeraldSkinUrl}
        customBarnkeeperSkinUrl={customBarnkeeperSkinUrl}
        customCaptainSkinUrl={customCaptainSkinUrl}
        customInnkeeperSkinUrl={customInnkeeperSkinUrl}
      />

      {/* Complete Mod Guide Book launch banner */}
      {onOpenGuideBook && (
        <section
          aria-label="Complete Mod Guide Book"
          className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-6 sm:p-8 flex flex-col gap-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs font-mono text-morning-sub dark:text-dusk-sub tabular-nums">
                12 chapters · 302 exact recipes · job-claiming guides · in-game books
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-morning-ink dark:text-dusk-ink flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-pine-700 dark:text-amber-gold shrink-0" aria-hidden="true" />
                <span>Complete Mod Guide Book</span>
              </h2>
              <p className="text-sm text-morning-sub dark:text-dusk-sub max-w-2xl leading-relaxed">
                Step-by-step villager job claiming guides, exact 3×3 crafting recipes for every job block and item, commands, troubleshooting, and matching in-game books across all 11 standalone mods.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenGuideBook('intro')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-[#1e3a5f] hover:bg-[#162d4b] dark:bg-amber-gold dark:hover:bg-[#ecc46c] dark:text-[#111923] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Open Guide Book</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 border-t border-morning-border/70 dark:border-dusk-border/70 text-xs">
            <span className="font-mono text-[11px] uppercase tracking-wider text-morning-sub dark:text-dusk-sub">
              Quick Chapters:
            </span>
            <button
              type="button"
              onClick={() => onOpenGuideBook('intro')}
              className="font-semibold text-morning-ink dark:text-dusk-ink hover:text-pine-700 dark:hover:text-amber-gold transition-colors cursor-pointer"
            >
              How Jobs Work
            </button>
            <button
              type="button"
              onClick={() => onOpenGuideBook('villageworkforce')}
              className="font-semibold text-morning-ink dark:text-dusk-ink hover:text-pine-700 dark:hover:text-amber-gold transition-colors cursor-pointer"
            >
              Workforce (18 Jobs)
            </button>
            <button
              type="button"
              onClick={() => onOpenGuideBook('villagerrelations')}
              className="font-semibold text-morning-ink dark:text-dusk-ink hover:text-pine-700 dark:hover:text-amber-gold transition-colors cursor-pointer"
            >
              Relations &amp; Double Beds
            </button>
            <button
              type="button"
              onClick={() => onOpenGuideBook('grandarchitect')}
              className="font-semibold text-morning-ink dark:text-dusk-ink hover:text-pine-700 dark:hover:text-amber-gold transition-colors cursor-pointer"
            >
              Grand Architect
            </button>
            <button
              type="button"
              onClick={() => onOpenGuideBook('builder_villager')}
              className="font-semibold text-morning-ink dark:text-dusk-ink hover:text-pine-700 dark:hover:text-amber-gold transition-colors cursor-pointer"
            >
              Builder Villager
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
