import { useMemo, useState } from 'react';
import { formatMinecraftIdLabel } from '../data/modGuideCatalog';
import type { RawGuideRecipe } from '../data/modGuideRecipes';
import { resolveModRecipeVisual } from '../utils/recipeIconMap';
import { CraftingIcon } from './CraftingIcon';

interface CraftingGridCardProps {
  recipe: RawGuideRecipe;
  variants?: readonly RawGuideRecipe[];
  groupTitle?: string;
  selectorLabel?: string;
  variantSuffix?: string;
  highlighted?: boolean;
  cardId?: string;
}

function formatVariantOptionLabel(recipeId: string, suffix?: string): string {
  if (suffix === 'Double Bed') {
    const clean = recipeId.replace(/_double_bed$/, '');
    return `${formatMinecraftIdLabel(clean)} Double Bed`;
  }
  return formatMinecraftIdLabel(recipeId);
}

export function CraftingGridCard({
  recipe,
  variants,
  groupTitle,
  selectorLabel,
  variantSuffix,
  highlighted = false,
  cardId,
}: CraftingGridCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState(recipe.id);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const activeRecipe = useMemo(() => {
    if (!variants || variants.length === 0) return recipe;
    return variants.find((v) => v.id === selectedVariantId) ?? recipe;
  }, [variants, selectedVariantId, recipe]);

  const slots = useMemo(() => {
    const grid: (string | null)[] = Array(9).fill(null);
    const activePattern: readonly string[] | undefined = activeRecipe.pattern;
    const activeKey: Readonly<Record<string, string>> | undefined = activeRecipe.key;
    if (activeRecipe.type === 'shaped' && activePattern && activeKey) {
      for (let r = 0; r < Math.min(3, activePattern.length); r++) {
        const patternRow: string = activePattern[r] ?? '';
        for (let c = 0; c < Math.min(3, patternRow.length); c++) {
          const ch: string = patternRow[c] ?? '';
          if (ch && ch !== ' ' && activeKey[ch]) {
            grid[r * 3 + c] = activeKey[ch];
          }
        }
      }
    } else if (activeRecipe.ingredients) {
      for (let i = 0; i < Math.min(9, activeRecipe.ingredients.length); i++) {
        grid[i] = activeRecipe.ingredients[i];
      }
    }
    return grid;
  }, [activeRecipe]);

  const ingredientTotals = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of slots) {
      if (!item) continue;
      counts.set(item, (counts.get(item) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([id, count]) => ({
      id,
      count,
      label: formatMinecraftIdLabel(id),
    }));
  }, [slots]);

  const outputName = formatMinecraftIdLabel(activeRecipe.resultId);
  const outputLabel = variants && variants.length > 1
    ? `${outputName} (${variants.length} variants)`
    : outputName;

  const isShaped = activeRecipe.type === 'shaped';
  const resultVisual = resolveModRecipeVisual(activeRecipe.resultId);

  return (
    <article
      id={cardId}
      className={`rounded-xl border p-4 sm:p-5 transition-colors bg-morning-surface dark:bg-dusk-surface flex flex-col gap-4 ${
        highlighted
          ? 'border-pine-700 dark:border-amber-gold ring-2 ring-pine-700/20 dark:ring-amber-gold/25'
          : 'border-morning-border dark:border-dusk-border'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-display text-sm sm:text-base font-bold text-morning-ink dark:text-dusk-ink leading-snug">
            {variants && variants.length > 1 ? (groupTitle ?? 'Double Bed (Any Color)') : outputName}
          </h4>
          <p className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub truncate mt-0.5">
            {activeRecipe.resultId}
          </p>
        </div>
        <span className="text-[11px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub whitespace-nowrap shrink-0">
          {isShaped ? '3×3 Shaped' : 'Shapeless'}
        </span>
      </div>

      {/* Optional Color/Variant Selector (double beds & golem spawn eggs) */}
      {variants && variants.length > 1 && (
        <div className="space-y-1.5">
          <label
            htmlFor={`${cardId ?? activeRecipe.id}-variant`}
            className="text-[11px] font-medium text-morning-sub dark:text-dusk-sub block"
          >
            {selectorLabel ?? `Choose bed wool color (${variants.length} matching recipes):`}
          </label>
          <select
            id={`${cardId ?? activeRecipe.id}-variant`}
            value={activeRecipe.id}
            onChange={(e) => setSelectedVariantId(e.target.value)}
            className="w-full sm:w-auto rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-muted px-2.5 py-1.5 text-xs font-medium text-morning-ink dark:text-dusk-ink focus-visible:outline-2 focus-visible:outline-pine-700 dark:focus-visible:outline-amber-gold"
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {formatVariantOptionLabel(v.id, variantSuffix)}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Authentic Minecraft Beveled Crafting Table Matrix + Real Output Image */}
      <div className="rounded-lg border border-[#555555] bg-[#c6c6c6] p-3 shadow-[inset_2px_2px_0_#ffffff,inset_-2px_-2px_0_#7a7a7a]">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-start gap-3">
          {/* 3x3 Crafting Slots */}
          <div
            role="grid"
            aria-label={`Crafting grid for ${outputLabel}`}
            className="grid grid-cols-3 gap-[2px] shrink-0"
          >
            {slots.map((slotId, index) => {
              const fullName = slotId ? formatMinecraftIdLabel(slotId) : 'Empty slot';
              return (
                <div
                  key={index}
                  role="gridcell"
                  title={fullName}
                  aria-label={fullName}
                  onMouseEnter={() => slotId && setHoveredLabel(fullName)}
                  onMouseLeave={() => setHoveredLabel(null)}
                  className="w-12 h-12 sm:w-13 sm:h-13 bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-r-2 border-b-2 border-r-[#ffffff] border-b-[#ffffff] flex items-center justify-center hover:bg-[#9c9c9c] transition-colors"
                >
                  {slotId && (
                    <CraftingIcon itemId={slotId} size={34} label={fullName} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Minecraft crafting arrow */}
          <svg
            width="28"
            height="22"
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

          {/* Large Output Slot showing the exact created Block/Item image */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div
              title={`${outputName} ×${activeRecipe.resultCount}`}
              onMouseEnter={() => setHoveredLabel(`${outputName} (Result ×${activeRecipe.resultCount})`)}
              onMouseLeave={() => setHoveredLabel(null)}
              className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-r-2 border-b-2 border-r-[#ffffff] border-b-[#ffffff] flex items-center justify-center"
            >
              <CraftingIcon itemId={activeRecipe.resultId} size={resultVisual?.kind === 'cube' ? 56 : 48} label={outputName} />
              {activeRecipe.resultCount > 1 && (
                <span className="absolute bottom-0.5 right-1 font-mono text-xs font-extrabold text-white drop-shadow-[1px_1px_0_#1a1a1a] tabular-nums">
                  {activeRecipe.resultCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono font-bold text-[#3f3f3f] tabular-nums">
              {resultVisual?.kind === 'cube' ? '3D Block' : resultVisual?.kind === 'double_bed' ? '4×4 Bed' : `×${activeRecipe.resultCount}`}
            </span>
          </div>
        </div>

        {/* Live slot hover caption (like Minecraft tooltip bar) */}
        <div className="mt-2 h-4 flex items-center justify-between text-[11px] font-mono text-[#333333] truncate">
          <span className="truncate">
            {hoveredLabel ?? 'Hover any slot to inspect item'}
          </span>
          {resultVisual?.kind === 'cube' && (
            <span className="hidden sm:inline text-[10px] text-[#4c4c4c] shrink-0 ml-2">
              Real mod texture
            </span>
          )}
        </div>
      </div>

      {/* Ingredient Totals with Mini Pixel Icons */}
      <div className="pt-2.5 border-t border-morning-border/70 dark:border-dusk-border/70">
        <div className="text-[10px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub mb-2">
          Materials Required
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-morning-ink dark:text-dusk-ink">
          {ingredientTotals.map((ing) => (
            <li key={ing.id} className="flex items-center justify-between gap-2 min-w-0">
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded-sm bg-[#8b8b8b]/25 dark:bg-white/10 flex items-center justify-center shrink-0">
                  <CraftingIcon itemId={ing.id} size={16} label={ing.label} />
                </span>
                <span className="truncate" title={ing.id}>
                  {ing.label}
                </span>
              </span>
              <span className="font-mono text-[11px] text-morning-sub dark:text-dusk-sub tabular-nums shrink-0">
                ×{ing.count}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
