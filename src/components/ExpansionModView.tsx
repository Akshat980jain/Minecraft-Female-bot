import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  FileCode2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  CHARTER_TIERS,
  WATCH_SHIFTS,
  evaluateCharterTier,
  evaluateWatchShift,
  type CharterModConfig,
  type WatchModConfig,
  type WatchShiftId,
  type WorldModConfig,
} from '../types/expansionMods';
import { generateCharterModFiles } from '../utils/charterModGenerator';
import { generateWatchModFiles } from '../utils/watchModGenerator';
import { generateWorldModFiles } from '../utils/worldModGenerator';
import {
  BARNKEEPER_SKIN_URL,
  HERALD_SKIN_URL,
  INNKEEPER_SKIN_URL,
  WATCH_CAPTAIN_SKIN_URL,
} from './HeroVillage3D';
import { ModSpaceHeader } from './ModSpaceHeader';
import { SubTabBar } from './SubTabBar';
import { WorkstationInspector3D } from './WorkstationInspector3D';

type ExpansionSubTab = 'overview' | 'workstations' | 'skins' | 'simulator' | 'code';

interface CharterModViewProps {
  config: CharterModConfig;
  onUpdateConfig: (patch: Partial<CharterModConfig>) => void;
  onOpenZipPreview: () => void;
  onExportZip: () => void;
  isExporting: boolean;
  customSkinUrl?: string | null;
  onCustomSkinChange?: (url: string | null) => void;
  darkMode?: boolean;
}

export function CharterModView({
  config,
  onUpdateConfig,
  onOpenZipPreview,
  onExportZip,
  isExporting,
  customSkinUrl,
  onCustomSkinChange,
  darkMode = false,
}: CharterModViewProps) {
  const [subTab, setSubTab] = useState<ExpansionSubTab>('overview');
  const [simPop, setSimPop] = useState(10);
  const [simBeds, setSimBeds] = useState(12);
  const [selectedPath, setSelectedPath] = useState<string>('src/main/java/com/example/villagecharter/VillageCharterMod.java');
  const [copied, setCopied] = useState(false);

  const files = useMemo(() => generateCharterModFiles(config), [config]);
  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];
  const tier = evaluateCharterTier(simPop, simBeds);
  const borderRadius = Math.min(config.maxBorderRadius, config.baseBorderRadius + tier.radiusBonus);

  const copyCode = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="charter"
        title="Village Charter & Life"
        subtitle="Combines Village Charter & Town Hall (Hamlet → City tiers, borders & perks), Villager Homes & Furniture (claimed doors & nameplates), and Festival & Market Days."
        metadata={`${config.modId} · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · Herald + 7 Blocks/Items`}
        actions={
          <>
            <button
              type="button"
              onClick={onOpenZipPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              Preview ZIP
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={onExportZip}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#24527a] hover:bg-[#1c4161] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Building ZIP…' : 'Download Charter ZIP'}
            </button>
          </>
        }
      />

      <SubTabBar
        ariaLabel="Village Charter & Life tools"
        tabs={[
          { id: 'overview', label: 'Features & Config' },
          { id: 'workstations', label: '3D Workstations' },
          { id: 'skins', label: 'Custom Skin' },
          { id: 'simulator', label: 'Town Tier Simulator' },
          { id: 'code', label: `Code & Assets (${files.length})` },
        ]}
        activeId={subTab}
        onChange={(id) => setSubTab(id as ExpansionSubTab)}
        metadata={`Standalone · Java ${config.javaTarget} · Loom ${config.loomVersion}`}
      />

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <ToggleCard
            icon={<Sparkles className="w-4 h-4 text-[#24527a] dark:text-[#86bce8]" />}
            title="Town Hall & Borders"
            subtitle="Charter Lectern, Charter Book & Border Banner"
            items={[
              { label: 'Territory border pulses', checked: config.enableTerritoryBorders, onChange: (v) => onUpdateConfig({ enableTerritoryBorders: v }) },
              { label: 'Unlockable town tier perks', checked: config.enableTownPerks, onChange: (v) => onUpdateConfig({ enableTownPerks: v }) },
            ]}
            slider={{
              label: 'Base border radius',
              value: config.baseBorderRadius,
              min: 16,
              max: 64,
              unit: 'm',
              onChange: (v) => onUpdateConfig({ baseBorderRadius: v }),
            }}
          />

          <ToggleCard
            icon={<SlidersHorizontal className="w-4 h-4 text-[#24527a] dark:text-[#86bce8]" />}
            title="Homes & Furniture"
            subtitle="House Signpost, Claim Key & Oak Hall Table"
            items={[
              { label: 'Family door claiming', checked: config.enableFamilyHomeClaims, onChange: (v) => onUpdateConfig({ enableFamilyHomeClaims: v }) },
              { label: 'Household nameplates', checked: config.enableDoorNameplates, onChange: (v) => onUpdateConfig({ enableDoorNameplates: v }) },
              { label: 'Craftable oak furniture', checked: config.enableOakFurniture, onChange: (v) => onUpdateConfig({ enableOakFurniture: v }) },
            ]}
          />

          <ToggleCard
            icon={<Sparkles className="w-4 h-4 text-amber-gold" />}
            title="Festival & Market Days"
            subtitle="Festival Pole, bell chimes & dusk fireworks"
            items={[
              { label: 'Scheduled festival days', checked: config.enableFestivalDays, onChange: (v) => onUpdateConfig({ enableFestivalDays: v }) },
              { label: 'Celebratory dusk fireworks', checked: config.enableFestivalFireworks, onChange: (v) => onUpdateConfig({ enableFestivalFireworks: v }) },
              { label: 'Market trade perks', checked: config.enableMarketDiscounts, onChange: (v) => onUpdateConfig({ enableMarketDiscounts: v }) },
            ]}
            slider={{
              label: 'Festival interval',
              value: config.festivalIntervalDays,
              min: 1,
              max: 14,
              unit: ' days',
              onChange: (v) => onUpdateConfig({ festivalIntervalDays: v }),
            }}
          />
        </div>
      )}

      {subTab === 'workstations' && (
        <WorkstationInspector3D mod="charter" modId={config.modId} accentHex="#24527a" darkMode={darkMode} />
      )}

      {subTab === 'skins' && (
        <SkinStudioCard
          title="Town Herald Custom Skin"
          filename="charter_herald.png"
          defaultUrl={HERALD_SKIN_URL}
          customSkinUrl={customSkinUrl ?? null}
          onCustomSkinChange={onCustomSkinChange}
          accentHex="#24527a"
          description="Custom 64×64 Minecraft Villager UV skin featuring a royal slate coat, crimson sash, gold trim, feathered civic beret overlay, and brass buckle boots. Updates both the Home Village 3D diorama and exported mod ZIP."
          assetPath={`assets/${config.modId}/textures/entity/charter_herald.png`}
          palette={[
            { label: 'Slate Coat', color: '#24527a' },
            { label: 'Gold Trim', color: '#d4a33b' },
            { label: 'Crimson Sash', color: '#9f2f3c' },
            { label: 'Cream Collar', color: '#efe6d0' },
          ]}
        />
      )}

      {subTab === 'simulator' && (
        <section className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-morning-ink dark:text-dusk-ink">
                Live Town Tier & Border Simulator
              </h2>
              <p className="text-sm text-morning-sub dark:text-dusk-sub">
                Preview how population and claimed beds advance your village from Hamlet to City.
              </p>
            </div>
            <div className="px-4 py-2 rounded-xl border border-[#b7cce0] dark:border-[#324a66] bg-[#ebf1f7] dark:bg-[#192432] text-right">
              <div className="text-[11px] font-mono text-[#24527a] dark:text-[#86bce8]">ACTIVE TIER</div>
              <div className="text-lg font-bold text-morning-ink dark:text-dusk-ink">
                {tier.label} · {borderRadius}m border
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-medium">Village Population</span>
                <span className="font-mono text-xs text-morning-sub dark:text-dusk-sub">{simPop} villagers</span>
              </div>
              <input
                type="range"
                min={1}
                max={35}
                value={simPop}
                onChange={(e) => setSimPop(Number(e.target.value))}
                className="w-full accent-[#24527a]"
              />
            </label>
            <label className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-medium">Claimed Beds</span>
                <span className="font-mono text-xs text-morning-sub dark:text-dusk-sub">{simBeds} beds</span>
              </div>
              <input
                type="range"
                min={1}
                max={35}
                value={simBeds}
                onChange={(e) => setSimBeds(Number(e.target.value))}
                className="w-full accent-[#24527a]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CHARTER_TIERS.map((t) => {
              const unlocked = simPop >= t.minPopulation && simBeds >= t.minBeds;
              return (
                <div
                  key={t.id}
                  className={`rounded-xl border p-4 space-y-1 transition-colors ${
                    unlocked
                      ? 'border-[#24527a] dark:border-[#86bce8] bg-[#ebf1f7]/70 dark:bg-[#192432]'
                      : 'border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">{t.label}</span>
                    <span className="font-mono text-[11px]">{t.minPopulation}+ pop</span>
                  </div>
                  <p className="text-xs text-morning-sub dark:text-dusk-sub">{t.perk}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {subTab === 'code' && (
        <CodeBrowser files={files} activeFile={activeFile} onSelect={setSelectedPath} onCopy={copyCode} copied={copied} />
      )}
    </div>
  );
}

interface WorldModViewProps {
  config: WorldModConfig;
  onUpdateConfig: (patch: Partial<WorldModConfig>) => void;
  onOpenZipPreview: () => void;
  onExportZip: () => void;
  isExporting: boolean;
  customSkinUrl?: string | null;
  onCustomSkinChange?: (url: string | null) => void;
  darkMode?: boolean;
}

export function WorldModView({
  config,
  onUpdateConfig,
  onOpenZipPreview,
  onExportZip,
  isExporting,
  customSkinUrl,
  onCustomSkinChange,
  darkMode = false,
}: WorldModViewProps) {
  const [subTab, setSubTab] = useState<ExpansionSubTab>('overview');
  const [weather, setWeather] = useState<'clear' | 'rain' | 'thunder' | 'dusk'>('rain');
  const [selectedPath, setSelectedPath] = useState<string>('src/main/java/com/example/villageworld/VillageWorldMod.java');
  const [copied, setCopied] = useState(false);

  const files = useMemo(() => generateWorldModFiles(config), [config]);
  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const copyCode = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const weatherSummary =
    weather === 'clear'
      ? 'Bright daylight: Barnkeeper herds livestock near Feed Troughs and Surveyor upgrades dirt paths.'
      : weather === 'rain'
        ? 'Rainfall active: Storm Umbrellas grant brisk speed and deflect droplets; villagers huddle by campfires.'
        : weather === 'thunder'
          ? 'Thunderstorm active: Villagers rush toward warm hearths and Road Lanterns stand out along stone roads.'
          : 'Golden dusk: Road Lanterns glow along upgraded paths and named pets settle near claimed homes.';

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="world"
        title="Village World & Weather"
        subtitle="Combines Road & Bridge Planner (cobble roads, bridges & lanterns), Pet & Barnkeeper Villagers (Feed Trough workstation, custom skin & herding), and Dynamic Weather & Seasons Life."
        metadata={`${config.modId} · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · Barnkeeper + 5 Blocks/Items`}
        actions={
          <>
            <button
              type="button"
              onClick={onOpenZipPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              Preview ZIP
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={onExportZip}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1f6f65] hover:bg-[#17574f] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Building ZIP…' : 'Download World ZIP'}
            </button>
          </>
        }
      />

      <SubTabBar
        ariaLabel="Village World & Weather tools"
        tabs={[
          { id: 'overview', label: 'Features & Config' },
          { id: 'workstations', label: '3D Workstations' },
          { id: 'skins', label: 'Custom Skin' },
          { id: 'simulator', label: 'Weather & Road Preview' },
          { id: 'code', label: `Code & Assets (${files.length})` },
        ]}
        activeId={subTab}
        onChange={(id) => setSubTab(id as ExpansionSubTab)}
        metadata={`Standalone · Java ${config.javaTarget} · Loom ${config.loomVersion}`}
      />

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <ToggleCard
            icon={<SlidersHorizontal className="w-4 h-4 text-[#1f6f65] dark:text-[#6fd3c6]" />}
            title="Road & Bridge Planner"
            subtitle="Surveyor's Post, Road Lantern & Signpost"
            items={[
              { label: 'Upgrade dirt paths to stone', checked: config.enableRoadUpgrades, onChange: (v) => onUpdateConfig({ enableRoadUpgrades: v }) },
              { label: 'Span shallow water with bridges', checked: config.enableRiverBridges, onChange: (v) => onUpdateConfig({ enableRiverBridges: v }) },
              { label: 'Place glowing road lanterns', checked: config.enableStreetLanterns, onChange: (v) => onUpdateConfig({ enableStreetLanterns: v }) },
            ]}
            slider={{
              label: 'Lantern spacing',
              value: config.lanternSpacing,
              min: 4,
              max: 12,
              unit: ' blocks',
              onChange: (v) => onUpdateConfig({ lanternSpacing: v }),
            }}
          />

          <ToggleCard
            icon={<Sparkles className="w-4 h-4 text-[#1f6f65] dark:text-[#6fd3c6]" />}
            title="Pet & Barnkeeper"
            subtitle="Feed Trough workstation & custom 64×64 skin"
            items={[
              { label: 'Barnkeeper profession & POI', checked: config.enableBarnkeeperProfession, onChange: (v) => onUpdateConfig({ enableBarnkeeperProfession: v }) },
              { label: 'Herd farm animals to trough', checked: config.enableAnimalHerding, onChange: (v) => onUpdateConfig({ enableAnimalHerding: v }) },
              { label: 'Auto-name village cats & dogs', checked: config.enableNamedVillagePets, onChange: (v) => onUpdateConfig({ enableNamedVillagePets: v }) },
            ]}
            slider={{
              label: 'Herd radius',
              value: config.herdRadius,
              min: 8,
              max: 36,
              unit: 'm',
              onChange: (v) => onUpdateConfig({ herdRadius: v }),
            }}
          />

          <ToggleCard
            icon={<Sparkles className="w-4 h-4 text-amber-gold" />}
            title="Weather & Seasons Life"
            subtitle="Storm Umbrella, dusk glow & campfire shelter"
            items={[
              { label: 'Storm Umbrella speed shelter', checked: config.enableStormUmbrellas, onChange: (v) => onUpdateConfig({ enableStormUmbrellas: v }) },
              { label: 'Dusk lantern ambient glow', checked: config.enableDuskLanterns, onChange: (v) => onUpdateConfig({ enableDuskLanterns: v }) },
              { label: 'Campfire huddling in rain', checked: config.enableFireplaceHuddling, onChange: (v) => onUpdateConfig({ enableFireplaceHuddling: v }) },
            ]}
          />
        </div>
      )}

      {subTab === 'workstations' && (
        <WorkstationInspector3D mod="world" modId={config.modId} accentHex="#1f6f65" darkMode={darkMode} />
      )}

      {subTab === 'skins' && (
        <SkinStudioCard
          title="Barnkeeper Custom Skin"
          filename="barnkeeper.png"
          defaultUrl={BARNKEEPER_SKIN_URL}
          customSkinUrl={customSkinUrl ?? null}
          onCustomSkinChange={onCustomSkinChange}
          accentHex="#1f6f65"
          description="Custom 64×64 Minecraft Villager UV skin featuring a teal caretaker tunic, stitched leather apron, rolled sleeves, woven straw hat crown (paired with the 3D brim), and mud-proof work boots."
          assetPath={`assets/${config.modId}/textures/entity/barnkeeper.png`}
          palette={[
            { label: 'Teal Tunic', color: '#1f6f65' },
            { label: 'Leather Apron', color: '#8b5a34' },
            { label: 'Straw Hat', color: '#d8b45c' },
            { label: 'Linen Shirt', color: '#e6dcc2' },
          ]}
        />
      )}

      {subTab === 'simulator' && (
        <section className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-morning-ink dark:text-dusk-ink">
              Village Weather & Behavior Preview
            </h2>
            <p className="text-sm text-morning-sub dark:text-dusk-sub">
              Switch time and weather conditions to see how Barnkeepers, lamps, and villagers react in-game.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['clear', 'rain', 'thunder', 'dusk'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setWeather(mode)}
                className={`px-4 py-2 rounded-lg border text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  weather === mode
                    ? 'bg-[#1f6f65] border-[#1f6f65] text-white'
                    : 'bg-morning-canvas dark:bg-dusk-canvas border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink hover:border-[#1f6f65]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-[#b2d8d2] dark:border-[#2e524e] bg-[#eaf4f2]/70 dark:bg-[#182927] p-4 text-sm text-morning-ink dark:text-dusk-ink">
            {weatherSummary}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-morning-border dark:border-dusk-border p-3.5 bg-morning-canvas dark:bg-dusk-canvas">
              <div className="font-mono text-morning-sub dark:text-dusk-sub">ROAD PLANNER</div>
              <div className="mt-1 font-semibold">Lanterns every {config.lanternSpacing} blocks</div>
            </div>
            <div className="rounded-xl border border-morning-border dark:border-dusk-border p-3.5 bg-morning-canvas dark:bg-dusk-canvas">
              <div className="font-mono text-morning-sub dark:text-dusk-sub">BARNKEEPER</div>
              <div className="mt-1 font-semibold">Herds animals within {config.herdRadius}m</div>
            </div>
            <div className="rounded-xl border border-morning-border dark:border-dusk-border p-3.5 bg-morning-canvas dark:bg-dusk-canvas">
              <div className="font-mono text-morning-sub dark:text-dusk-sub">WORKSTATION</div>
              <div className="mt-1 font-semibold">Feed Trough → acquirable_job_site</div>
            </div>
          </div>
        </section>
      )}

      {subTab === 'code' && (
        <CodeBrowser files={files} activeFile={activeFile} onSelect={setSelectedPath} onCopy={copyCode} copied={copied} />
      )}
    </div>
  );
}

interface WatchModViewProps {
  config: WatchModConfig;
  onUpdateConfig: (patch: Partial<WatchModConfig>) => void;
  onOpenZipPreview: () => void;
  onExportZip: () => void;
  isExporting: boolean;
  customCaptainSkinUrl?: string | null;
  onCustomCaptainSkinChange?: (url: string | null) => void;
  customInnkeeperSkinUrl?: string | null;
  onCustomInnkeeperSkinChange?: (url: string | null) => void;
  darkMode?: boolean;
}

export function WatchModView({
  config,
  onUpdateConfig,
  onOpenZipPreview,
  onExportZip,
  isExporting,
  customCaptainSkinUrl,
  onCustomCaptainSkinChange,
  customInnkeeperSkinUrl,
  onCustomInnkeeperSkinChange,
  darkMode = false,
}: WatchModViewProps) {
  const [subTab, setSubTab] = useState<ExpansionSubTab>('overview');
  const [shiftId, setShiftId] = useState<WatchShiftId>('patrol');
  const [skinPick, setSkinPick] = useState<'captain' | 'innkeeper'>('captain');
  const [selectedPath, setSelectedPath] = useState<string>('src/main/java/com/example/villagewatch/VillageWatchMod.java');
  const [copied, setCopied] = useState(false);

  const files = useMemo(() => generateWatchModFiles(config), [config]);
  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];
  const shift = evaluateWatchShift(shiftId);

  const copyCode = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="watch"
        title="Village Watch & Hearth"
        subtitle="Combines Village Watch patrols (Guard Post POI, Watch Captain skin, Training Dummy & Watch Horn), Tavern & Hearth (Hearth Kettle POI, Innkeeper skin & warm Hearth Stew), and Market Notice Board."
        metadata={`${config.modId} · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · 2 Skins + 6 Blocks/Items`}
        actions={
          <>
            <button
              type="button"
              onClick={onOpenZipPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              Preview ZIP
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={onExportZip}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#7f2f3c] hover:bg-[#662530] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Building ZIP…' : 'Download Watch ZIP'}
            </button>
          </>
        }
      />

      <SubTabBar
        ariaLabel="Village Watch & Hearth tools"
        tabs={[
          { id: 'overview', label: 'Features & Config' },
          { id: 'workstations', label: '3D Workstations' },
          { id: 'skins', label: 'Custom Skins (2)' },
          { id: 'simulator', label: 'Shift & Tavern Preview' },
          { id: 'code', label: `Code & Assets (${files.length})` },
        ]}
        activeId={subTab}
        onChange={(id) => setSubTab(id as ExpansionSubTab)}
        metadata={`Standalone · Java ${config.javaTarget} · Loom ${config.loomVersion}`}
      />

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <ToggleCard
            icon={<SlidersHorizontal className="w-4 h-4 text-[#7f2f3c] dark:text-[#e68e9c]" />}
            title="Village Watch & Patrols"
            subtitle="Guard Post, Training Dummy & Watch Horn"
            items={[
              { label: 'Watch Captain profession & POI', checked: config.enableGuardProfession, onChange: (v) => onUpdateConfig({ enableGuardProfession: v }) },
              { label: 'Dusk lantern patrols', checked: config.enableDuskPatrols, onChange: (v) => onUpdateConfig({ enableDuskPatrols: v }) },
              { label: 'Watch Horn rally alerts', checked: config.enableRaidHornAlerts, onChange: (v) => onUpdateConfig({ enableRaidHornAlerts: v }) },
              { label: 'Morning dummy sparring', checked: config.enableTrainingSparring, onChange: (v) => onUpdateConfig({ enableTrainingSparring: v }) },
            ]}
            slider={{
              label: 'Patrol radius',
              value: config.patrolRadius,
              min: 12,
              max: 48,
              unit: 'm',
              onChange: (v) => onUpdateConfig({ patrolRadius: v }),
            }}
          />

          <ToggleCard
            icon={<Sparkles className="w-4 h-4 text-[#7f2f3c] dark:text-[#e68e9c]" />}
            title="Tavern & Hearth"
            subtitle="Hearth Kettle POI, Innkeeper & Hearth Stew"
            items={[
              { label: 'Tavern Innkeeper profession', checked: config.enableInnkeeperProfession, onChange: (v) => onUpdateConfig({ enableInnkeeperProfession: v }) },
              { label: 'Warm Hearth Stew buffs', checked: config.enableHearthStewBuffs, onChange: (v) => onUpdateConfig({ enableHearthStewBuffs: v }) },
              { label: 'Evening hearth gatherings', checked: config.enableEveningGatherings, onChange: (v) => onUpdateConfig({ enableEveningGatherings: v }) },
            ]}
            slider={{
              label: 'Stew warmth duration',
              value: config.stewWarmthSeconds,
              min: 30,
              max: 180,
              unit: 's',
              onChange: (v) => onUpdateConfig({ stewWarmthSeconds: v }),
            }}
          />

          <ToggleCard
            icon={<Sparkles className="w-4 h-4 text-amber-gold" />}
            title="Market & Notice Board"
            subtitle="Bounty board, shift rosters & bell chimes"
            items={[
              { label: 'Notice Board shift digest', checked: config.enableNoticeBoardBounties, onChange: (v) => onUpdateConfig({ enableNoticeBoardBounties: v }) },
              { label: 'Market bell chimes', checked: config.enableMarketBellChimes, onChange: (v) => onUpdateConfig({ enableMarketBellChimes: v }) },
              { label: 'Caravan stall restocks', checked: config.enableCaravanRestocks, onChange: (v) => onUpdateConfig({ enableCaravanRestocks: v }) },
            ]}
          />
        </div>
      )}

      {subTab === 'workstations' && (
        <WorkstationInspector3D mod="watch" modId={config.modId} accentHex="#7f2f3c" darkMode={darkMode} />
      )}

      {subTab === 'skins' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSkinPick('captain')}
              className={`px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                skinPick === 'captain'
                  ? 'bg-[#7f2f3c] border-[#7f2f3c] text-white'
                  : 'border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-morning-ink dark:text-dusk-ink'
              }`}
            >
              Watch Captain (watch_captain.png)
            </button>
            <button
              type="button"
              onClick={() => setSkinPick('innkeeper')}
              className={`px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                skinPick === 'innkeeper'
                  ? 'bg-[#7f2f3c] border-[#7f2f3c] text-white'
                  : 'border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-morning-ink dark:text-dusk-ink'
              }`}
            >
              Tavern Innkeeper (innkeeper.png)
            </button>
          </div>

          {skinPick === 'captain' ? (
            <SkinStudioCard
              title="Watch Captain Custom Skin"
              filename="watch_captain.png"
              defaultUrl={WATCH_CAPTAIN_SKIN_URL}
              customSkinUrl={customCaptainSkinUrl ?? null}
              onCustomSkinChange={onCustomCaptainSkinChange}
              accentHex="#7f2f3c"
              description="Custom 64×64 Minecraft Villager UV skin featuring a burgundy surcoat, riveted steel breastplate & pauldrons, feathered iron helm overlay, gold guard cross, and leather sword belt. Syncs live with the Home Village 3D showcase and exported ZIP."
              assetPath={`assets/${config.modId}/textures/entity/watch_captain.png`}
              palette={[
                { label: 'Burgundy Coat', color: '#7f2f3c' },
                { label: 'Steel Plate', color: '#9aa3ae' },
                { label: 'Gold Crest', color: '#e6b23d' },
                { label: 'Leather Belt', color: '#4a2f18' },
              ]}
            />
          ) : (
            <SkinStudioCard
              title="Tavern Innkeeper Custom Skin"
              filename="innkeeper.png"
              defaultUrl={INNKEEPER_SKIN_URL}
              customSkinUrl={customInnkeeperSkinUrl ?? null}
              onCustomSkinChange={onCustomInnkeeperSkinChange}
              accentHex="#a45c2e"
              description="Custom 64×64 Minecraft Villager UV skin featuring a warm hearth-amber vest, crisp cream linen apron with brass ladle ring, burgundy neckerchief, rolled sleeves, rosy cheeks, and woven tavern cap overlay. Syncs live with the Home Village 3D showcase and exported ZIP."
              assetPath={`assets/${config.modId}/textures/entity/innkeeper.png`}
              palette={[
                { label: 'Hearth Vest', color: '#a45c2e' },
                { label: 'Linen Apron', color: '#efe5cc' },
                { label: 'Burgundy Sash', color: '#7f2f3c' },
                { label: 'Brass Ring', color: '#e6b23d' },
              ]}
            />
          )}
        </div>
      )}

      {subTab === 'simulator' && (
        <section className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-morning-ink dark:text-dusk-ink">
                Daily Shift &amp; Tavern Schedule Preview
              </h2>
              <p className="text-sm text-morning-sub dark:text-dusk-sub">
                Switch shifts to preview how Watch Captains and Tavern Innkeepers coordinate across the village square.
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-xl border border-[#e2bec5] dark:border-[#5e2f3a] bg-[#f7ebed] dark:bg-[#2b1a1f] font-mono text-xs text-[#7f2f3c] dark:text-[#e68e9c]">
              {shift.hours}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {WATCH_SHIFTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setShiftId(s.id)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  shiftId === s.id
                    ? 'bg-[#7f2f3c] border-[#7f2f3c] text-white'
                    : 'bg-morning-canvas dark:bg-dusk-canvas border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink hover:border-[#7f2f3c]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-4 space-y-1">
              <div className="font-mono text-[11px] text-[#7f2f3c] dark:text-[#e68e9c]">WATCH CAPTAIN</div>
              <p className="text-morning-ink dark:text-dusk-ink text-xs leading-relaxed">{shift.captainAction}</p>
            </div>
            <div className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-4 space-y-1">
              <div className="font-mono text-[11px] text-[#a45c2e] dark:text-[#e6b27e]">TAVERN INNKEEPER</div>
              <p className="text-morning-ink dark:text-dusk-ink text-xs leading-relaxed">{shift.innkeeperAction}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#e2bec5] dark:border-[#5e2f3a] bg-[#f7ebed]/70 dark:bg-[#2b1a1f]/70 p-3.5 text-xs text-morning-ink dark:text-dusk-ink">
            Atmosphere: {shift.mood} · Patrol radius: {config.patrolRadius}m · Stew warmth: {config.stewWarmthSeconds}s
          </div>
        </section>
      )}

      {subTab === 'code' && (
        <CodeBrowser files={files} activeFile={activeFile} onSelect={setSelectedPath} onCopy={copyCode} copied={copied} />
      )}
    </div>
  );
}

const UV_ZONES = [
  'Head (0,0)',
  'Nose (24,0)',
  'Hat Overlay (32,0)',
  'Legs (0,22)',
  'Body (16,20)',
  'Outer Robe (0,38)',
  'Arms (44,22)',
  'Crossed Arm (40,38)',
];

function SkinStudioCard({
  title,
  filename,
  defaultUrl,
  customSkinUrl,
  onCustomSkinChange,
  accentHex,
  description,
  assetPath,
  palette,
}: {
  title: string;
  filename: string;
  defaultUrl: string;
  customSkinUrl: string | null;
  onCustomSkinChange?: (url: string | null) => void;
  accentHex: string;
  description: string;
  assetPath: string;
  palette: Array<{ label: string; color: string }>;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const activeUrl = customSkinUrl || defaultUrl;

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'image/png' && !file.name.toLowerCase().endsWith('.png')) {
      setStatus({ kind: 'err', text: 'Please select a valid .png skin file (64×64 Villager UV layout).' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onCustomSkinChange?.(reader.result);
        setStatus({ kind: 'ok', text: `Loaded custom skin "${file.name}". Live 3D views and ZIP export updated.` });
      }
    };
    reader.onerror = () => {
      setStatus({ kind: 'err', text: 'Could not read the uploaded PNG file.' });
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = activeUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-3">
        <div
          className="aspect-square w-full max-w-[320px] mx-auto rounded-xl border border-morning-border dark:border-dusk-border overflow-hidden flex items-center justify-center bg-[#f1efe9] dark:bg-[#1e2329]"
          style={{
            backgroundImage:
              'linear-gradient(45deg, rgba(128,128,128,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.12) 75%)',
            backgroundSize: '16px 16px',
            backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
          }}
        >
          <img
            src={activeUrl}
            alt={`${title} 64×64 Villager UV texture`}
            className="w-full h-full object-contain [image-rendering:pixelated]"
          />
        </div>
        <div className="text-center font-mono text-[11px] text-morning-sub dark:text-dusk-sub">
          64×64 PNG · {customSkinUrl ? 'Custom Upload Active' : 'Built-in Custom Skin'}
        </div>
      </div>

      <div className="lg:col-span-7 space-y-5">
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-morning-ink dark:text-dusk-ink">{title}</h2>
          <p className="text-sm text-morning-sub dark:text-dusk-sub leading-relaxed">{description}</p>
          <p className="font-mono text-[11px] text-morning-sub dark:text-dusk-sub break-all">
            {assetPath}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {palette.map((swatch) => (
            <div
              key={swatch.label}
              className="rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-2 flex items-center gap-2"
            >
              <span
                className="w-4 h-4 rounded-sm border border-black/15 shrink-0"
                style={{ backgroundColor: swatch.color }}
              />
              <span className="text-[11px] font-medium truncate text-morning-ink dark:text-dusk-ink">
                {swatch.label}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: accentHex }}
          >
            <Download className="w-3.5 h-3.5" />
            Download {filename}
          </button>

          {onCustomSkinChange && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png"
                onChange={handleUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-xs font-semibold text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Swap Custom PNG
              </button>
              {customSkinUrl && (
                <button
                  type="button"
                  onClick={() => {
                    onCustomSkinChange(null);
                    setStatus({ kind: 'ok', text: 'Restored built-in custom 64×64 skin.' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-morning-border dark:border-dusk-border text-xs font-semibold text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Default
                </button>
              )}
            </>
          )}
        </div>

        {status && (
          <div
            role="status"
            className={`rounded-lg border px-3 py-2 text-xs ${
              status.kind === 'ok'
                ? 'border-emerald-600/40 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                : 'border-red-500/40 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300'
            }`}
          >
            {status.text}
          </div>
        )}

        <div className="space-y-2 pt-2 border-t border-morning-border/60 dark:border-dusk-border/60">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-morning-sub dark:text-dusk-sub">
            Mapped Minecraft Villager UV Zones
          </div>
          <div className="flex flex-wrap gap-1.5">
            {UV_ZONES.map((zone) => (
              <span
                key={zone}
                className="px-2 py-0.5 rounded border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas font-mono text-[10.5px] text-morning-sub dark:text-dusk-sub"
              >
                {zone}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ToggleCard({
  icon,
  title,
  subtitle,
  items,
  slider,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  items: Array<{ label: string; checked: boolean; onChange: (v: boolean) => void }>;
  slider?: { label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void };
}) {
  return (
    <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">{icon}</div>
        <div>
          <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">{title}</h3>
          <p className="text-xs text-morning-sub dark:text-dusk-sub">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-2.5">
        {items.map((item) => (
          <label key={item.label} className="flex items-center justify-between gap-3 text-xs cursor-pointer">
            <span className="text-morning-ink dark:text-dusk-ink">{item.label}</span>
            <input
              type="checkbox"
              checked={item.checked}
              onChange={(e) => item.onChange(e.target.checked)}
              className="w-4 h-4 accent-pine-700 cursor-pointer"
            />
          </label>
        ))}
      </div>
      {slider && (
        <label className="block pt-2 border-t border-morning-border/60 dark:border-dusk-border/60 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-morning-sub dark:text-dusk-sub">{slider.label}</span>
            <span className="font-mono font-semibold text-morning-ink dark:text-dusk-ink">
              {slider.value}
              {slider.unit}
            </span>
          </div>
          <input
            type="range"
            min={slider.min}
            max={slider.max}
            value={slider.value}
            onChange={(e) => slider.onChange(Number(e.target.value))}
            className="w-full accent-pine-700"
          />
        </label>
      )}
    </div>
  );
}

function CodeBrowser({
  files,
  activeFile,
  onSelect,
  onCopy,
  copied,
}: {
  files: Array<{ path: string; name: string; content: string; description: string }>;
  activeFile: { path: string; name: string; content: string; description: string } | undefined;
  onSelect: (path: string) => void;
  onCopy: () => void;
  copied: boolean;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-3 max-h-[520px] overflow-y-auto space-y-1">
        {files.map((file) => {
          const active = file.path === activeFile?.path;
          return (
            <button
              key={file.path}
              type="button"
              onClick={() => onSelect(file.path)}
              className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center gap-2 text-xs transition-colors cursor-pointer ${
                active
                  ? 'bg-morning-muted dark:bg-dusk-muted font-semibold text-morning-ink dark:text-dusk-ink'
                  : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-canvas dark:hover:bg-dusk-canvas'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <span className="truncate font-mono">{file.name}</span>
            </button>
          );
        })}
      </div>
      <div className="lg:col-span-8 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface overflow-hidden flex flex-col max-h-[520px]">
        <div className="px-4 py-2.5 border-b border-morning-border dark:border-dusk-border flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-xs font-semibold truncate text-morning-ink dark:text-dusk-ink">
              {activeFile?.path}
            </div>
            <div className="text-[11px] text-morning-sub dark:text-dusk-sub truncate">
              {activeFile?.description}
            </div>
          </div>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border text-[11px] font-semibold hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre className="flex-1 overflow-auto p-4 text-[11.5px] leading-relaxed font-mono bg-[#181c22] text-[#e5e9f0]">
          <code>{activeFile?.content}</code>
        </pre>
      </div>
    </div>
  );
}
