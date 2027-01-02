import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Search, Sparkles, X } from 'lucide-react';
import {
  ALL_GOLEM_SPAWN_EGGS,
  createGolemSpawnEggCanvas,
  getGolemEggRecipe,
  getGolemOrePower,
  GOLEM_EGG_TIERS,
  type GolemEggGender,
  type GolemEggTier,
  type GolemSpawnEggSpec,
} from '../utils/golemSpawnEggs';
import { computeGolemStats, getGolemOre } from '../utils/golemVariants';
import { CraftingIcon } from './CraftingIcon';

interface GolemEggGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  modId: string;
  initialOre?: string;
  initialGender?: GolemEggGender;
}

type GalleryGenderFilter = 'random' | 'male' | 'female' | 'all';

const GENDER_FILTERS: { id: GalleryGenderFilter; label: string }[] = [
  { id: 'random', label: 'Core (70)' },
  { id: 'male', label: 'Male (70)' },
  { id: 'female', label: 'Female (70)' },
  { id: 'all', label: 'All (210)' },
];

function shortSlotLabel(slot: string | null): string {
  if (!slot) return '';
  const bare = slot.includes(':') ? slot.split(':')[1] : slot;
  if (bare === 'carved_pumpkin') return 'Pumpkin';
  if (bare === 'blue_dye') return 'Blue Dye';
  if (bare === 'pink_dye') return 'Pink Dye';
  if (bare === 'poppy') return 'Poppy';
  if (bare === 'egg') return 'Egg';
  if (bare.endsWith('_golem_spawn_egg')) return 'Core Egg';
  if (bare.endsWith('_block')) return bare.replace(/_block$/, '').replace(/_/g, ' ') + ' Blk';
  if (bare.startsWith('block_of_')) return bare.replace(/^block_of_/, '').replace(/_/g, ' ') + ' Blk';
  return bare
    .replace(/_ingot$/, '')
    .replace(/_shard$/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

export function GolemEggGalleryModal({
  isOpen,
  onClose,
  modId,
  initialOre,
  initialGender = 'random',
}: GolemEggGalleryModalProps) {
  const [query, setQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<GalleryGenderFilter>(initialGender);
  const [tierFilter, setTierFilter] = useState<'all' | GolemEggTier>('all');
  const [alloyOnly, setAlloyOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(ALL_GOLEM_SPAWN_EGGS[0].itemId);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setGenderFilter(initialGender);
    if (initialOre) {
      const match = ALL_GOLEM_SPAWN_EGGS.find(
        (e) => e.oreId === initialOre && e.gender === initialGender && e.tier === 'regular',
      );
      if (match) setSelectedId(match.itemId);
    }
  }, [isOpen, initialOre, initialGender]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const iconCache = useMemo<Record<string, string>>(() => {
    if (!isOpen || typeof document === 'undefined') return {};
    const cache: Record<string, string> = {};
    for (const egg of ALL_GOLEM_SPAWN_EGGS) {
      try {
        cache[egg.itemId] = createGolemSpawnEggCanvas(egg.oreId, egg.tier, egg.gender).toDataURL('image/png');
      } catch {
        // Fallback silently in restricted canvas environments
      }
    }
    return cache;
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_GOLEM_SPAWN_EGGS.filter((egg) => {
      if (genderFilter !== 'all' && egg.gender !== genderFilter) return false;
      if (tierFilter !== 'all' && egg.tier !== tierFilter) return false;
      if (alloyOnly && !getGolemOre(egg.oreId).isAlloy) return false;
      if (!q) return true;
      return (
        egg.label.toLowerCase().includes(q) ||
        egg.itemId.toLowerCase().includes(q) ||
        egg.oreLabel.toLowerCase().includes(q) ||
        getGolemOrePower(egg.oreId).title.toLowerCase().includes(q)
      );
    });
  }, [query, genderFilter, tierFilter, alloyOnly]);

  const activeEgg: GolemSpawnEggSpec | null = useMemo(() => {
    const found = filtered.find((e) => e.itemId === selectedId);
    return found ?? filtered[0] ?? null;
  }, [filtered, selectedId]);

  if (!isOpen) return null;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const activeOre = activeEgg ? getGolemOre(activeEgg.oreId) : null;
  const activePower = activeEgg ? getGolemOrePower(activeEgg.oreId) : null;
  const activeRecipe = activeEgg ? getGolemEggRecipe(activeEgg, modId) : null;
  const activeStats = activeEgg
    ? computeGolemStats(
        activeEgg.oreId,
        activeEgg.sizeId,
        activeEgg.isBaby ? 'BABY' : 'ADULT',
        activeEgg.gender === 'female' ? 'FEMALE' : 'MALE',
      )
    : null;
  const giveCmd = activeEgg ? `/give @s ${modId}:${activeEgg.itemId}` : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Golem Spawn Egg Gallery"
      onClick={onClose}
    >
      <div
        data-testid="golem-egg-gallery-modal"
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Golem Spawn Egg Gallery (210 Eggs · 70 Core + 70 Male + 70 Female)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Search by ore, tier, gender, or power. Click any egg to inspect its Survival crafting recipe and copy its <span className="font-mono">/give</span> command.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close egg gallery"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col gap-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="egg-gallery-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ore, tier, power, or egg ID (e.g. diamond, frost, female)…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 shrink-0">
              {GENDER_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`egg-gallery-gender-${f.id}`}
                  onClick={() => setGenderFilter(f.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                    genderFilter === f.id
                      ? 'bg-pine-700 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setTierFilter('all')}
                className={`px-2 py-0.5 text-[11px] rounded-md border cursor-pointer ${
                  tierFilter === 'all'
                    ? 'border-slate-800 dark:border-slate-200 bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                All Tiers
              </button>
              {GOLEM_EGG_TIERS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTierFilter(t.id)}
                  className={`px-2 py-0.5 text-[11px] rounded-md border cursor-pointer ${
                    tierFilter === t.id
                      ? 'border-pine-700 dark:border-emerald-400 bg-pine-700 dark:bg-emerald-500 text-white dark:text-slate-950 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                data-testid="egg-gallery-alloy-filter"
                onClick={() => setAlloyOnly((v) => !v)}
                className={`px-2 py-0.5 text-[11px] rounded-md border cursor-pointer transition-colors ${
                  alloyOnly
                    ? 'border-amber-600 dark:border-amber-400 bg-amber-600 dark:bg-amber-400 text-white dark:text-slate-950 font-semibold'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
                }`}
              >
                Alloys Only (45)
              </button>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Showing {filtered.length} eggs
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Egg Grid */}
          <div className="lg:col-span-7 overflow-y-auto p-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800">
            {filtered.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <p>No eggs matched &ldquo;{query}&rdquo;.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setGenderFilter('all');
                    setTierFilter('all');
                    setAlloyOnly(false);
                  }}
                  className="px-3 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {filtered.map((egg) => {
                  const selected = activeEgg?.itemId === egg.itemId;
                  const src = iconCache[egg.itemId];
                  return (
                    <button
                      key={egg.itemId}
                      type="button"
                      onClick={() => setSelectedId(egg.itemId)}
                      title={egg.label}
                      className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-center cursor-pointer transition-colors ${
                        selected
                          ? 'border-pine-700 dark:border-emerald-400 bg-pine-50/70 dark:bg-emerald-950/30 ring-1 ring-pine-600/30 dark:ring-emerald-400/30'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="w-10 h-10 rounded bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:8px_8px] flex items-center justify-center">
                        {src ? (
                          <img
                            src={src}
                            alt={egg.label}
                            className="w-8 h-8 object-contain [image-rendering:pixelated]"
                          />
                        ) : (
                          <span className="text-[9px] font-mono text-slate-400">egg</span>
                        )}
                      </div>
                      <span className="text-[10px] font-semibold text-slate-900 dark:text-slate-100 leading-tight line-clamp-2">
                        {egg.gender === 'male' ? '♂ ' : egg.gender === 'female' ? '♀ ' : ''}
                        {egg.isBaby ? `Baby ${egg.oreLabel}` : `${egg.tier === 'regular' ? '' : `${egg.tier[0].toUpperCase()}${egg.tier.slice(1)} `}${egg.oreLabel}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail & Survival Recipe Inspector */}
          <div className="lg:col-span-5 overflow-y-auto p-4 bg-slate-50/60 dark:bg-slate-950/60 space-y-4">
            {activeEgg && activeOre && activePower && activeRecipe && activeStats ? (
              <>
                <div className="flex items-center gap-3.5">
                  <div className="w-16 h-16 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:12px_12px] flex items-center justify-center">
                    {iconCache[activeEgg.itemId] && (
                      <img
                        src={iconCache[activeEgg.itemId]}
                        alt={activeEgg.label}
                        className="w-12 h-12 object-contain [image-rendering:pixelated]"
                      />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {activeEgg.label}
                    </h4>
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                        {activeEgg.gender === 'male' ? 'Always Male ♂' : activeEgg.gender === 'female' ? 'Always Female ♀' : '50/50 · Sneak = Female'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-pine-100 dark:bg-emerald-950 text-pine-800 dark:text-emerald-300">
                        {activeStats.maxHealth} HP · {activeStats.attackDamage} ATK
                      </span>
                    </div>
                  </div>
                </div>

                {/* Ore Power card */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      {activePower.title}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {activePower.particles}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {activePower.description}
                  </p>
                </div>

                {/* Survival Recipe 3×3 Grid */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Survival Crafting Recipe
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {activeRecipe.type === 'minecraft:crafting_shapeless' ? 'Shapeless' : 'Shaped 3×3'}
                    </span>
                  </div>
                  <div className="rounded-lg border border-[#555555] bg-[#c6c6c6] p-2.5 shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#7a7a7a] flex items-center justify-center gap-2.5">
                    <div className="grid grid-cols-3 gap-[2px] shrink-0">
                      {activeRecipe.slots.map((slot, idx) => (
                        <div
                          key={idx}
                          title={slot ? shortSlotLabel(slot) : 'Empty slot'}
                          aria-label={slot ? shortSlotLabel(slot) : 'Empty slot'}
                          className="w-11 h-11 bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-r-2 border-b-2 border-r-[#ffffff] border-b-[#ffffff] flex items-center justify-center"
                        >
                          {slot && (
                            <CraftingIcon itemId={slot} size={30} label={shortSlotLabel(slot)} />
                          )}
                        </div>
                      ))}
                    </div>
                    <svg
                      width="22"
                      height="18"
                      viewBox="0 0 28 22"
                      shapeRendering="crispEdges"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path
                        d="M2 8h15V3l9 8-9 8v-5H2z"
                        fill="#7c7c7c"
                        stroke="#525252"
                        strokeWidth="1"
                      />
                    </svg>
                    <div
                      title={activeEgg.label}
                      className="w-14 h-14 bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-r-2 border-b-2 border-r-[#ffffff] border-b-[#ffffff] flex items-center justify-center shrink-0"
                    >
                      {iconCache[activeEgg.itemId] && (
                        <img
                          src={iconCache[activeEgg.itemId]}
                          alt={activeEgg.label}
                          className="w-10 h-10 object-contain [image-rendering:pixelated]"
                        />
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 text-center">
                    {activeRecipe.summary}
                  </p>
                </div>

                {/* Copy /give command */}
                <button
                  type="button"
                  onClick={() => handleCopy(giveCmd, 'give')}
                  className="w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-pine-500 text-xs font-mono text-slate-800 dark:text-slate-100 cursor-pointer transition-colors"
                >
                  <span className="truncate">{giveCmd}</span>
                  {copiedKey === 'give' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-sans font-semibold shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      Copied
                    </span>
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                </button>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Creative Tab:{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {activeEgg.gender === 'random' ? 'Golem Family & Spawn Eggs' : 'Golem Family · M/F Eggs'}
                  </span>
                </div>
              </>
            ) : (
              <div className="h-40 flex items-center justify-center text-xs text-slate-500">
                Select an egg to inspect its recipe and powers.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
