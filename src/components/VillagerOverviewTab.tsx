import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  XCircle,
} from 'lucide-react';
import type { ModConfig, StudioTab } from '../types/mod';
import { getTabActionLabel } from '../utils/navigation';
import { FEMALE_BASE_TEXTURE_URL, getAuditFindings, PLAN_STEPS } from '../utils/planData';
import {
  createRecoloredSkinCanvas,
  extractRgbaFromImage,
  loadImageFromUrl,
} from '../utils/proceduralTextures';

interface VillagerOverviewTabProps {
  config: ModConfig;
  completedSteps: number[];
  onToggleStep: (id: number) => void;
  onNavigate: (tab: StudioTab, focusFile?: string) => void;
  customTextureUrl: string | null;
  onOpenBuildGuide: () => void;
}

export function VillagerOverviewTab({
  config,
  completedSteps,
  onToggleStep,
  onNavigate,
  customTextureUrl,
  onOpenBuildGuide,
}: VillagerOverviewTabProps) {
  const [expandedStep, setExpandedStep] = useState<number | null>(1);
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(
    customTextureUrl || FEMALE_BASE_TEXTURE_URL,
  );
  const progressPct = Math.round((completedSteps.length / PLAN_STEPS.length) * 100);
  const findings = getAuditFindings(config);

  useEffect(() => {
    let cancelled = false;
    const src = customTextureUrl || FEMALE_BASE_TEXTURE_URL;
    if (!config.skinPalette?.enabled) {
      setThumbnailUrl(src);
      return;
    }
    loadImageFromUrl(src)
      .then((img) => {
        if (cancelled) return;
        const { rgba, width, height } = extractRgbaFromImage(img);
        const { dataUrl } = createRecoloredSkinCanvas(rgba, width, height, config.skinPalette);
        setThumbnailUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setThumbnailUrl(src);
      });
    return () => {
      cancelled = true;
    };
  }, [customTextureUrl, config.skinPalette]);

  return (
    <div className="space-y-8">
      {/* Unboxed Spec KPI Strip */}
      <section className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub">Texture Size</div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-morning-ink dark:text-dusk-ink">
              64×64
            </div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub">Player UV detected</div>
          </div>
          <div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub">Spawn Split</div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-morning-ink dark:text-dusk-ink">
              {config.femaleChance}/{100 - config.femaleChance}
            </div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub">Female / Male</div>
          </div>
          <div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub">Nametag Mode</div>
            <div className="mt-1 text-lg font-bold text-morning-ink dark:text-dusk-ink capitalize">
              {config.nametagMode}
            </div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub font-mono">
              {config.maleSymbol} / {config.femaleSymbol}
            </div>
          </div>
          <div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub">Build Progress</div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-pine-700 dark:text-emerald-400">
              {completedSteps.length}/{PLAN_STEPS.length}
            </div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub tabular-nums">
              {progressPct}% complete
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-morning-border dark:border-dusk-border">
          <button
            type="button"
            onClick={() => onNavigate('inspector')}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-pine-700 hover:bg-pine-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open 3D Inspector
          </button>
          <button
            type="button"
            onClick={() => onNavigate('uv')}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fix UV Mapping
          </button>
          <button
            type="button"
            onClick={onOpenBuildGuide}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            How to Build .JAR
          </button>
          <button
            type="button"
            onClick={() => onNavigate('code', 'VillagerMixin.java')}
            className="px-2 py-2 text-xs font-semibold text-pine-700 dark:text-emerald-400 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
          >
            View 26.2 Mixins <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Asset & Compatibility Audit */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-morning-ink dark:text-dusk-ink">
              Asset &amp; Compatibility Audit
            </h2>
            <p className="text-sm text-morning-sub dark:text-dusk-sub">
              Four findings inspected from your uploaded PNG pixels and Minecraft {config.minecraftVersion} Fabric mappings.
            </p>
          </div>
          <img
            src={thumbnailUrl}
            alt="Female base texture thumbnail with active palette"
            className="w-10 h-10 rounded-lg border border-morning-border dark:border-dusk-border bg-white dark:bg-dusk-muted pixelated"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {findings.map((finding) => {
            const Icon =
              finding.severity === 'resolved'
                ? CheckCircle2
                : finding.severity === 'critical'
                  ? XCircle
                  : finding.severity === 'warning'
                    ? AlertTriangle
                    : Info;
            const iconColor =
              finding.severity === 'resolved'
                ? 'text-pine-700 dark:text-emerald-400'
                : finding.severity === 'critical'
                  ? 'text-red-600 dark:text-red-400'
                  : finding.severity === 'warning'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-sky-700 dark:text-sky-400';
            const severityLabel =
              finding.severity === 'resolved'
                ? 'Resolved'
                : finding.severity === 'critical'
                  ? 'Critical'
                  : finding.severity === 'warning'
                    ? 'Warning'
                    : 'IDE Check';

            return (
              <div
                key={finding.id}
                className="flex flex-col justify-between gap-4 p-5 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-morning-sub dark:text-dusk-sub">
                    <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
                    <span className={iconColor}>{severityLabel}</span>
                  </div>
                  <h3 className="text-base font-bold text-morning-ink dark:text-dusk-ink">
                    {finding.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-morning-sub dark:text-dusk-sub">
                    {finding.detail}
                  </p>
                  <p className="text-xs leading-relaxed text-morning-sub/90 dark:text-dusk-sub/90 pt-1">
                    {finding.severity === 'resolved' ? 'Status: ' : 'Resolution: '}
                    {finding.resolution}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(finding.targetTab, finding.targetFile)}
                  className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-pine-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {finding.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive 8-Step Build Plan Checklist */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-morning-ink dark:text-dusk-ink">
              8-Step Build Plan
            </h2>
            <p className="text-sm text-morning-sub dark:text-dusk-sub">
              Progress saves automatically in your browser.
            </p>
          </div>
          <div className="flex items-center gap-3 min-w-[200px]">
            <div className="flex-1 h-2 rounded-full bg-morning-muted dark:bg-dusk-muted overflow-hidden">
              <div
                className="h-full bg-pine-700 dark:bg-emerald-500 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-xs font-mono tabular-nums text-morning-sub dark:text-dusk-sub whitespace-nowrap">
              {completedSteps.length} / {PLAN_STEPS.length} done
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface divide-y divide-morning-border dark:divide-dusk-border overflow-hidden">
          {PLAN_STEPS.map((step) => {
            const done = completedSteps.includes(step.id);
            const open = expandedStep === step.id;
            return (
              <div key={step.id}>
                <div className="flex items-center gap-3 px-4 py-3.5 hover:bg-morning-muted/50 dark:hover:bg-dusk-muted/50 transition-colors">
                  <button
                    type="button"
                    aria-label={done ? `Mark step ${step.id} incomplete` : `Mark step ${step.id} complete`}
                    aria-pressed={done}
                    onClick={() => onToggleStep(step.id)}
                    className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors cursor-pointer ${
                      done
                        ? 'bg-pine-700 border-pine-700 text-white'
                        : 'border-morning-border dark:border-dusk-border bg-white dark:bg-dusk-canvas hover:border-pine-600'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedStep(open ? null : step.id)}
                    aria-expanded={open}
                    className="flex-1 flex items-center justify-between gap-3 text-left min-w-0 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <span
                        className={`text-sm font-semibold ${
                          done
                            ? 'line-through text-morning-sub/60 dark:text-dusk-sub/60'
                            : 'text-morning-ink dark:text-dusk-ink'
                        }`}
                      >
                        {step.id}. {step.title}
                      </span>
                      <span className="hidden sm:inline text-xs text-morning-sub dark:text-dusk-sub ml-2">
                        — {step.summary}
                      </span>
                    </div>
                    {open ? (
                      <ChevronDown className="w-4 h-4 text-morning-sub shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-morning-sub shrink-0" />
                    )}
                  </button>
                </div>

                {open && (
                  <div className="px-4 pb-4 pt-1 pl-12 space-y-3 bg-morning-muted/35 dark:bg-dusk-muted/35">
                    <p className="text-sm text-morning-ink dark:text-dusk-ink">
                      <span className="font-semibold">Why it matters:</span> {step.whyItMatters}
                    </p>
                    <ul className="space-y-1 text-xs text-morning-sub dark:text-dusk-sub list-disc pl-4">
                      {step.tasks.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    {step.mc26Note && (
                      <p className="text-xs font-mono text-morning-sub dark:text-dusk-sub">
                        MC 26.2 note: {step.mc26Note}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate(step.targetTab, step.targetFile)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-pine-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {getTabActionLabel(step.targetTab, step.targetFile)}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
