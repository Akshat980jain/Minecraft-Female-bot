import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Menu,
  Search,
  X,
} from 'lucide-react';
import {
  formatMinecraftIdLabel,
  getRecipesForMod,
  MOD_GUIDE_CHAPTERS,
} from '../data/modGuideCatalog';
import { TOTAL_GUIDE_RECIPE_COUNT, type RawGuideRecipe } from '../data/modGuideRecipes';
import type { GuideChapter, GuideChapterId } from '../types/modGuide';
import type { TopLevelTab } from '../types/mod';
import { CraftingGridCard } from './CraftingGridCard';

const GUIDE_CHAPTER_STORAGE_KEY = 'villager-mod-studio.guide-book-chapter.v1';

interface ModGuideBookViewProps {
  open: boolean;
  initialChapterId?: GuideChapterId;
  onClose: () => void;
  onOpenWorkspace: (tab: TopLevelTab) => void;
}

interface RecipeDisplayGroup {
  key: string;
  primary: RawGuideRecipe;
  variants?: readonly RawGuideRecipe[];
  groupTitle?: string;
  selectorLabel?: string;
  variantSuffix?: string;
}

function classifyGolemEggGroup(recipeId: string): string | null {
  if (recipeId.startsWith('male_')) return 'golem_egg_male';
  if (recipeId.startsWith('female_')) return 'golem_egg_female';
  if (recipeId.endsWith('_golem_spawn_egg')) {
    if (recipeId.startsWith('baby_')) return 'golem_egg_baby';
    if (recipeId.startsWith('small_')) return 'golem_egg_small';
    if (recipeId.startsWith('big_')) return 'golem_egg_big';
    if (recipeId.startsWith('large_')) return 'golem_egg_large';
    return 'golem_egg_regular';
  }
  return null;
}

const GOLEM_EGG_GROUP_META: Readonly<Record<string, { title: string; label: string }>> = {
  golem_egg_baby: { title: 'Baby Ore Golem Spawn Egg', label: 'Choose ore/alloy variant (14 recipes):' },
  golem_egg_small: { title: 'Small Ore Golem Spawn Egg', label: 'Choose ore/alloy variant (14 recipes):' },
  golem_egg_regular: { title: 'Regular Ore Golem Spawn Egg', label: 'Choose ore/alloy variant (14 recipes):' },
  golem_egg_big: { title: 'Big Ore Golem Spawn Egg', label: 'Choose ore/alloy variant (14 recipes):' },
  golem_egg_large: { title: 'Large Ore Golem Spawn Egg', label: 'Choose ore/alloy variant (14 recipes):' },
  golem_egg_male: { title: 'Male Golem Spawn Egg (Blue Dye)', label: 'Choose Male egg recipe (70 recipes):' },
  golem_egg_female: { title: 'Female Golem Spawn Egg (Pink Dye)', label: 'Choose Female egg recipe (70 recipes):' },
};

const GOLEM_EGG_GROUP_ORDER = [
  'golem_egg_baby',
  'golem_egg_small',
  'golem_egg_regular',
  'golem_egg_big',
  'golem_egg_large',
  'golem_egg_male',
  'golem_egg_female',
] as const;

function buildRecipeGroups(recipes: readonly RawGuideRecipe[]): RecipeDisplayGroup[] {
  const groups: RecipeDisplayGroup[] = [];
  const doubleBeds = recipes.filter((r) => r.group === 'villagerrelations_double_bed');
  let addedDoubleBed = false;

  const golemBuckets = new Map<string, RawGuideRecipe[]>();
  const hasGolemEggs = recipes.some((r) => r.modId === 'golemfamily' && classifyGolemEggGroup(r.id) !== null);

  if (hasGolemEggs) {
    for (const r of recipes) {
      const bucket = r.modId === 'golemfamily' ? classifyGolemEggGroup(r.id) : null;
      if (bucket) {
        const list = golemBuckets.get(bucket) ?? [];
        list.push(r);
        golemBuckets.set(bucket, list);
      } else {
        groups.push({ key: r.id, primary: r });
      }
    }
    for (const key of GOLEM_EGG_GROUP_ORDER) {
      const list = golemBuckets.get(key);
      if (!list || list.length === 0) continue;
      const meta = GOLEM_EGG_GROUP_META[key];
      const ironDefault = list.find((item) => item.id.includes('iron_golem_spawn_egg')) ?? list[0];
      groups.push({
        key,
        primary: ironDefault,
        variants: list,
        groupTitle: meta?.title,
        selectorLabel: meta?.label,
      });
    }
    return groups;
  }

  for (const r of recipes) {
    if (r.group === 'villagerrelations_double_bed') {
      if (!addedDoubleBed) {
        const red = doubleBeds.find((b) => b.id === 'red_double_bed') ?? doubleBeds[0];
        groups.push({
          key: 'double_bed_group',
          primary: red,
          variants: doubleBeds,
          groupTitle: 'Double Bed (Any Color)',
          selectorLabel: `Choose bed wool color (${doubleBeds.length} matching recipes):`,
          variantSuffix: 'Double Bed',
        });
        addedDoubleBed = true;
      }
      continue;
    }
    groups.push({ key: r.id, primary: r });
  }
  return groups;
}

function chapterMatchesQuery(chapter: GuideChapter, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  const haystacks: string[] = [
    chapter.chapterNumber,
    chapter.modId,
    chapter.title,
    chapter.shortTitle,
    chapter.tagline,
    chapter.overview,
    chapter.jobClaimHeading,
    chapter.jobClaimIntro,
    chapter.inGameBook.title,
    chapter.inGameBook.howToGet,
    chapter.inGameBook.itemOrCommand,
  ];
  for (const s of chapter.jobClaimSteps) {
    haystacks.push(s.title, s.detail);
  }
  for (const p of chapter.professions) {
    haystacks.push(p.name, p.professionId, p.workstationName, p.workstationId, p.poiId, p.claimRule, p.roleSummary);
  }
  for (const f of chapter.features) {
    haystacks.push(f.title, ...f.points);
  }
  for (const c of chapter.commands) {
    haystacks.push(c.syntax, c.description);
  }
  for (const t of chapter.troubleshooting) {
    haystacks.push(t.problem, t.fix);
  }
  if (chapter.id !== 'intro') {
    for (const r of getRecipesForMod(chapter.modId)) {
      haystacks.push(r.id, r.resultId, formatMinecraftIdLabel(r.resultId));
      if (r.key) {
        for (const val of Object.values(r.key)) {
          haystacks.push(val, formatMinecraftIdLabel(val));
        }
      }
      if (r.ingredients) {
        for (const val of r.ingredients) {
          haystacks.push(val, formatMinecraftIdLabel(val));
        }
      }
    }
  }
  return haystacks.some((h) => h.toLowerCase().includes(q));
}

function readStoredChapter(): GuideChapterId {
  try {
    const saved = localStorage.getItem(GUIDE_CHAPTER_STORAGE_KEY);
    if (saved && MOD_GUIDE_CHAPTERS.some((c) => c.id === saved)) {
      return saved as GuideChapterId;
    }
  } catch {
    // Ignore storage access failures.
  }
  return 'intro';
}

export function ModGuideBookView({
  open,
  initialChapterId,
  onClose,
  onOpenWorkspace,
}: ModGuideBookViewProps) {
  const [activeChapterId, setActiveChapterId] = useState<GuideChapterId>(() =>
    initialChapterId ?? readStoredChapter(),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [highlightedRecipeId, setHighlightedRecipeId] = useState<string | null>(null);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const contentRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  // Sync incoming initial chapter when opening the book
  useEffect(() => {
    if (open && initialChapterId) {
      setActiveChapterId(initialChapterId);
      setSearchQuery('');
      setMobileTocOpen(false);
    }
  }, [open, initialChapterId]);

  // Persist last read chapter
  useEffect(() => {
    try {
      localStorage.setItem(GUIDE_CHAPTER_STORAGE_KEY, activeChapterId);
    } catch {
      // Ignore storage access failures.
    }
  }, [activeChapterId]);

  // Lock body scroll when open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Clean up highlight timeout
  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const filteredChapters = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return MOD_GUIDE_CHAPTERS;
    return MOD_GUIDE_CHAPTERS.filter((ch) => chapterMatchesQuery(ch, trimmed));
  }, [searchQuery]);

  const activeIndex = useMemo(
    () => Math.max(0, MOD_GUIDE_CHAPTERS.findIndex((c) => c.id === activeChapterId)),
    [activeChapterId],
  );
  const activeChapter = MOD_GUIDE_CHAPTERS[activeIndex] ?? MOD_GUIDE_CHAPTERS[0];
  const prevChapter = activeIndex > 0 ? MOD_GUIDE_CHAPTERS[activeIndex - 1] : null;
  const nextChapter =
    activeIndex < MOD_GUIDE_CHAPTERS.length - 1 ? MOD_GUIDE_CHAPTERS[activeIndex + 1] : null;

  const chapterRecipes = useMemo(() => {
    if (activeChapter.id === 'intro') return [];
    return getRecipesForMod(activeChapter.modId);
  }, [activeChapter]);

  const recipeGroups = useMemo(() => buildRecipeGroups(chapterRecipes), [chapterRecipes]);

  const handleSelectChapter = useCallback((id: GuideChapterId) => {
    setActiveChapterId(id);
    setMobileTocOpen(false);
    setHighlightedRecipeId(null);
    if (contentRef.current) {
      contentRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setScrollProgress(0);
  }, []);

  // Keyboard navigation: Escape closes, Left/Right arrows move chapters when not typing
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (mobileTocOpen) {
          setMobileTocOpen(false);
        } else {
          onClose();
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' && nextChapter) {
        handleSelectChapter(nextChapter.id);
      } else if (e.key === 'ArrowLeft' && prevChapter) {
        handleSelectChapter(prevChapter.id);
      } else if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, mobileTocOpen, onClose, prevChapter, nextChapter, handleSelectChapter]);

  const handleScroll = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 0) {
      setScrollProgress(100);
      return;
    }
    setScrollProgress(Math.min(100, Math.max(0, Math.round((el.scrollTop / max) * 100))));
  }, []);

  const handleCopyCommand = useCallback(async (syntax: string) => {
    try {
      await navigator.clipboard.writeText(syntax);
      setCopiedCmd(syntax);
      window.setTimeout(() => {
        setCopiedCmd((cur) => (cur === syntax ? null : cur));
      }, 1800);
    } catch {
      // Clipboard unavailable in some sandboxed contexts; silently ignore.
    }
  }, []);

  const handleJumpToRecipe = useCallback((recipeId: string) => {
    const targetId = recipeId.endsWith('_double_bed') ? 'guide-recipe-double_bed_group' : `guide-recipe-${recipeId}`;
    const el = document.getElementById(targetId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedRecipeId(recipeId.endsWith('_double_bed') ? 'double_bed_group' : recipeId);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedRecipeId(null);
    }, 2400);
  }, []);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Complete Mod Guide Book"
      className="fixed inset-0 z-50 flex flex-col bg-morning-canvas dark:bg-dusk-canvas text-morning-ink dark:text-dusk-ink"
    >
      {/* Top Book Header Bar */}
      <header className="relative h-14 sm:h-15 shrink-0 border-b border-morning-border dark:border-dusk-border bg-morning-surface/95 dark:bg-dusk-surface/95 backdrop-blur flex items-center justify-between gap-3 px-3 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileTocOpen((v) => !v)}
            aria-label={mobileTocOpen ? 'Close chapter list' : 'Open chapter list'}
            aria-expanded={mobileTocOpen}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink cursor-pointer"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
          </button>
          <BookOpen className="w-4.5 h-4.5 text-pine-700 dark:text-amber-gold shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold tracking-tight truncate">
              Mod Suite Guide Book
            </h1>
            <p className="hidden sm:block text-[11px] font-mono text-morning-sub dark:text-dusk-sub tabular-nums truncate">
              {MOD_GUIDE_CHAPTERS.length} chapters · {TOTAL_GUIDE_RECIPE_COUNT} verified recipes · MC 26.2 Fabric
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-1 mr-1">
            <button
              type="button"
              disabled={!prevChapter}
              onClick={() => prevChapter && handleSelectChapter(prevChapter.id)}
              aria-label={prevChapter ? `Previous chapter: ${prevChapter.shortTitle}` : 'No previous chapter'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink disabled:opacity-35 hover:bg-morning-muted dark:hover:bg-dusk-muted transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="px-1.5 text-xs font-mono text-morning-sub dark:text-dusk-sub tabular-nums">
              {activeChapter.chapterNumber} / {String(MOD_GUIDE_CHAPTERS.length - 1).padStart(2, '0')}
            </span>
            <button
              type="button"
              disabled={!nextChapter}
              onClick={() => nextChapter && handleSelectChapter(nextChapter.id)}
              aria-label={nextChapter ? `Next chapter: ${nextChapter.shortTitle}` : 'No next chapter'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink disabled:opacity-35 hover:bg-morning-muted dark:hover:bg-dusk-muted transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Guide Book"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-muted hover:bg-morning-muted dark:hover:bg-dusk-border text-xs font-semibold transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>

        {/* Reading progress hairline */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-[2px] bg-pine-700 dark:bg-amber-gold transition-[width] duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </header>

      {/* Body Layout: Sticky Left Chapter Rail + Scrollable Reader */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Mobile Backdrop */}
        {mobileTocOpen && (
          <div
            onClick={() => setMobileTocOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 top-14 bg-black/40 z-20 lg:hidden"
          />
        )}

        {/* Chapter Sidebar */}
        <aside
          aria-label="Guide Book Chapters"
          className={`${
            mobileTocOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } fixed lg:static top-14 bottom-0 left-0 z-30 w-76 sm:w-80 lg:w-72 xl:w-80 shrink-0 border-r border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface flex flex-col transition-transform duration-200`}
        >
          <div className="p-3 border-b border-morning-border/70 dark:border-dusk-border/70">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-morning-sub dark:text-dusk-sub absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs, blocks, recipes…"
                aria-label="Search chapters, jobs, workstations, and crafting recipes"
                className="w-full pl-8 pr-8 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-muted text-xs text-morning-ink dark:text-dusk-ink placeholder:text-morning-sub/80 dark:placeholder:text-dusk-sub/80 focus-visible:outline-2 focus-visible:outline-pine-700 dark:focus-visible:outline-amber-gold"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto p-2 space-y-0.5" aria-label="Chapter navigation">
            {filteredChapters.length === 0 ? (
              <div className="px-3 py-6 text-center space-y-2">
                <p className="text-xs text-morning-sub dark:text-dusk-sub">
                  No chapters match “{searchQuery}”.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-pine-700 dark:text-amber-gold hover:underline cursor-pointer"
                >
                  Reset filter
                </button>
              </div>
            ) : (
              filteredChapters.map((ch) => {
                const isActive = ch.id === activeChapter.id;
                const count = ch.id === 'intro' ? TOTAL_GUIDE_RECIPE_COUNT : getRecipesForMod(ch.modId).length;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectChapter(ch.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-pine-700 dark:focus-visible:outline-amber-gold ${
                      isActive
                        ? 'bg-morning-muted dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink font-semibold'
                        : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-muted/60 dark:hover:bg-dusk-muted/60 hover:text-morning-ink dark:hover:text-dusk-ink'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] tabular-nums pt-0.5 shrink-0 ${
                        isActive ? 'text-pine-700 dark:text-amber-gold font-bold' : 'opacity-75'
                      }`}
                    >
                      {ch.chapterNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs leading-snug truncate">{ch.shortTitle}</div>
                      <div className="text-[10px] font-mono opacity-75 tabular-nums truncate mt-0.5">
                        {ch.id === 'intro'
                          ? `${TOTAL_GUIDE_RECIPE_COUNT} total recipes`
                          : `${ch.professions.length > 0 ? `${ch.professions.length} job${ch.professions.length === 1 ? '' : 's'} · ` : ''}${count} recipe${count === 1 ? '' : 's'}`}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </nav>

          <div className="p-3 border-t border-morning-border/70 dark:border-dusk-border/70 text-[11px] text-morning-sub dark:text-dusk-sub flex items-center justify-between">
            <span>Use ← / → keys</span>
            <span className="font-mono">/ search · Esc close</span>
          </div>
        </aside>

        {/* Scrollable Editorial Chapter Reader */}
        <div
          ref={contentRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto scroll-smooth"
        >
          <article className="max-w-4xl mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-10">
            {/* Chapter Header */}
            <header className="space-y-4 border-b border-morning-border dark:border-dusk-border pb-7">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-morning-sub dark:text-dusk-sub">
                <span className="uppercase tracking-wider tabular-nums">
                  Chapter {activeChapter.chapterNumber} · {activeChapter.modId}
                </span>
                <span className="tabular-nums">
                  {activeChapter.hasCustomProfessions && activeChapter.professions.length > 0
                    ? `${activeChapter.professions.length} custom job${activeChapter.professions.length === 1 ? '' : 's'}`
                    : activeChapter.id === 'intro'
                      ? 'Suite Fundamentals'
                      : 'Utility / Companion Mod'}
                  {' · '}
                  {activeChapter.id === 'intro'
                    ? `${TOTAL_GUIDE_RECIPE_COUNT} verified recipes`
                    : `${chapterRecipes.length} recipe${chapterRecipes.length === 1 ? '' : 's'}`}
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-bold tracking-tight leading-tight">
                {activeChapter.title}
              </h2>

              <p className="text-base sm:text-lg text-morning-sub dark:text-dusk-sub leading-relaxed max-w-3xl">
                {activeChapter.tagline}
              </p>

              <p className="text-sm sm:text-[15px] leading-relaxed text-morning-ink/90 dark:text-dusk-ink/90 max-w-3xl">
                {activeChapter.overview}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {activeChapter.workspaceTab && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeChapter.workspaceTab!;
                      onClose();
                      onOpenWorkspace(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1e3a5f] hover:bg-[#162d4b] dark:bg-amber-gold dark:hover:bg-[#ecc46c] dark:text-[#111923] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Open Mod Workspace</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                {chapterRecipes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('guide-recipes-section')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface hover:bg-morning-muted dark:hover:bg-dusk-muted text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Jump to Recipes ({chapterRecipes.length})
                  </button>
                )}
              </div>
            </header>

            {/* Step-by-Step Job Claiming Guide */}
            <section aria-labelledby="guide-job-steps-heading" className="space-y-4">
              <div className="space-y-1.5">
                <h3
                  id="guide-job-steps-heading"
                  className="font-display text-lg sm:text-xl font-bold tracking-tight"
                >
                  {activeChapter.jobClaimHeading}
                </h3>
                <p className="text-sm text-morning-sub dark:text-dusk-sub max-w-3xl">
                  {activeChapter.jobClaimIntro}
                </p>
              </div>

              <ol className="divide-y divide-morning-border/70 dark:divide-dusk-border/70 border border-morning-border dark:border-dusk-border rounded-xl bg-morning-surface dark:bg-dusk-surface overflow-hidden">
                {activeChapter.jobClaimSteps.map((s) => (
                  <li key={s.step} className="p-4 sm:p-5 flex gap-4">
                    <span className="font-mono text-sm font-bold tabular-nums text-pine-700 dark:text-amber-gold w-7 h-7 rounded-lg bg-morning-muted dark:bg-dusk-muted flex items-center justify-center shrink-0">
                      {s.step}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h4 className="text-sm sm:text-[15px] font-bold leading-snug">
                        {s.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-morning-sub dark:text-dusk-sub leading-relaxed">
                        {s.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Professions & Job Blocks Directory */}
            {activeChapter.professions.length > 0 && (
              <section aria-labelledby="guide-professions-heading" className="space-y-4">
                <div className="space-y-1">
                  <h3
                    id="guide-professions-heading"
                    className="font-display text-lg sm:text-xl font-bold tracking-tight"
                  >
                    Professions &amp; Job Blocks
                  </h3>
                  <p className="text-sm text-morning-sub dark:text-dusk-sub">
                    Every custom profession registered by <span className="font-mono text-xs">{activeChapter.modId}</span> and how villagers claim it.
                  </p>
                </div>

                <div className="overflow-x-auto rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-morning-border dark:border-dusk-border bg-morning-muted/60 dark:bg-dusk-muted/60 text-[11px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub">
                        <th className="py-3 px-4 font-semibold">Profession</th>
                        <th className="py-3 px-4 font-semibold">Job Block (POI)</th>
                        <th className="py-3 px-4 font-semibold">How Villager Takes It</th>
                        <th className="py-3 px-4 font-semibold text-right">Recipe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-morning-border/60 dark:divide-dusk-border/60">
                      {activeChapter.professions.map((prof) => (
                        <tr key={prof.professionId} className="align-top">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-morning-ink dark:text-dusk-ink">
                              {prof.name}
                            </div>
                            <div className="font-mono text-[10px] text-morning-sub dark:text-dusk-sub mt-0.5">
                              {prof.professionId}
                            </div>
                            <p className="text-xs text-morning-sub dark:text-dusk-sub mt-1 max-w-xs leading-relaxed">
                              {prof.roleSummary}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-semibold text-morning-ink dark:text-dusk-ink">
                              {prof.workstationName}
                            </div>
                            <div className="font-mono text-[10px] text-morning-sub dark:text-dusk-sub mt-0.5">
                              {prof.poiId}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-morning-sub dark:text-dusk-sub leading-relaxed max-w-sm">
                            {prof.claimRule}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            {prof.recipeId ? (
                              <button
                                type="button"
                                onClick={() => handleJumpToRecipe(prof.recipeId!)}
                                className="text-xs font-semibold text-pine-700 dark:text-amber-gold hover:underline cursor-pointer"
                              >
                                View Grid →
                              </button>
                            ) : (
                              <span className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub">
                                No block
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Exact 3x3 Crafting Recipes */}
            {activeChapter.id !== 'intro' && (
              <section
                id="guide-recipes-section"
                aria-labelledby="guide-recipes-heading"
                className="space-y-4 scroll-mt-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <h3
                    id="guide-recipes-heading"
                    className="font-display text-lg sm:text-xl font-bold tracking-tight"
                  >
                    Exact 3×3 Crafting Recipes
                  </h3>
                  <span className="text-xs font-mono text-morning-sub dark:text-dusk-sub tabular-nums">
                    {chapterRecipes.length} recipe{chapterRecipes.length === 1 ? '' : 's'} verified from MC 26.2 JSON
                  </span>
                </div>

                {recipeGroups.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-morning-border dark:border-dusk-border bg-morning-surface/70 dark:bg-dusk-surface/70 p-6 text-sm text-morning-sub dark:text-dusk-sub">
                    This mod adds zero crafting recipes—all features activate automatically once installed or through its slash commands and in-game guide book below.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {recipeGroups.map((group) => (
                      <CraftingGridCard
                        key={group.key}
                        cardId={`guide-recipe-${group.key}`}
                        recipe={group.primary}
                        variants={group.variants}
                        groupTitle={group.groupTitle}
                        selectorLabel={group.selectorLabel}
                        variantSuffix={group.variantSuffix}
                        highlighted={highlightedRecipeId === group.key}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Features & Mechanics */}
            {activeChapter.features.length > 0 && (
              <section aria-labelledby="guide-features-heading" className="space-y-4">
                <h3
                  id="guide-features-heading"
                  className="font-display text-lg sm:text-xl font-bold tracking-tight"
                >
                  Everything Included in This Mod
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeChapter.features.map((feat) => (
                    <div
                      key={feat.title}
                      className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-2.5"
                    >
                      <h4 className="font-display text-sm sm:text-base font-bold">
                        {feat.title}
                      </h4>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-morning-sub dark:text-dusk-sub leading-relaxed list-disc pl-4">
                        {feat.points.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Slash Commands */}
            {activeChapter.commands.length > 0 && (
              <section aria-labelledby="guide-commands-heading" className="space-y-4">
                <h3
                  id="guide-commands-heading"
                  className="font-display text-lg sm:text-xl font-bold tracking-tight"
                >
                  Commands
                </h3>
                <div className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface divide-y divide-morning-border/70 dark:divide-dusk-border/70">
                  {activeChapter.commands.map((cmd) => {
                    const isCopied = copiedCmd === cmd.syntax;
                    return (
                      <div
                        key={cmd.syntax}
                        className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <code className="text-xs sm:text-[13px] font-mono font-semibold text-pine-700 dark:text-amber-gold break-all">
                            {cmd.syntax}
                          </code>
                          <p className="text-xs text-morning-sub dark:text-dusk-sub">
                            {cmd.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCommand(cmd.syntax)}
                          aria-label={`Copy command ${cmd.syntax}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-muted hover:bg-morning-muted dark:hover:bg-dusk-border text-[11px] font-medium shrink-0 self-start sm:self-center cursor-pointer transition-colors"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-pine-700 dark:text-emerald-400" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Troubleshooting */}
            {activeChapter.troubleshooting.length > 0 && (
              <section aria-labelledby="guide-troubleshooting-heading" className="space-y-4">
                <h3
                  id="guide-troubleshooting-heading"
                  className="font-display text-lg sm:text-xl font-bold tracking-tight"
                >
                  Troubleshooting Common Issues
                </h3>
                <div className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface overflow-hidden">
                  <dl className="divide-y divide-morning-border/70 dark:divide-dusk-border/70">
                    {activeChapter.troubleshooting.map((item, i) => (
                      <div key={i} className="p-4 sm:grid sm:grid-cols-12 sm:gap-4 space-y-1 sm:space-y-0">
                        <dt className="sm:col-span-5 text-xs sm:text-sm font-bold text-morning-ink dark:text-dusk-ink">
                          {item.problem}
                        </dt>
                        <dd className="sm:col-span-7 text-xs sm:text-sm text-morning-sub dark:text-dusk-sub leading-relaxed">
                          {item.fix}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </section>
            )}

            {/* Matching In-Game Book Card */}
            <section
              aria-labelledby="guide-ingame-book-heading"
              className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-muted/60 dark:bg-dusk-muted/60 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub">
                  Matching In-Game Mod Book · {activeChapter.inGameBook.pageCount} pages
                </div>
                <h3
                  id="guide-ingame-book-heading"
                  className="font-display text-base sm:text-lg font-bold"
                >
                  {activeChapter.inGameBook.title}
                </h3>
                <p className="text-xs sm:text-sm text-morning-sub dark:text-dusk-sub leading-relaxed">
                  {activeChapter.inGameBook.howToGet}
                </p>
              </div>
              <div className="shrink-0 flex flex-col items-start sm:items-end gap-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub">
                  {activeChapter.inGameBook.status === 'custom_screen' ? 'Interactive GUI Book' : 'Written Book'}
                </span>
                <code className="px-2.5 py-1.5 rounded-md border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-xs font-mono font-semibold text-pine-700 dark:text-amber-gold">
                  {activeChapter.inGameBook.itemOrCommand}
                </code>
              </div>
            </section>

            {/* Footer Previous / Next Chapter Pagination */}
            <footer className="pt-6 border-t border-morning-border dark:border-dusk-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {prevChapter ? (
                <button
                  type="button"
                  onClick={() => handleSelectChapter(prevChapter.id)}
                  className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface hover:bg-morning-muted dark:hover:bg-dusk-muted text-left transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-morning-sub dark:text-dusk-sub shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub">
                      Previous · {prevChapter.chapterNumber}
                    </div>
                    <div className="text-sm font-bold truncate">{prevChapter.shortTitle}</div>
                  </div>
                </button>
              ) : (
                <div />
              )}

              {nextChapter ? (
                <button
                  type="button"
                  onClick={() => handleSelectChapter(nextChapter.id)}
                  className="flex items-center justify-end gap-2.5 px-4 py-3 rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface hover:bg-morning-muted dark:hover:bg-dusk-muted text-right transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub">
                      Next · {nextChapter.chapterNumber}
                    </div>
                    <div className="text-sm font-bold truncate">{nextChapter.shortTitle}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-morning-sub dark:text-dusk-sub shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1e3a5f] hover:bg-[#162d4b] dark:bg-amber-gold dark:hover:bg-[#ecc46c] dark:text-[#111923] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Finish Reading
                </button>
              )}
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
