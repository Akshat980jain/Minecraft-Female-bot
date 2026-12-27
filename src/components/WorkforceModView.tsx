import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Code2,
  Copy,
  Download,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  Sliders,
  UserCheck,
} from 'lucide-react';
import {
  SPECIALIST_SPECS,
  WORKFORCE_GUILDS,
  type SpecialistSpec,
  type WorkforceGuild,
  type WorkforceModConfig,
} from '../types/workforceMod';
import { generateWorkforceModFiles } from '../utils/workforceModGenerator';
import {
  WORKFORCE_TEXTURE_SPECS,
  renderWorkforceTextureDataUrl,
} from '../utils/workforceTextures';
import { ModSpaceHeader } from './ModSpaceHeader';

interface WorkforceModViewProps {
  config: WorkforceModConfig;
  onChange: (next: WorkforceModConfig) => void;
  onOpenZipPreview: () => void;
  onExportZip: () => void;
  isExporting: boolean;
}

type WorkforceSubTab = 'roster' | 'guis' | 'guide' | 'textures' | 'cicd' | 'code';

const GUIDE_PAGES = [
  'Contents & Overview',
  'Quick Start & Codex Recipe',
  'Engineering Guild (5)',
  'Logistics Guild (5)',
  'Nature Guild (4)',
  'Defense & Lore Guild (4)',
  'Workstation & Worker GUIs',
  'Commands & GitHub .jar CI',
] as const;

function prettyItem(id: string): string {
  return id
    .replace(/^#?minecraft:/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function RecipePreview({ spec }: { spec: SpecialistSpec }) {
  const cells: string[] = [];
  for (let r = 0; r < 3; r++) {
    const row = spec.recipePattern[r] ?? '   ';
    for (let c = 0; c < 3; c++) {
      const ch = row[c] ?? ' ';
      cells.push(ch === ' ' ? '' : prettyItem(spec.recipeKey[ch] ?? ''));
    }
  }
  return (
    <div className="grid grid-cols-3 gap-1 w-fit">
      {cells.map((label, i) => (
        <div
          key={`${spec.id}-c${i}`}
          className="w-16 h-10 rounded border border-[#c8bfb0] dark:border-[#3c4b60] bg-[#ece6da] dark:bg-[#223042] flex items-center justify-center text-center px-1 text-[9px] font-medium text-[#2c261e] dark:text-[#e6ecf2] leading-tight"
        >
          {label || '—'}
        </div>
      ))}
    </div>
  );
}

export function WorkforceModView({
  config,
  onChange,
  onOpenZipPreview,
  onExportZip,
  isExporting,
}: WorkforceModViewProps) {
  const [subTab, setSubTab] = useState<WorkforceSubTab>('roster');
  const [guildFilter, setGuildFilter] = useState<'all' | WorkforceGuild>('all');
  const [textureFilter, setTextureFilter] = useState<'all' | 'workstation_top' | 'workstation_side' | 'villager'>('all');
  const [selectedId, setSelectedId] = useState<string>(SPECIALIST_SPECS[0].id);
  const [guidePage, setGuidePage] = useState<number>(0);
  const [textures, setTextures] = useState<Record<string, string>>({});
  const [selectedFile, setSelectedFile] = useState<string>('VillageWorkforceMod.java');
  const [copiedCi, setCopiedCi] = useState<boolean>(false);

  // Interactive simulated GUI state per specialist
  const [paramState, setParamState] = useState<Record<string, Record<string, string | number | boolean>>>(() => {
    const init: Record<string, Record<string, string | number | boolean>> = {};
    for (const s of SPECIALIST_SPECS) {
      init[s.id] = {};
      for (const c of s.controls) init[s.id][c.id] = c.defaultValue;
    }
    return init;
  });
  const [stationState, setStationState] = useState<
    Record<string, { active: boolean; cycles: number; pausedWorker: boolean; log: string }>
  >(() => {
    const init: Record<string, { active: boolean; cycles: number; pausedWorker: boolean; log: string }> = {};
    for (const s of SPECIALIST_SPECS) {
      init[s.id] = {
        active: true,
        cycles: 0,
        pausedWorker: false,
        log: `Ready at ${s.workstationName} — press ${s.primaryAction}.`,
      };
    }
    return init;
  });

  useEffect(() => {
    const map: Record<string, string> = {};
    for (const spec of WORKFORCE_TEXTURE_SPECS) {
      const url = renderWorkforceTextureDataUrl(spec.id);
      if (url) map[spec.id] = url;
    }
    setTextures(map);
  }, []);

  const generatedFiles = useMemo(() => generateWorkforceModFiles(config), [config]);
  const activeFile = generatedFiles.find((f) => f.name === selectedFile) ?? generatedFiles[0];
  const ciFile = generatedFiles.find((f) => f.path === '.github/workflows/build.yml');

  const activeSpec = SPECIALIST_SPECS.find((s) => s.id === selectedId) ?? SPECIALIST_SPECS[0];
  const activeParams = paramState[activeSpec.id] ?? {};
  const activeStation = stationState[activeSpec.id];

  const filteredSpecialists =
    guildFilter === 'all'
      ? SPECIALIST_SPECS
      : SPECIALIST_SPECS.filter((s) => s.guild === guildFilter);

  const filteredTextures =
    textureFilter === 'all'
      ? WORKFORCE_TEXTURE_SPECS
      : WORKFORCE_TEXTURE_SPECS.filter((t) => t.kind === textureFilter);

  const updateParam = (specId: string, controlId: string, value: string | number | boolean) => {
    setParamState((prev) => ({
      ...prev,
      [specId]: { ...prev[specId], [controlId]: value },
    }));
    setStationState((prev) => ({
      ...prev,
      [specId]: { ...prev[specId], log: `Updated ${controlId.replace(/_/g, ' ')} → ${String(value)}` },
    }));
  };

  const runAction = (spec: SpecialistSpec, kind: 'primary' | 'secondary') => {
    setStationState((prev) => {
      const cur = prev[spec.id];
      const nextCycles = kind === 'primary' ? cur.cycles + 1 : cur.cycles;
      return {
        ...prev,
        [spec.id]: {
          ...cur,
          cycles: nextCycles,
          log:
            kind === 'primary'
              ? `${spec.primaryAction} completed (cycle #${nextCycles}).`
              : `${spec.secondaryAction} verified (${cur.cycles} cycles total).`,
        },
      };
    });
  };

  const copyWorkflow = async () => {
    if (!ciFile) return;
    try {
      await navigator.clipboard.writeText(ciFile.content);
      setCopiedCi(true);
      window.setTimeout(() => setCopiedCi(false), 2000);
    } catch {
      setCopiedCi(false);
    }
  };

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="workforce"
        title="Village Workforce Mod"
        subtitle="18 standalone specialist villager professions across Engineering, Logistics, Nature, and Defense & Lore — each with its own crafted workstation, custom pixel textures, interactive GUI panels, 8-page Codex, and GitHub Actions .jar build pipeline."
        metadata={`${config.modId} · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · 18 Jobs · ${WORKFORCE_TEXTURE_SPECS.length} PNGs`}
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
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A5F] hover:bg-[#152a46] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Building ZIP…' : 'Download Workforce ZIP'}
            </button>
          </>
        }
      />

      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-morning-border dark:border-dusk-border pb-3">
        {[
          { id: 'roster' as const, label: 'Specialists (18)', icon: Layers },
          { id: 'guis' as const, label: 'Interactive GUIs', icon: Sliders },
          { id: 'guide' as const, label: 'Guide Book (8)', icon: BookOpen },
          { id: 'textures' as const, label: `Textures (${WORKFORCE_TEXTURE_SPECS.length})`, icon: ImageIcon },
          { id: 'cicd' as const, label: 'CI/CD Pipeline', icon: GitBranch },
          { id: 'code' as const, label: `Generated Code (${generatedFiles.length})`, icon: Code2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#e8eff6] dark:bg-[#172838] border-[#1E3A5F] dark:border-[#DFB252] text-[#1E3A5F] dark:text-[#DFB252]'
                  : 'bg-morning-surface dark:bg-dusk-surface border-morning-border dark:border-dusk-border text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. Specialist Roster */}
      {subTab === 'roster' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setGuildFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                guildFilter === 'all'
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                  : 'bg-morning-surface dark:bg-dusk-surface text-morning-sub dark:text-dusk-sub border-morning-border dark:border-dusk-border'
              }`}
            >
              All Guilds (18)
            </button>
            {WORKFORCE_GUILDS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGuildFilter(g.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  guildFilter === g.id
                    ? 'text-white border-transparent'
                    : 'bg-morning-surface dark:bg-dusk-surface text-morning-sub dark:text-dusk-sub border-morning-border dark:border-dusk-border'
                }`}
                style={guildFilter === g.id ? { backgroundColor: g.accentHex } : undefined}
              >
                {g.shortLabel} ({SPECIALIST_SPECS.filter((s) => s.guild === g.id).length})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSpecialists.map((spec) => {
              const guild = WORKFORCE_GUILDS.find((g) => g.id === spec.guild);
              return (
                <article
                  key={spec.id}
                  className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
                          {spec.name}
                        </h3>
                        <p className="text-[11px] font-medium text-morning-sub dark:text-dusk-sub">
                          {spec.subtitle} · {spec.workstationName}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {textures[`ws_${spec.workstationId}_top`] && (
                          <img
                            src={textures[`ws_${spec.workstationId}_top`]}
                            alt={`${spec.workstationName} top`}
                            className="w-9 h-9 rounded border border-morning-border dark:border-dusk-border"
                            style={{ imageRendering: 'pixelated' }}
                          />
                        )}
                        {textures[`ws_${spec.workstationId}_side`] && (
                          <img
                            src={textures[`ws_${spec.workstationId}_side`]}
                            alt={`${spec.workstationName} side`}
                            className="w-9 h-9 rounded border border-morning-border dark:border-dusk-border"
                            style={{ imageRendering: 'pixelated' }}
                          />
                        )}
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-morning-sub dark:text-dusk-sub">
                      {spec.summary}
                    </p>

                    <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                      {spec.controls.map((c) => (
                        <span
                          key={c.id}
                          className="px-1.5 py-0.5 rounded bg-morning-muted dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink"
                        >
                          {c.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-morning-border/70 dark:border-dusk-border/70 flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wide"
                      style={{ color: guild?.accentHex }}
                    >
                      {guild?.shortLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(spec.id);
                        setSubTab('guis');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E3A5F] text-white text-[11px] font-semibold hover:bg-[#152a46] cursor-pointer"
                    >
                      <Sliders className="w-3 h-3" />
                      Open GUI
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Interactive Workstation & Worker GUI Preview */}
      {subTab === 'guis' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Selector rail */}
          <div className="lg:col-span-4 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-2 max-h-[540px] overflow-y-auto space-y-1">
            {SPECIALIST_SPECS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  s.id === activeSpec.id
                    ? 'bg-[#1E3A5F] text-white font-semibold'
                    : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-muted dark:hover:bg-dusk-muted hover:text-morning-ink dark:hover:text-dusk-ink'
                }`}
              >
                <span className="truncate">{s.name}</span>
                <span className="text-[10px] font-mono opacity-80 shrink-0">{s.workstationName}</span>
              </button>
            ))}
          </div>

          {/* Right: Simulated in-game Workstation Panel + Worker Panel */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl border-2 border-[#1E3A5F] bg-[#f4f1ea] dark:bg-[#151e29] overflow-hidden">
              <div
                className="px-4 py-2.5 flex items-center justify-between border-b-2 border-[#DFB252]"
                style={{ backgroundColor: WORKFORCE_GUILDS.find((g) => g.id === activeSpec.guild)?.accentHex }}
              >
                <span className="text-sm font-bold text-[#F4F1EA]">
                  {activeSpec.workstationName} · {activeSpec.name}
                </span>
                <span className="text-xs font-mono font-bold text-[#FDE68A]">
                  {activeStation.active ? 'ACTIVE' : 'PAUSED'}
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  {textures[`ws_${activeSpec.workstationId}_top`] && (
                    <img
                      src={textures[`ws_${activeSpec.workstationId}_top`]}
                      alt={activeSpec.workstationName}
                      className="w-14 h-14 rounded-lg border-2 border-[#c8bfb0]"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  )}
                  <div className="flex-1 min-w-[180px]">
                    <p className="text-xs text-[#2c261e] dark:text-[#e6edf4]">{activeSpec.summary}</p>
                    <p className="text-[11px] font-mono text-[#5e5649] dark:text-[#a8b6c4] mt-1">
                      Cycles Completed: {activeStation.cycles} · Status: {activeStation.log}
                    </p>
                  </div>
                </div>

                {/* Live role-specific controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeSpec.controls.map((c) => {
                    const val = activeParams[c.id] ?? c.defaultValue;
                    if (c.type === 'toggle') {
                      return (
                        <label
                          key={c.id}
                          className="rounded-xl border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1c2736] px-3 py-2.5 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <span className="font-semibold text-[#2c261e] dark:text-[#e6edf4]">{c.label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) => updateParam(activeSpec.id, c.id, e.target.checked)}
                            className="accent-[#1E3A5F] w-4 h-4"
                          />
                        </label>
                      );
                    }
                    if (c.type === 'select') {
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1c2736] px-3 py-2 space-y-1"
                        >
                          <span className="block text-[10px] font-bold uppercase text-[#5e5649] dark:text-[#a8b6c4]">
                            {c.label}
                          </span>
                          <select
                            value={String(val)}
                            onChange={(e) => updateParam(activeSpec.id, c.id, e.target.value)}
                            className="w-full rounded border border-[#c8bfb0] dark:border-[#3c4b60] bg-white dark:bg-[#131b26] px-2 py-1 text-xs font-medium text-[#2c261e] dark:text-[#e6edf4]"
                          >
                            {(c.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1c2736] px-3 py-2 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#2c261e] dark:text-[#e6edf4]">{c.label}</span>
                          <span className="font-mono font-bold text-[#1E3A5F] dark:text-[#DFB252]">
                            {String(val)}{c.unit ?? ''}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={c.min ?? 0}
                          max={c.max ?? 100}
                          value={Number(val)}
                          onChange={(e) => updateParam(activeSpec.id, c.id, Number(e.target.value))}
                          className="w-full accent-[#1E3A5F]"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setStationState((prev) => ({
                        ...prev,
                        [activeSpec.id]: {
                          ...prev[activeSpec.id],
                          active: !prev[activeSpec.id].active,
                          log: !prev[activeSpec.id].active ? 'Automated shifts resumed.' : 'Paused by player.',
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1E3A5F] text-xs font-semibold text-[#1E3A5F] dark:text-[#DFB252] dark:border-[#DFB252] cursor-pointer"
                  >
                    {activeStation.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {activeStation.active ? 'Pause Shift' : 'Start Shift'}
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction(activeSpec, 'primary')}
                    className="px-3.5 py-1.5 rounded-lg bg-[#1E3A5F] text-white text-xs font-semibold hover:bg-[#152a46] cursor-pointer"
                  >
                    {activeSpec.primaryAction}
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction(activeSpec, 'secondary')}
                    className="px-3 py-1.5 rounded-lg border border-[#c8bfb0] dark:border-[#3c4b60] text-xs font-semibold text-[#2c261e] dark:text-[#e6edf4] cursor-pointer"
                  >
                    {activeSpec.secondaryAction}
                  </button>
                </div>
              </div>
            </div>

            {/* Right-click Worker Panel + Recipe preview */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-morning-ink dark:text-dusk-ink">
                    <UserCheck className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#DFB252]" />
                    Right-Click Villager Panel
                  </span>
                  <span className={`text-[10px] font-mono font-bold ${activeStation.pausedWorker ? 'text-[#B23A2A]' : 'text-[#15803D]'}`}>
                    {activeStation.pausedWorker ? 'PAUSED' : 'WORKING'}
                  </span>
                </div>
                <p className="text-xs text-morning-sub dark:text-dusk-sub">
                  {activeSpec.name} ({activeSpec.subtitle}) · Linked to {activeSpec.workstationName}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setStationState((prev) => ({
                        ...prev,
                        [activeSpec.id]: {
                          ...prev[activeSpec.id],
                          pausedWorker: !prev[activeSpec.id].pausedWorker,
                        },
                      }))
                    }
                    className="px-3 py-1 rounded-lg bg-[#1E3A5F] text-white text-xs font-semibold cursor-pointer"
                  >
                    {activeStation.pausedWorker ? 'Resume Worker' : 'Pause Worker'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStationState((prev) => ({
                        ...prev,
                        [activeSpec.id]: { ...prev[activeSpec.id], log: `Recalled ${activeSpec.name} to ${activeSpec.workstationName}.` },
                      }))
                    }
                    className="px-3 py-1 rounded-lg border border-morning-border dark:border-dusk-border text-xs font-semibold cursor-pointer"
                  >
                    Return to Station
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-4 space-y-2.5">
                <span className="text-xs font-bold text-morning-ink dark:text-dusk-ink">
                  Crafting Recipe: {activeSpec.workstationName}
                </span>
                <RecipePreview spec={activeSpec} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Studio Guide Book (8 Pages matching WorkforceCodexScreen.java) */}
      {subTab === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <nav className="lg:col-span-4 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-3 space-y-1">
            <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-[#1E3A5F] dark:text-[#DFB252]">
              <BookOpen className="w-3.5 h-3.5" />
              8-Page Workforce Codex
            </div>
            {GUIDE_PAGES.map((title, idx) => (
              <button
                key={title}
                type="button"
                onClick={() => setGuidePage(idx)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer ${
                  guidePage === idx
                    ? 'bg-[#1E3A5F] text-white'
                    : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-muted dark:hover:bg-dusk-muted'
                }`}
              >
                <span>{idx + 1}. {title}</span>
                <span className="font-mono text-[10px] opacity-80">p.{idx + 1}</span>
              </button>
            ))}
          </nav>

          <div className="lg:col-span-8 rounded-2xl border-2 border-[#1E3A5F] bg-[#f4f1ea] dark:bg-[#141d28] overflow-hidden flex flex-col justify-between">
            <div>
              <div className="bg-[#1E3A5F] px-5 py-3 flex items-center justify-between border-b-2 border-[#DFB252]">
                <h3 className="text-sm font-bold text-[#F4F1EA]">
                  {guidePage + 1}. {GUIDE_PAGES[guidePage]}
                </h3>
                <span className="text-xs font-mono text-[#DFB252]">
                  Page {guidePage + 1} / {GUIDE_PAGES.length}
                </span>
              </div>
              <div className="p-6 text-sm text-[#2c261e] dark:text-[#e6edf4] space-y-3">
                {guidePage === 0 && (
                  <div className="space-y-4">
                    <p className="leading-relaxed">
                      <strong>Village Workforce</strong> adds 18 standalone specialist villagers in 4 guilds with custom pixel textures, interactive GUIs, persistent JSON storage, and a GitHub Actions workflow that builds the ready-to-install Minecraft 26.2 <code>.jar</code>.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {WORKFORCE_GUILDS.map((g, idx) => {
                        const count = SPECIALIST_SPECS.filter((s) => s.guild === g.id).length;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setGuidePage(idx + 2)}
                            className="text-left rounded-lg border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-3 hover:border-[#1E3A5F] dark:hover:border-[#DFB252] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#1E3A5F] dark:text-[#DFB252]">
                                {g.shortLabel} Guild
                              </span>
                              <span className="text-[11px] font-mono text-[#6c6355] dark:text-[#98a8bc]">
                                {count} jobs · p.{idx + 3}
                              </span>
                            </div>
                            <p className="text-xs text-[#5e5649] dark:text-[#b4c2d0] mt-1 leading-snug">
                              {g.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                    <div className="rounded-lg border border-[#d6ccba] dark:border-[#334154] bg-[#f4efe3] dark:bg-[#151e2a] px-3.5 py-2.5 text-xs text-[#4b4338] dark:text-[#c7d3e0]">
                      <strong>Included in this standalone mod:</strong> 18 custom workstations · 18 villager robe overlays · 19 crafting recipes · 56 pixel PNG textures · Workstation &amp; Worker GUIs · <code>.github/workflows/build.yml</code>
                    </div>
                  </div>
                )}
                {guidePage === 1 && (
                  <div className="space-y-2 text-xs leading-relaxed">
                    <p><strong>Craft the Workforce Codex:</strong> Emerald (top), Paper + Book + Compass (middle), Gold Nugget (bottom).</p>
                    <p><strong>Quick Start:</strong> Craft any specialist workstation, place it near an unemployed villager, and right-click either the block or the villager to open its interactive GUI panel.</p>
                  </div>
                )}
                {guidePage >= 2 && guidePage <= 5 && (() => {
                  const g = WORKFORCE_GUILDS[guidePage - 2];
                  const members = SPECIALIST_SPECS.filter((s) => s.guild === g.id);
                  return (
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-[#5e5649] dark:text-[#b4c2d0]">{g.description}</p>
                      <div className="space-y-2">
                        {members.map((m) => (
                          <div key={m.id} className="rounded-lg border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-3 text-xs">
                            <div className="font-bold text-[#1E3A5F] dark:text-[#DFB252]">
                              {m.name} ({m.subtitle}) → {m.workstationName}
                            </div>
                            <div className="text-[#5e5649] dark:text-[#b4c2d0] mt-0.5">{m.summary}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
                {guidePage === 6 && (
                  <div className="space-y-2 text-xs leading-relaxed">
                    <p><strong>Workstation GUI:</strong> Every workstation exposes live buttons, cyclers, toggles, and numeric controls tuned specifically for that specialist's role, plus Start/Pause, its primary action, and a quick Guide button.</p>
                    <p><strong>Worker Villager GUI:</strong> Right-click any assigned specialist villager directly to pause, resume, check active status, or recall them back to their workstation.</p>
                  </div>
                )}
                {guidePage === 7 && (
                  <div className="space-y-2 text-xs font-mono">
                    <div>/workforce list — show all 18 loaded professions</div>
                    <div>/workforce status — count active stations & treasury emeralds</div>
                    <div>/workforce pauseall — pause every automated workstation</div>
                    <div>/workforce resumeall — resume every automated workstation</div>
                  </div>
                )}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-[#d6ccba] dark:border-[#334154] bg-[#ede8dd] dark:bg-[#192330] flex items-center justify-between">
              <button
                type="button"
                disabled={guidePage === 0}
                onClick={() => setGuidePage((p) => Math.max(0, p - 1))}
                className="px-3 py-1 rounded border border-[#1E3A5F] text-xs font-semibold text-[#1E3A5F] dark:text-[#DFB252] disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={guidePage === GUIDE_PAGES.length - 1}
                onClick={() => setGuidePage((p) => Math.min(GUIDE_PAGES.length - 1, p + 1))}
                className="px-3 py-1 rounded bg-[#1E3A5F] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Pixel Texture Gallery */}
      {subTab === 'textures' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all' as const, label: `All (${WORKFORCE_TEXTURE_SPECS.length})` },
              { id: 'workstation_top' as const, label: 'Workstation Tops (18)' },
              { id: 'workstation_side' as const, label: 'Workstation Sides (18)' },
              { id: 'villager' as const, label: 'Villager Overlays (18)' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTextureFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  textureFilter === f.id
                    ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                    : 'bg-morning-surface dark:bg-dusk-surface text-morning-sub dark:text-dusk-sub border-morning-border dark:border-dusk-border'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {filteredTextures.map((spec) => (
              <div
                key={spec.id}
                className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-2.5 flex flex-col items-center gap-2 text-center"
              >
                {textures[spec.id] && (
                  <img
                    src={textures[spec.id]}
                    alt={spec.label}
                    className="w-16 h-16 rounded border border-morning-border dark:border-dusk-border bg-[#e5e7eb] dark:bg-[#1e293b]"
                    style={{ imageRendering: 'pixelated' }}
                  />
                )}
                <span className="text-[10px] font-medium text-morning-ink dark:text-dusk-ink leading-tight">
                  {spec.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. CI/CD Pipeline & Mod Config */}
      {subTab === 'cicd' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3">
              <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
                Guild Toggles & Tuning
              </h3>
              {WORKFORCE_GUILDS.map((g) => (
                <label key={g.id} className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="font-medium text-morning-ink dark:text-dusk-ink">{g.label}</span>
                  <input
                    type="checkbox"
                    checked={config.enabledGuilds[g.id]}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        enabledGuilds: { ...config.enabledGuilds, [g.id]: e.target.checked },
                      })
                    }
                    className="accent-[#1E3A5F] w-4 h-4"
                  />
                </label>
              ))}
              <div className="pt-2 border-t border-morning-border dark:border-dusk-border space-y-1">
                <div className="flex justify-between text-xs">
                  <span>Workstation Cycle Interval</span>
                  <span className="font-mono font-bold text-[#1E3A5F] dark:text-[#DFB252]">
                    {config.tickIntervalSeconds}s
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  value={config.tickIntervalSeconds}
                  onChange={(e) => onChange({ ...config, tickIntervalSeconds: Number(e.target.value) })}
                  className="w-full accent-[#1E3A5F]"
                />
              </div>
            </div>
            <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-2 text-xs text-morning-sub dark:text-dusk-sub">
              <h4 className="font-bold text-morning-ink dark:text-dusk-ink">How GitHub Builds Your .jar</h4>
              <ol className="list-decimal pl-5 space-y-1">
                <li>Download the Workforce ZIP (or push the <code className="font-mono">villageworkforce-26.2/</code> folder).</li>
                <li>Push to GitHub — <code className="font-mono">.github/workflows/build.yml</code> triggers automatically.</li>
                <li>GitHub sets up Java 25, runs <code className="font-mono">./gradlew build</code>, and uploads the compiled <code className="font-mono">.jar</code> under Actions → Artifacts.</li>
              </ol>
            </div>
          </div>
          <div className="lg:col-span-7 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-morning-border dark:border-dusk-border flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-morning-sub dark:text-dusk-sub">
                .github/workflows/build.yml
              </span>
              <button
                type="button"
                onClick={copyWorkflow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-morning-border dark:border-dusk-border text-[11px] font-semibold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                {copiedCi ? 'Copied' : 'Copy YAML'}
              </button>
            </div>
            <pre className="p-4 text-[11px] font-mono overflow-auto max-h-[460px] text-morning-ink dark:text-dusk-ink">
              <code>{ciFile?.content ?? ''}</code>
            </pre>
          </div>
        </div>
      )}

      {/* 6. Generated Code Browser */}
      {subTab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-2 max-h-[540px] overflow-y-auto space-y-1">
            {generatedFiles.map((f) => (
              <button
                key={f.path}
                type="button"
                onClick={() => setSelectedFile(f.name)}
                className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-mono truncate cursor-pointer ${
                  activeFile?.name === f.name
                    ? 'bg-[#1E3A5F] text-white'
                    : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-muted dark:hover:bg-dusk-muted'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
          <div className="lg:col-span-8 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface overflow-hidden">
            <div className="px-4 py-2.5 border-b border-morning-border dark:border-dusk-border text-xs font-mono text-morning-sub dark:text-dusk-sub truncate">
              {activeFile?.path}
            </div>
            <pre className="p-4 text-[11px] font-mono overflow-auto max-h-[500px] text-morning-ink dark:text-dusk-ink">
              <code>{activeFile?.content}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
