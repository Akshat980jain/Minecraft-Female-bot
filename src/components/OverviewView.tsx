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
import { VillagerViewer3D } from './VillagerViewer3D';

interface OverviewViewProps {
  config: ModConfig;
  completedSteps: number[];
  onToggleStep: (id: number) => void;
  onNavigate: (tab: StudioTab, focusFile?: string) => void;
  customTextureUrl: string | null;
  darkMode: boolean;
  onOpenBuildGuide: () => void;
}

export function OverviewView({
  config,
  completedSteps,
  onToggleStep,
  onNavigate,
  customTextureUrl,
  darkMode,
  onOpenBuildGuide,
}: OverviewViewProps) {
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
    <div className="space-y-10">
      {/* Top 2-column Hero Summary + Live 3D Quick Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Minecraft {config.minecraftVersion} · Fabric Loader {config.fabricLoaderVersion} · Java {config.javaTarget} · Loom {config.loomVersion}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              Villager Gender Mod Workspace
            </h1>
            <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
              Your complete Fabric {config.minecraftVersion} mod starter, 3D model inspector, UV map converter, and persistence test lab — audited against your uploaded <span className="font-mono text-sm text-slate-900 dark:text-slate-100">Female-Base-img_7d7eb709.png</span> and build plan PDFs.
            </p>
          </div>

          {/* 4-column unboxed spec strip separated by hairlines */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Texture Size</div>
              <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                64×64
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Player UV detected</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Spawn Split</div>
              <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {config.femaleChance}/{100 - config.femaleChance}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Female / Male</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Nametag Mode</div>
              <div className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100 capitalize">
                {config.nametagMode}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {config.maleSymbol} / {config.femaleSymbol}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Build Progress</div>
              <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-pine-700 dark:text-emerald-400">
                {completedSteps.length}/{PLAN_STEPS.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {progressPct}% complete
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('inspector')}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-pine-700 hover:bg-pine-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open 3D Inspector
            </button>
            <button
              type="button"
              onClick={() => onNavigate('uv')}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fix UV Mapping
            </button>
            <button
              type="button"
              onClick={onOpenBuildGuide}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How to Build .JAR
            </button>
            <button
              type="button"
              onClick={() => onNavigate('code', 'VillagerMixin.java')}
              className="px-4 py-2 text-sm font-medium text-pine-700 dark:text-emerald-400 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
            >
              View 26.2 Mixins <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-2">
          <VillagerViewer3D
            renderStrategy={config.renderStrategy}
            profession="none"
            nametagMode="always"
            maleSymbol={config.maleSymbol}
            femaleSymbol={config.femaleSymbol}
            compareMode={true}
            customTextureUrl={customTextureUrl}
            hideFemaleProfessionOverlays={config.hideFemaleProfessionOverlays}
            skinPalette={config.skinPalette}
            heightClass="h-[310px] lg:h-full lg:min-h-[310px]"
            compact={true}
            darkMode={darkMode}
          />
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span>
              Source: <code className="text-slate-700 dark:text-slate-300">{customTextureUrl ? 'Custom PNG' : 'Female-Base-img_7d7eb709.png'}</code>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('uv')}
              className="text-pine-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Inspect raw 64×64 sheet
            </button>
          </div>
        </div>
      </section>

      {/* Audit Findings Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
              Asset &amp; Compatibility Audit
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Four findings discovered by inspecting your uploaded PNG pixels and checking Minecraft 26.2 Fabric mappings.
            </p>
          </div>
          <img
            src={thumbnailUrl}
            alt="Female base texture thumbnail with active palette"
            className="w-10 h-10 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pixelated"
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
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-sky-600 dark:text-sky-400';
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
                className="flex flex-col justify-between gap-4 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
                    <span className={iconColor}>{severityLabel}</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {finding.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {finding.detail}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
                    {finding.severity === 'resolved' ? 'Status: ' : 'Resolution: '}
                    {finding.resolution}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate(finding.targetTab, finding.targetFile)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-pine-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    {finding.actionLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive 8-Step Build Plan Checklist */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
              8-Step Build Plan
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Synced from your plan and explanation guides. Progress saves automatically in your browser.
            </p>
          </div>
          <div className="flex items-center gap-3 min-w-[200px]">
            <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-pine-700 dark:bg-emerald-500 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
              {completedSteps.length} / {PLAN_STEPS.length} done
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {PLAN_STEPS.map((step) => {
            const done = completedSteps.includes(step.id);
            const open = expandedStep === step.id;
            return (
              <div key={step.id} className="transition-colors">
                <div className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <button
                    type="button"
                    aria-label={done ? `Mark step ${step.id} incomplete` : `Mark step ${step.id} complete`}
                    aria-pressed={done}
                    onClick={() => onToggleStep(step.id)}
                    className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors cursor-pointer ${
                      done
                        ? 'bg-pine-700 border-pine-700 text-white'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-pine-600'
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
                        className={`text-sm font-medium ${
                          done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {step.id}. {step.title}
                      </span>
                      <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 ml-2">
                        — {step.summary}
                      </span>
                    </div>
                    {open ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                </div>

                {open && (
                  <div className="px-4 pb-4 pt-1 pl-12 space-y-3 bg-slate-50/70 dark:bg-slate-800/30">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        Why it matters:
                      </span>{' '}
                      {step.whyItMatters}
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
                      {step.tasks.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    {step.mc26Note && (
                      <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                        MC 26.2 note: {step.mc26Note}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate(step.targetTab, step.targetFile)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-pine-700 dark:text-emerald-400 hover:underline cursor-pointer"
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
