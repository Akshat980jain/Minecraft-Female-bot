import { useMemo, useState } from 'react';
import { Heart, RefreshCw, RotateCcw, Save, Users } from 'lucide-react';
import type { ModConfig, SimulatedVillager, VillagerGender } from '../types/mod';
import {
  computeSimulationStats,
  formatVillagerDisplayName,
  simulateBreedingPair,
  simulateSaveAndReload,
  spawnVillagerBatch,
  VILLAGER_BIOMES,
} from '../utils/simulator';

interface SimulatorViewProps {
  config: ModConfig;
  onUpdateConfig: (patch: Partial<ModConfig>) => void;
}

export function SimulatorView({ config, onUpdateConfig }: SimulatorViewProps) {
  const [seedCounter, setSeedCounter] = useState(1042);
  const [villagers, setVillagers] = useState<SimulatedVillager[]>(() =>
    spawnVillagerBatch(20, config, 0, 1001),
  );
  const [filterGender, setFilterGender] = useState<'ALL' | 'MALE' | 'FEMALE' | 'MISMATCH'>('ALL');
  const [simulateReloadBug, setSimulateReloadBug] = useState(false);
  const [lastActionMsg, setLastActionMsg] = useState<string>(
    'Initial 20 villagers spawned with deterministic seed.',
  );

  // Breeding pair tester state
  const [parentAGender, setParentAGender] = useState<VillagerGender>('FEMALE');
  const [parentBGender, setParentBGender] = useState<VillagerGender>('MALE');
  const [parentBiome, setParentBiome] = useState<string>(VILLAGER_BIOMES[0]);
  const [breedingFeedback, setBreedingFeedback] = useState<{
    allowed: boolean;
    message: string;
  } | null>(null);

  // Reflect live symbol/nametag/custom-name/surname config updates on existing roster names
  const displayVillagers = useMemo(() => {
    return villagers.map((v) => ({
      ...v,
      displayName: formatVillagerDisplayName(
        v.isBaby ? 'Baby Villager' : v.profession,
        v.gender,
        config,
        v.firstName,
        v.lastName,
      ),
    }));
  }, [villagers, config]);

  const stats = useMemo(
    () => computeSimulationStats(displayVillagers, config.femaleChance),
    [displayVillagers, config.femaleChance],
  );

  const filtered = useMemo(() => {
    if (filterGender === 'MALE') return displayVillagers.filter((v) => v.gender === 'MALE');
    if (filterGender === 'FEMALE') return displayVillagers.filter((v) => v.gender === 'FEMALE');
    if (filterGender === 'MISMATCH') return displayVillagers.filter((v) => !v.persistedOk);
    return displayVillagers;
  }, [displayVillagers, filterGender]);

  const handleSpawn = (count: number) => {
    const nextSeed = seedCounter + count * 17;
    setSeedCounter(nextSeed);
    const batch = spawnVillagerBatch(count, config, villagers.length, nextSeed);
    setVillagers((prev) => [...batch, ...prev]);
    setLastActionMsg(`Spawned ${count} new villagers (${config.femaleChance}% female target).`);
  };

  const handleSaveReload = () => {
    const nextSeed = seedCounter + 99;
    setSeedCounter(nextSeed);
    const reloaded = simulateSaveAndReload(villagers, config, nextSeed, simulateReloadBug);
    setVillagers(reloaded);
    const mismatchCount = reloaded.filter((v) => !v.persistedOk).length;
    setLastActionMsg(
      simulateReloadBug
        ? `Reloaded with bug mode enabled: ${mismatchCount} of ${reloaded.length} villagers flipped gender!`
        : `World saved via ValueOutput and reloaded via ValueInput: 0 mismatches across ${reloaded.length} villagers.`,
    );
  };

  const handleTestBreeding = () => {
    const nextSeed = seedCounter + 53;
    setSeedCounter(nextSeed);
    const result = simulateBreedingPair(
      { gender: parentAGender, biome: parentBiome, firstName: 'Parent A' },
      { gender: parentBGender, biome: parentBiome, firstName: 'Parent B' },
      config,
      villagers.length,
      nextSeed,
    );
    setBreedingFeedback({ allowed: result.allowed, message: result.reason });
    if (result.baby) {
      const additions = result.twin ? [result.twin, result.baby] : [result.baby];
      setVillagers((prev) => [...additions, ...prev]);
      setLastActionMsg(result.reason);
    }
  };

  const handleClear = () => {
    setVillagers([]);
    setBreedingFeedback(null);
    setLastActionMsg('World cleared. Spawn a batch to run distribution & NBT persistence tests.');
  };

  const latest = displayVillagers[0];
  const sampleProfession = latest
    ? latest.isBaby
      ? 'none'
      : latest.profession.toLowerCase().replace(/[^a-z]/g, '') || 'none'
    : 'none';
  const sampleSnbt = latest
    ? `{UUID: "${latest.uuid}", VillagerData: {profession: "minecraft:${sampleProfession}", type: "minecraft:${latest.biome.toLowerCase()}"}, ${config.nbtKey || 'Gender'}: ${latest.genderCode}${config.enableCustomNames ? `, ${config.nbtKey || 'Gender'}Name: "${latest.firstName}"` : ''}${config.enableSurnames && latest.lastName ? `, ${config.nbtKey || 'Gender'}Surname: "${latest.lastName}"` : ''}}`
    : `{}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Spawn, Breeding &amp; Persistence Simulator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Verify spawn distribution, realistic names, biome robes, breeding rules, and ValueOutput / ValueInput NBT persistence.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSpawn(10)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" /> Spawn 10
          </button>
          <button
            type="button"
            onClick={() => handleSpawn(50)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 text-white whitespace-nowrap cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" /> Spawn 50
          </button>
          <button
            type="button"
            onClick={handleSaveReload}
            disabled={villagers.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save &amp; Reload World
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Controls + Live Distribution Metrics */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-2">
            <label className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
              <span>Target Female Spawn Weight</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {config.femaleChance}% F / {100 - config.femaleChance}% M
              </span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={config.femaleChance}
              onChange={(e) => onUpdateConfig({ femaleChance: Number(e.target.value) })}
              className="w-full accent-pine-700 cursor-pointer"
            />
            <div className="flex flex-col gap-1.5 pt-1 text-xs text-slate-600 dark:text-slate-400">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateReloadBug}
                  onChange={(e) => setSimulateReloadBug(e.target.checked)}
                  className="rounded border-slate-300 accent-red-600"
                />
                <span>Simulate bug: re-randomize gender on load (skipping NBT)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enableCustomNames}
                  onChange={(e) => onUpdateConfig({ enableCustomNames: e.target.checked })}
                  className="rounded border-slate-300 accent-pine-700"
                />
                <span>Show realistic male &amp; female villager first names</span>
              </label>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Total Villagers</div>
                <div
                  className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  data-testid="sim-total"
                >
                  {stats.total}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Male ({config.maleSymbol})</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {stats.maleCount}{' '}
                  <span className="text-xs font-normal text-slate-500">({stats.malePct}%)</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Female ({config.femaleSymbol})</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-pine-700 dark:text-emerald-400">
                  {stats.femaleCount}{' '}
                  <span className="text-xs font-normal text-slate-500">({stats.femalePct}%)</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Reload Mismatches</div>
                <div
                  className={`text-xl font-semibold font-mono tabular-nums ${
                    stats.mismatches > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-pine-700 dark:text-emerald-400'
                  }`}
                  data-testid="sim-mismatches"
                >
                  {stats.mismatches}
                </div>
              </div>
            </div>

            {/* Split Ratio Bar */}
            <div className="h-3 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 flex">
              <div
                className="h-full bg-slate-600 dark:bg-slate-400 transition-all duration-200"
                style={{ width: `${stats.malePct}%` }}
                title={`Male: ${stats.malePct}%`}
              />
              <div
                className="h-full bg-pine-700 dark:bg-emerald-500 transition-all duration-200"
                style={{ width: `${stats.femalePct}%` }}
                title={`Female: ${stats.femalePct}%`}
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>{lastActionMsg}</span>
            </div>
          </div>
        </div>

        {/* Sample SNBT preview */}
        {displayVillagers.length > 0 && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              Sample serialized entity NBT (latest villager)
            </div>
            <code className="block px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-slate-200 overflow-x-auto">
              {sampleSnbt}
            </code>
          </div>
        )}
      </div>

      {/* Breeding Pair Tester */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500" />
              Breeding Pair Tester
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Simulates <code className="font-mono">VillagerGenderBreeding.canPairBreed</code> and gender-aware baby spawning.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={config.enableGenderedBreeding}
              onChange={(e) => onUpdateConfig({ enableGenderedBreeding: e.target.checked })}
              className="rounded border-slate-300 accent-pine-700 cursor-pointer"
            />
            <span>Require male + female pair</span>
          </label>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block">Parent A</span>
            <select
              value={parentAGender}
              onChange={(e) => setParentAGender(e.target.value as VillagerGender)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <option value="FEMALE">Female ({config.femaleSymbol})</option>
              <option value="MALE">Male ({config.maleSymbol})</option>
            </select>
          </label>

          <span className="text-xs text-slate-400 pb-2">+</span>

          <label className="space-y-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block">Parent B</span>
            <select
              value={parentBGender}
              onChange={(e) => setParentBGender(e.target.value as VillagerGender)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <option value="MALE">Male ({config.maleSymbol})</option>
              <option value="FEMALE">Female ({config.femaleSymbol})</option>
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block">Village Biome</span>
            <select
              value={parentBiome}
              onChange={(e) => setParentBiome(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {VILLAGER_BIOMES.map((biome) => (
                <option key={biome} value={biome}>
                  {biome}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleTestBreeding}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 text-white cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5" /> Test Breeding
          </button>
        </div>

        {breedingFeedback && (
          <div
            className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium ${
              breedingFeedback.allowed
                ? 'bg-pine-50 dark:bg-emerald-950/30 border-pine-300 dark:border-emerald-800 text-pine-900 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-900 text-red-800 dark:text-red-300'
            }`}
          >
            {breedingFeedback.message}
          </div>
        )}
      </div>

      {/* Filter Tabs & Villager Roster Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800">
            {(
              [
                { id: 'ALL', label: `All (${stats.total})` },
                { id: 'MALE', label: `Male (${stats.maleCount})` },
                { id: 'FEMALE', label: `Female (${stats.femaleCount})` },
                { id: 'MISMATCH', label: `Flipped (${stats.mismatches})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterGender(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterGender === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Showing {filtered.length} of {stats.total} entities
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No villagers match this filter
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Spawn a new batch or switch back to All to inspect the roster.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">Nametag Preview</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Biome Robe</th>
                  <th className="py-2.5 px-4">UUID</th>
                  <th className="py-2.5 px-4 text-right">Saved NBT</th>
                  <th className="py-2.5 px-4 text-right">Loaded NBT</th>
                  <th className="py-2.5 px-4 text-right">Persistence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.slice(0, 60).map((v) => (
                  <tr
                    key={v.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2 px-4 font-mono text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          config.enableColoredNametags
                            ? v.gender === 'FEMALE'
                              ? 'text-pink-600 dark:text-pink-300'
                              : 'text-sky-600 dark:text-sky-300'
                            : 'text-slate-900 dark:text-slate-100'
                        }
                      >
                        {v.displayName}
                      </span>
                      {v.isBaby ? (
                        <span className="ml-2 text-[11px] font-sans text-pine-700 dark:text-emerald-400">
                          {v.isTwin ? 'Twin' : 'Baby'}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {v.profession}
                    </td>
                    <td className="py-2 px-4 text-xs text-slate-600 dark:text-slate-400 font-mono">
                      {v.gender === 'FEMALE' && config.enableBiomeTextureSwitching && config.includeBiomeVariants
                        ? `${v.biome.toLowerCase()}.png`
                        : v.biome}
                    </td>
                    <td className="py-2 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {v.uuid.slice(0, 13)}…
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {config.nbtKey}:{v.savedGenderCode}
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {config.nbtKey}:{v.loadedGenderCode}
                    </td>
                    <td
                      className={`py-2 px-4 text-right text-xs font-medium whitespace-nowrap ${
                        v.persistedOk
                          ? 'text-pine-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {v.persistedOk ? 'Verified' : 'Flipped'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
