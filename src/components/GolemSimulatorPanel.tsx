import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Flower2,
  Hammer,
  Heart,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  BuildReservation,
  CardinalDirection,
  GolemModConfig,
  SimulatedGolem,
} from '../types/golemMod';
import {
  BUILDER_BLUEPRINTS,
  GOLEM_TEXTURE_URLS,
  WORKER_TIER_COUNTS,
} from '../utils/golemConfigDefaults';
import {
  canGolemsBreed,
  canStartBuildOrder,
  createSeedGolems,
  getCappedChecklistEntry,
  validateBuildLocation,
} from '../utils/golemSimulator';

interface GolemSimulatorPanelProps {
  config: GolemModConfig;
}

const DIRECTIONS: CardinalDirection[] = ['NORTH', 'EAST', 'SOUTH', 'WEST'];

const INITIAL_RESERVATIONS: BuildReservation[] = [
  {
    id: 'res-existing',
    blueprintId: 'small_house',
    blueprintName: 'Existing Cottage',
    owner: 'Alex',
    minX: 14,
    minZ: 2,
    maxX: 20,
    maxZ: 6,
    direction: 'NORTH',
  },
];

export function GolemSimulatorPanel({ config }: GolemSimulatorPanelProps) {
  // Part A: Golem Family & Poppy Breeding
  const [golems, setGolems] = useState<SimulatedGolem[]>(() => createSeedGolems());
  const [ironLedger, setIronLedger] = useState(48);
  const [selectedAId, setSelectedAId] = useState<string>('g-1');
  const [selectedBId, setSelectedBId] = useState<string>('g-2');
  const [breedStatus, setBreedStatus] = useState<string>(
    'Offer a poppy to one Male and one Female adult golem, then pair them.',
  );

  const selectedA = golems.find((g) => g.id === selectedAId) ?? golems[0];
  const selectedB = golems.find((g) => g.id === selectedBId) ?? golems[1];

  const handleTogglePoppy = (id: string) => {
    setGolems((prev) =>
      prev.map((g) => (g.id === id ? { ...g, hasPoppy: !g.hasPoppy } : g)),
    );
  };

  const handleAttemptBreed = () => {
    const check = canGolemsBreed({
      a: selectedA,
      b: selectedB,
      avoidInbreeding: config.enableInbreedingPrevention,
      ironCost: config.ironCostPerBirth,
      ironInLedger: ironLedger,
      useIronEconomy: config.enableVillageIronEconomy,
    });
    if (!check.allowed) {
      setBreedStatus(check.reason);
      return;
    }
    const mother = selectedA.gender === 'FEMALE' ? selectedA : selectedB;
    setGolems((prev) =>
      prev.map((g) => {
        if (g.id === mother.id) {
          return {
            ...g,
            hasPoppy: false,
            pregnantTicksRemaining: config.pregnancyDurationTicks,
          };
        }
        if (g.id === selectedA.id || g.id === selectedB.id) {
          return { ...g, hasPoppy: false };
        }
        return g;
      }),
    );
    if (config.enableVillageIronEconomy) {
      setIronLedger((v) => Math.max(0, v - config.ironCostPerBirth));
    }
    setBreedStatus(
      `${mother.name} is now pregnant (${config.pregnancyDurationTicks} ticks / ${Math.round(config.pregnancyDurationTicks / 20)}s). Advance time to birth a baby golem.`,
    );
  };

  const handleCompleteBirths = () => {
    const pregnant = golems.filter((g) => g.pregnantTicksRemaining > 0);
    if (pregnant.length === 0) {
      setBreedStatus('No golems are currently pregnant.');
      return;
    }
    const babies: SimulatedGolem[] = pregnant.map((mother, idx) => ({
      id: `g-baby-${Date.now()}-${idx}`,
      name: idx % 2 === 0 ? `Pip ${golems.length + idx + 1}` : `Sprout ${golems.length + idx + 1}`,
      gender: (golems.length + idx) % 2 === 0 ? 'FEMALE' : 'MALE',
      stage: 'BABY',
      familyId: mother.familyId,
      familyTint: mother.familyTint,
      mutationTrait: config.enableRareMutations && (golems.length + idx) % 3 === 0 ? 'Golden Rivets' : null,
      parentAId: mother.id,
      parentBId: selectedA.id === mother.id ? selectedB.id : selectedA.id,
      hasPoppy: false,
      pregnantTicksRemaining: 0,
      ageTicks: 0,
      maxHealth: config.enableBabyVulnerability ? 45 : 100,
    }));
    setGolems((prev) => [
      ...prev.map((g) => ({ ...g, pregnantTicksRemaining: 0 })),
      ...babies,
    ]);
    setBreedStatus(
      `Birth complete! Welcomed ${babies.map((b) => b.name).join(', ')} into the ${pregnant[0].familyId} family.`,
    );
  };

  const handleFeedIronToBaby = (id: string) => {
    if (ironLedger <= 0) {
      setBreedStatus('Shared ledger has 0 iron ingots left.');
      return;
    }
    setIronLedger((v) => v - 1);
    setGolems((prev) =>
      prev.map((g) => {
        if (g.id !== id || g.stage !== 'BABY') return g;
        const nextAge = g.ageTicks + 6000;
        const grown = nextAge >= config.growthDurationTicks;
        return {
          ...g,
          ageTicks: nextAge,
          stage: grown ? 'ADULT' : 'BABY',
          maxHealth: grown ? 100 : g.maxHealth,
        };
      }),
    );
    setBreedStatus('Fed 1 iron ingot from ledger to accelerate baby growth.');
  };

  const villageReady = golems.length >= config.golemVillageThreshold;

  // Part B: Builder Villager Unified Order GUI Sandbox (§3.3)
  const [blueprintId, setBlueprintId] = useState(BUILDER_BLUEPRINTS[0].id);
  const [targetX, setTargetX] = useState(4);
  const [targetZ, setTargetZ] = useState(4);
  const [direction, setDirection] = useState<CardinalDirection>('NORTH');
  const [isCreative, setIsCreative] = useState(false);
  const [lockedByOther, setLockedByOther] = useState(false);
  const [reservations, setReservations] = useState<BuildReservation[]>(INITIAL_RESERVATIONS);
  const [checkedLocation, setCheckedLocation] = useState(false);
  const [deposited, setDeposited] = useState<Record<string, number>>({});
  const [builderMessage, setBuilderMessage] = useState<string>(
    'Step 1: Pick a blueprint, set X/Z + direction, then click Check Location.',
  );

  const activeBlueprint =
    BUILDER_BLUEPRINTS.find((bp) => bp.id === blueprintId) ?? BUILDER_BLUEPRINTS[0];

  const locationCheck = useMemo(
    () =>
      validateBuildLocation({
        blueprint: activeBlueprint,
        targetX,
        targetZ,
        builderX: 0,
        builderZ: 0,
        direction,
        maxRange: config.maxBuildRange,
        reservations,
      }),
    [activeBlueprint, targetX, targetZ, direction, config.maxBuildRange, reservations],
  );

  const checklistRows = activeBlueprint.materials.map((mat) => ({
    ...mat,
    ...getCappedChecklistEntry(deposited[mat.itemId] ?? 0, mat.required),
  }));
  const allMaterialsMet = checklistRows.every((r) => r.met);

  const canStart = canStartBuildOrder({
    locationValid: checkedLocation && locationCheck.valid,
    isCreative,
    checklistAllMet: allMaterialsMet,
    lockedByOtherPlayer: lockedByOther,
  });

  const handleUseMyPosition = () => {
    setTargetX(2);
    setTargetZ(6);
    setCheckedLocation(false);
    setBuilderMessage('Filled player coordinates (2, 6). Click Check Location to validate.');
  };

  const handleCheckLocation = () => {
    setCheckedLocation(true);
    setBuilderMessage(locationCheck.reason);
  };

  const handleFillAllMaterials = (overDeposit = false) => {
    const next: Record<string, number> = {};
    for (const mat of activeBlueprint.materials) {
      next[mat.itemId] = overDeposit ? mat.required + 25 : mat.required;
    }
    setDeposited(next);
    setBuilderMessage(
      overDeposit
        ? 'Over-deposited +25 extra items per slot — checklist stays capped at 100% (Known Flaw #6).'
        : 'Deposited exact required materials into Builder GUI slot.',
    );
  };

  const handleStartOrder = () => {
    if (!canStart) return;
    const newRes: BuildReservation = {
      id: `res-${Date.now()}`,
      blueprintId: activeBlueprint.id,
      blueprintName: activeBlueprint.name,
      owner: 'You',
      minX: locationCheck.bounds.minX,
      minZ: locationCheck.bounds.minZ,
      maxX: locationCheck.bounds.maxX,
      maxZ: locationCheck.bounds.maxZ,
      direction,
    };
    setReservations((prev) => [...prev, newRes]);
    setCheckedLocation(false);
    setDeposited({});
    setBuilderMessage(
      `Started "${activeBlueprint.name}" (${locationCheck.rotatedWidth}×${locationCheck.rotatedLength} facing ${direction}).${activeBlueprint.isFarm ? ' Will run farm hydration & crop pass on finish.' : ''} Reservation locked in table.`,
    );
  };

  const handleCancelOrder = () => {
    setDeposited({});
    setCheckedLocation(false);
    setBuilderMessage('Order cancelled before Start — deposited materials refunded and lock cleared.');
  };

  return (
    <div className="space-y-6">
      {/* Part A: Golem Family & Poppy Breeding */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Poppy Breeding & Golem Village Threshold
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Test offering poppies, inbreeding prevention, shared iron ledger deductions, and pregnancy birth timers.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono shrink-0">
            <span className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
              Ledger Iron: {ironLedger}
            </span>
            <button
              type="button"
              onClick={() => setIronLedger((v) => v + 18)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> 18 Iron
            </button>
          </div>
        </div>

        {/* Golem Village population meter */}
        <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs text-slate-700 dark:text-slate-300">
            Golem Village population trigger:{' '}
            <span className="font-mono font-semibold">
              {golems.length} / {config.golemVillageThreshold}
            </span>{' '}
            golems near village center
          </div>
          <span
            className={`text-xs font-medium ${
              villageReady ? 'text-pine-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {villageReady ? 'Ready to place on-demand Golem Village!' : `${Math.max(0, config.golemVillageThreshold - golems.length)} more needed`}
          </span>
        </div>

        {/* Golem cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {golems.map((g) => {
            const imgSrc =
              g.stage === 'BABY'
                ? GOLEM_TEXTURE_URLS.baby
                : g.gender === 'FEMALE'
                  ? GOLEM_TEXTURE_URLS.female
                  : GOLEM_TEXTURE_URLS.male;
            const isSelA = selectedAId === g.id;
            const isSelB = selectedBId === g.id;
            return (
              <div
                key={g.id}
                className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
                  isSelA || isSelB
                    ? 'border-pine-600 dark:border-emerald-500 bg-pine-50/40 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-11 h-11 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={imgSrc}
                      alt={`${g.name} texture`}
                      className="w-10 h-10 object-contain [image-rendering:pixelated]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {g.name}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      {g.gender} · {g.stage} · {g.maxHealth} HP
                    </div>
                    {g.mutationTrait && (
                      <div className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span className="truncate">{g.mutationTrait}</span>
                      </div>
                    )}
                  </div>
                </div>

                {g.pregnantTicksRemaining > 0 && (
                  <div className="text-[11px] font-mono text-rose-700 dark:text-rose-400">
                    Pregnant: {g.pregnantTicksRemaining} ticks left
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedAId(g.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                      isSelA
                        ? 'bg-pine-700 text-white border-pine-700'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBId(g.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                      isSelB
                        ? 'bg-pine-700 text-white border-pine-700'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    B
                  </button>
                  {g.stage === 'ADULT' && (
                    <button
                      type="button"
                      onClick={() => handleTogglePoppy(g.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                        g.hasPoppy
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Flower2 className="w-3 h-3" />
                      {g.hasPoppy ? 'Poppy held' : 'Offer Poppy'}
                    </button>
                  )}
                  {g.stage === 'BABY' && (
                    <button
                      type="button"
                      onClick={() => handleFeedIronToBaby(g.id)}
                      className="px-2 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Feed Iron
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions + Feedback */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAttemptBreed}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 text-white cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5" />
            Pair A ({selectedA.name}) & B ({selectedB.name})
          </button>
          <button
            type="button"
            onClick={handleCompleteBirths}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Finish Pregnancy Timer
          </button>
          <button
            type="button"
            onClick={() => {
              setGolems(createSeedGolems());
              setIronLedger(48);
              setSelectedAId('g-1');
              setSelectedBId('g-2');
              setBreedStatus('Reset family roster and iron ledger.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <p role="status" className="text-xs font-medium text-slate-700 dark:text-slate-300">
          {breedStatus}
        </p>
      </section>

      {/* Part B: Unified Builder Villager Order GUI Sandbox */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Hammer className="w-4 h-4 text-pine-700 dark:text-emerald-400" />
              Unified Builder Build-Order GUI Sandbox
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Follows the exact §3.3 flow: Blueprint → Coordinates → N/E/S/W → Check Location → Capped 100% Checklist → Start / Cancel.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs shrink-0">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isCreative}
                onChange={(e) => setIsCreative(e.target.checked)}
                className="accent-pine-700"
              />
              Creative mode
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={lockedByOther}
                onChange={(e) => setLockedByOther(e.target.checked)}
                className="accent-pine-700"
              />
              Locked by other
            </label>
          </div>
        </div>

        {lockedByOther && (
          <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            Currently working for Alex — read-only view enforced (Known Flaw #5).
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Blueprint, Coords, Direction, Check Location */}
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                1. Pick Blueprint
              </span>
              <select
                value={blueprintId}
                onChange={(e) => {
                  setBlueprintId(e.target.value);
                  setCheckedLocation(false);
                  setDeposited({});
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {BUILDER_BLUEPRINTS.map((bp) => (
                  <option key={bp.id} value={bp.id}>
                    {bp.name} ({bp.width}×{bp.length} · {bp.workerTier} tier = {WORKER_TIER_COUNTS[bp.workerTier]} worker{WORKER_TIER_COUNTS[bp.workerTier] > 1 ? 's' : ''})
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  2. Coordinates (Builder at 0, 0 · Max range {config.maxBuildRange})
                </span>
                <button
                  type="button"
                  onClick={handleUseMyPosition}
                  className="text-xs font-medium text-pine-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Use My Position
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-500">Target X</span>
                  <input
                    type="number"
                    value={targetX}
                    onChange={(e) => {
                      setTargetX(Number(e.target.value));
                      setCheckedLocation(false);
                    }}
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-500">Target Z</span>
                  <input
                    type="number"
                    value={targetZ}
                    onChange={(e) => {
                      setTargetZ(Number(e.target.value));
                      setCheckedLocation(false);
                    }}
                    className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                3. Direction (axis-swapped footprint: {locationCheck.rotatedWidth}×{locationCheck.rotatedLength})
              </span>
              <div className="grid grid-cols-4 gap-2">
                {DIRECTIONS.map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => {
                      setDirection(dir);
                      setCheckedLocation(false);
                    }}
                    className={`py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                      direction === dir
                        ? 'bg-pine-700 text-white border-pine-700'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {dir}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckLocation}
              className="w-full py-2 text-xs font-medium rounded-lg border border-pine-700 text-pine-700 dark:border-emerald-500 dark:text-emerald-400 hover:bg-pine-50 dark:hover:bg-emerald-950/40 cursor-pointer"
            >
              4. Check Location
            </button>

            {checkedLocation && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  locationCheck.valid
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                    : 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200'
                }`}
              >
                {locationCheck.valid ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{locationCheck.reason}</span>
              </div>
            )}
          </div>

          {/* Right: Capped Material Checklist + Start / Cancel */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                5. Material Checklist (Capped at 100%)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleFillAllMaterials(false)}
                  className="px-2 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Deposit Exact
                </button>
                <button
                  type="button"
                  onClick={() => handleFillAllMaterials(true)}
                  className="px-2 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Test Over-Deposit
                </button>
              </div>
            </div>

            {isCreative ? (
              <div className="p-4 rounded-lg border border-dashed border-pine-500/50 text-xs text-pine-800 dark:text-emerald-300 bg-pine-50/40 dark:bg-emerald-950/20">
                Creative mode active — server-side check skips material checklist automatically.
              </div>
            ) : (
              <div className="space-y-2">
                {checklistRows.map((row) => (
                  <div
                    key={row.itemId}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {row.label}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {row.shown} / {row.required} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          row.met ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={!canStart}
                onClick={handleStartOrder}
                className="flex-1 py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 disabled:opacity-50 text-white cursor-pointer"
              >
                6. Start Build
              </button>
              <button
                type="button"
                onClick={handleCancelOrder}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                7. Cancel
              </button>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400">
              Active reservations: <span className="font-mono">{reservations.length}</span>
              {' · '}
              {reservations.map((r) => `${r.blueprintName} [${r.minX}..${r.maxX}, ${r.minZ}..${r.maxZ}]`).join(', ')}
            </div>

            <p role="status" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {builderMessage}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
