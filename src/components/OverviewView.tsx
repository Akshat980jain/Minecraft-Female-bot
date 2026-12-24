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
  darkMode: boolean;
}

export function OverviewView({
  config,
  onNavigate,
  onOpenBuilder,
  customTextureUrl,
  darkMode,
}: OverviewViewProps) {
  return (
    <div className="space-y-10">
      {/* Full-width interactive golden-hour Minecraft voxel village combining all 3 genuine mods */}
      <HeroVillage3D
        darkMode={darkMode}
        renderStrategy={config.renderStrategy}
        skinPalette={config.skinPalette}
        customTextureUrl={customTextureUrl}
        onSelectMod={(mod) => {
          if (mod === 'studio') onNavigate('inspector');
          else if (mod === 'golem') onNavigate('golem');
          else onOpenBuilder('overview');
        }}
      />

      {/* Only the 3 genuine standalone Fabric mods — live Three.js diorama cards with name below */}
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
            MC {config.minecraftVersion} · Fabric {config.fabricLoaderVersion}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          <ModDioramaCard3D
            kind="villager"
            title="Villager Gender"
            subtitle="villagergender · Male & Female Variants"
            summary="Gives every village male and female villagers with persistent gender NBT, custom biome robes, names, voice pitch, and family-aware breeding."
            bullets={[
              '50/50 gender split saved across world reloads',
              '64×64 female texture auto-converted to vanilla UV',
              'Gendered names, surnames, voice pitch & breeding',
            ]}
            darkMode={darkMode}
            renderStrategy={config.renderStrategy}
            skinPalette={config.skinPalette}
            customTextureUrl={customTextureUrl}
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
        </div>
      </section>
    </div>
  );
}
