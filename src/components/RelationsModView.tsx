import { useMemo, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Copy,
  Crown,
  Download,
  FlaskConical,
  GitBranch,
  Heart,
  Home,
  Image as ImageIcon,
  Layers,
  Puzzle,
  RotateCcw,
  ScrollText,
  Sliders,
  Sparkles,
  Sun,
  Terminal,
  Users,
  XCircle,
} from 'lucide-react';
import type { TopLevelTab } from '../types/mod';
import {
  RELATIONS_COMPAT_MODS,
  RELATIONS_GUIDE_PAGES,
  RELATIONS_INCLUDED_MODULES,
  RELATIONS_PROFESSIONS,
  RELATIONS_TEXTURE_SPECS,
  type RelationsModConfig,
  type RelationsModuleCategory,
  type RelationsProfessionGroup,
} from '../types/relationsMod';
import {
  STATE_META,
  advanceDayAction,
  createInitialVillage,
  divorcePairAction,
  executeCommand,
  giveGiftAction,
  isFamilyHome,
  marryPairAction,
  proposeAction,
  resolveDeterministicElection,
  runAutomatedSpecTests,
  triggerSpouseDeathAction,
  type SimVillageState,
} from '../utils/relationsEngine';
import { generateRelationsModFiles } from '../utils/relationsModGenerator';
import { ModSpaceHeader } from './ModSpaceHeader';

interface RelationsModViewProps {
  config: RelationsModConfig;
  onChange: (next: RelationsModConfig) => void;
  onOpenZipPreview: () => void;
  onExportZip: () => void;
  isExporting: boolean;
  onNavigate?: (tab: TopLevelTab) => void;
}

type RelationsSubTab = 'simulator' | 'catalog' | 'guis' | 'guide' | 'textures' | 'cicd' | 'code';
type RegistryTab = 'directory' | 'housing' | 'standing' | 'elections' | 'help';

const GIFT_ITEMS: Array<{ id: string; label: string; icon: string }> = [
  { id: 'minecraft:poppy', label: 'Poppy', icon: '⚘' },
  { id: 'minecraft:emerald', label: 'Emerald', icon: '◆' },
  { id: 'minecraft:cake', label: 'Cake', icon: '◈' },
  { id: 'minecraft:enchanted_book', label: 'Enchanted Book', icon: '▣' },
  { id: 'minecraft:netherite_scrap', label: 'Netherite Scrap', icon: '❖' },
];

export function RelationsModView({
  config,
  onChange,
  onOpenZipPreview,
  onExportZip,
  isExporting,
  onNavigate,
}: RelationsModViewProps) {
  const [subTab, setSubTab] = useState<RelationsSubTab>('simulator');
  const [sim, setSim] = useState<SimVillageState>(() => createInitialVillage());
  const [actorUuid, setActorUuid] = useState<string>('v-08-rowan');
  const [targetUuid, setTargetUuid] = useState<string>('v-10-sylvie');
  const [selectedGift, setSelectedGift] = useState<string>('minecraft:poppy');
  const [selectedRing, setSelectedRing] = useState<'iron' | 'gold' | 'diamond'>('gold');
  const [lastMsg, setLastMsg] = useState<string>('Select two villagers below to test courtship, marriage, divorce, mourning, or mayor elections.');
  const [cmdInput, setCmdInput] = useState<string>('/vrelations info Elena');
  const [cmdLog, setCmdLog] = useState<string[]>([]);
  const [registryTab, setRegistryTab] = useState<RegistryTab>('directory');
  const [guidePage, setGuidePage] = useState<number>(1);
  const [textureFilter, setTextureFilter] = useState<'all' | 'block' | 'item' | 'overlay' | 'ui'>('all');
  const [moduleFilter, setModuleFilter] = useState<'all' | RelationsModuleCategory>('all');
  const [professionFilter, setProfessionFilter] = useState<'all' | RelationsProfessionGroup>('all');
  const [codeQuery, setCodeQuery] = useState<string>('');
  const [selectedCodePath, setSelectedCodePath] = useState<string>('src/main/java/com/yourname/villagerrelations/VillagerRelations.java');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const files = useMemo(() => generateRelationsModFiles(config), [config]);
  const specTests = useMemo(() => runAutomatedSpecTests(config.rules), [config.rules]);
  const workflowFile = useMemo(
    () => files.find((f) => f.path === '.github/workflows/build.yml'),
    [files],
  );
  const filteredFiles = useMemo(() => {
    const q = codeQuery.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) => f.path.toLowerCase().includes(q) || f.description.toLowerCase().includes(q),
    );
  }, [files, codeQuery]);
  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedCodePath) ?? files[0],
    [files, selectedCodePath],
  );
  const filteredTextures = useMemo(
    () =>
      textureFilter === 'all'
        ? RELATIONS_TEXTURE_SPECS
        : RELATIONS_TEXTURE_SPECS.filter((t) => t.category === textureFilter),
    [textureFilter],
  );
  const filteredModules = useMemo(
    () =>
      moduleFilter === 'all'
        ? RELATIONS_INCLUDED_MODULES
        : RELATIONS_INCLUDED_MODULES.filter((m) => m.category === moduleFilter),
    [moduleFilter],
  );
  const filteredProfessions = useMemo(
    () =>
      professionFilter === 'all'
        ? RELATIONS_PROFESSIONS
        : RELATIONS_PROFESSIONS.filter((p) => p.group === professionFilter),
    [professionFilter],
  );

  const countLiveVillagersForRole = (roleId: string): number => {
    switch (roleId) {
      case 'officiant':
        return sim.villagers.filter((v) => v.profession.toLowerCase() === 'officiant').length;
      case 'mayor':
        return sim.villagers.filter((v) => v.isMayor).length;
      case 'elder':
        return sim.villagers.filter((v) => v.isElder).length;
      case 'bride':
        return sim.villagers.filter((v) => v.state === 'ENGAGED').length;
      case 'child':
        return sim.villagers.filter((v) => v.isBaby).length;
      case 'unassigned':
        return sim.villagers.filter((v) => v.profession.toLowerCase() === 'unassigned').length;
      default:
        return sim.villagers.filter((v) => v.profession.toLowerCase() === roleId).length;
    }
  };

  const openSourceFile = (path: string) => {
    setSelectedCodePath(path);
    setSubTab('code');
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      setCopiedKey(null);
    }
  };

  const runAction = (fn: () => { state: SimVillageState; message: string }) => {
    const res = fn();
    setSim(res.state);
    setLastMsg(res.message);
  };

  const handleCommand = () => {
    const trimmed = cmdInput.trim();
    if (!trimmed) return;
    const res = executeCommand(sim, trimmed, config.rules);
    setSim(res.state);
    setCmdLog((prev) => [`> ${trimmed}\n  ${res.output}`, ...prev].slice(0, 6));
  };

  const activeGuide = RELATIONS_GUIDE_PAGES.find((p) => p.page === guidePage) ?? RELATIONS_GUIDE_PAGES[0];

  const marriedCount = Math.floor(sim.villagers.filter((v) => v.state === 'MARRIED').length / 2);
  const courtingCount = sim.villagers.filter((v) => v.state === 'COURTING' || v.state === 'ENGAGED').length;
  const mayor = sim.villagers.find((v) => v.isMayor);
  const familyHomes = sim.doubleBeds.filter((b) => sim.cradles.some((c) => isFamilyHome(b, c))).length;

  const tabs: Array<{ id: RelationsSubTab; label: string; icon: typeof Users }> = [
    { id: 'simulator', label: 'Simulator & Tests', icon: FlaskConical },
    { id: 'catalog', label: 'Mods & Professions', icon: Layers },
    { id: 'guis', label: 'Interactive GUIs', icon: Sliders },
    { id: 'guide', label: 'Guide Book (7)', icon: BookOpen },
    { id: 'textures', label: `Textures (${RELATIONS_TEXTURE_SPECS.length})`, icon: ImageIcon },
    { id: 'cicd', label: 'CI/CD Pipeline', icon: GitBranch },
    { id: 'code', label: `Generated Code (${files.length})`, icon: Code2 },
  ];

  const updateRule = <K extends keyof RelationsModConfig['rules']>(
    section: K,
    patch: Partial<RelationsModConfig['rules'][K]>,
  ) => {
    onChange({
      ...config,
      rules: {
        ...config.rules,
        [section]: {
          ...config.rules[section],
          ...patch,
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="relations"
        title="Villager Relations Mod"
        metadata={`${config.modId} · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · ${RELATIONS_INCLUDED_MODULES.length} Systems · ${RELATIONS_COMPAT_MODS.length} Mod Hooks · ${files.length} Files · ${RELATIONS_TEXTURE_SPECS.length} PNGs`}
        subtitle="Extracted directly from Akshat980jain/New-18-mods — Marriage & Relationship state machine, Officiant profession, 4 civic overlays (Mayor, Elder, Bride, Child), 6 soft-detected companion mod hooks, 16-color Double Beds, Nursery Cradles, Registry Board GUI, 7-page Guide Book, and 9 GameTests."
        actions={
          <>
            <button
              type="button"
              onClick={onOpenZipPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted transition-colors cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview ZIP</span>
            </button>
            <button
              type="button"
              onClick={onExportZip}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#9f3448] hover:bg-[#86283a] text-white disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isExporting ? 'Building ZIP…' : 'Download Relations ZIP'}</span>
            </button>
          </>
        }
      />

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Villager Relations workspace tabs">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#9f3448] bg-[#f9ecee] dark:bg-[#2f1a20] text-[#86283a] dark:text-[#f29cb0]'
                  : 'border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LIVE SIMULATOR & 9 SPEC GAMETESTS */}
      {subTab === 'simulator' && (
        <div className="space-y-6">
          {/* Summary strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'World Day', value: `Day ${sim.day}`, icon: Sun },
              { label: 'Married Couples', value: `${marriedCount}`, icon: Heart },
              { label: 'Courting / Engaged', value: `${courtingCount}`, icon: Sparkles },
              { label: 'Current Mayor', value: mayor ? mayor.name : 'Vacant', icon: Crown },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-4 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#f9ecee] dark:bg-[#2f1a20] text-[#9f3448] dark:text-[#f29cb0] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] text-morning-sub dark:text-dusk-sub">{label}</div>
                  <div className="text-base font-bold text-morning-ink dark:text-dusk-ink">{value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Interactive Action Console */}
            <div className="xl:col-span-5 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-morning-ink dark:text-dusk-ink">
                  Relationship Controls
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSim(createInitialVillage());
                    setLastMsg('Reset village simulation to initial seed state.');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-morning-sub dark:text-dusk-sub">Villager A</span>
                  <select
                    value={actorUuid}
                    onChange={(e) => setActorUuid(e.target.value)}
                    className="w-full rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas px-2.5 py-2 text-xs text-morning-ink dark:text-dusk-ink"
                  >
                    {sim.villagers.map((v) => (
                      <option key={v.uuid} value={v.uuid}>
                        {v.name} ({v.state})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-morning-sub dark:text-dusk-sub">Villager B</span>
                  <select
                    value={targetUuid}
                    onChange={(e) => setTargetUuid(e.target.value)}
                    className="w-full rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas px-2.5 py-2 text-xs text-morning-ink dark:text-dusk-ink"
                  >
                    {sim.villagers.map((v) => (
                      <option key={v.uuid} value={v.uuid}>
                        {v.name} ({v.state})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-morning-sub dark:text-dusk-sub">Courtship Gift</span>
                  <select
                    value={selectedGift}
                    onChange={(e) => setSelectedGift(e.target.value)}
                    className="w-full rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas px-2.5 py-2 text-xs text-morning-ink dark:text-dusk-ink"
                  >
                    {GIFT_ITEMS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.icon} {g.label} (+{config.rules.gifts[g.id] ?? 0})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-morning-sub dark:text-dusk-sub">Wedding Ring</span>
                  <select
                    value={selectedRing}
                    onChange={(e) => setSelectedRing(e.target.value as 'iron' | 'gold' | 'diamond')}
                    className="w-full rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas px-2.5 py-2 text-xs text-morning-ink dark:text-dusk-ink"
                  >
                    <option value="iron">Iron Ring</option>
                    <option value="gold">Gold Ring</option>
                    <option value="diamond">Diamond Ring</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => runAction(() => giveGiftAction(sim, actorUuid, targetUuid, selectedGift, config.rules))}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-[#9f3448] hover:bg-[#86283a] text-white cursor-pointer"
                >
                  Give Gift
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => proposeAction(sim, actorUuid, config.rules))}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
                >
                  Propose
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => marryPairAction(sim, actorUuid, targetUuid, selectedRing, config.rules))}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-[#b47a1f] hover:bg-[#996518] text-white cursor-pointer"
                >
                  Hold Ceremony
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => divorcePairAction(sim, actorUuid, targetUuid, 'Divorce Scroll', config.rules))}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
                >
                  Divorce
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => triggerSpouseDeathAction(sim, actorUuid, config.rules))}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
                >
                  Simulate Mourning
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSim((prev) => advanceDayAction(prev, config.rules));
                    setLastMsg(`Advanced world clock to Day ${sim.day + 1} (affection decay, mourning tick & daily standing applied).`);
                  }}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-pine-700 hover:bg-pine-800 text-white cursor-pointer"
                >
                  Advance +1 Day
                </button>
              </div>

              <button
                type="button"
                onClick={() => runAction(() => resolveDeterministicElection(sim, config.rules))}
                className="w-full px-3 py-2 rounded-lg text-xs font-medium border border-[#dfb252] bg-[#fbf4e4] dark:bg-[#2a2417] text-[#8a5d14] dark:text-[#f2cc70] hover:opacity-90 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Run Deterministic Mayor Election</span>
              </button>

              <div className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas px-3.5 py-2.5 text-xs text-morning-ink dark:text-dusk-ink">
                {lastMsg}
              </div>

              {/* /vrelations Command Runner */}
              <div className="space-y-2 pt-2 border-t border-morning-border/70 dark:border-dusk-border/70">
                <div className="flex items-center gap-1.5 text-xs font-medium text-morning-sub dark:text-dusk-sub">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Command Console</span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={cmdInput}
                    onChange={(e) => setCmdInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCommand();
                    }}
                    placeholder="/vrelations info Elena"
                    className="flex-1 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas px-2.5 py-1.5 text-xs font-mono text-morning-ink dark:text-dusk-ink"
                  />
                  <button
                    type="button"
                    onClick={handleCommand}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-morning-ink dark:bg-dusk-ink text-white dark:text-black cursor-pointer"
                  >
                    Run
                  </button>
                </div>
                {cmdLog.length > 0 && (
                  <pre className="rounded-lg bg-[#161922] text-[#dce3f0] p-2.5 text-[11px] font-mono overflow-x-auto max-h-32 whitespace-pre-wrap">
                    {cmdLog.join('\n')}
                  </pre>
                )}
              </div>
            </div>

            {/* Villager Roster Cards */}
            <div className="xl:col-span-7 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-morning-ink dark:text-dusk-ink">
                  Village Roster ({sim.villagers.length} Villagers)
                </h2>
                <span className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub">
                  {familyHomes}/{sim.doubleBeds.length} family homes linked
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
                {sim.villagers.map((v) => {
                  const meta = STATE_META[v.state];
                  const spouse = v.spouseUuid ? sim.villagers.find((x) => x.uuid === v.spouseUuid) : null;
                  return (
                    <div
                      key={v.uuid}
                      className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-morning-ink dark:text-dusk-ink flex items-center gap-1.5 flex-wrap">
                            <span>{v.name}</span>
                            {v.isMayor && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#fbf4e4] dark:bg-[#2a2417] text-[#9b6a17] dark:text-[#f2cc70]">
                                Mayor
                              </span>
                            )}
                            {v.isElder && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-morning-muted dark:bg-dusk-muted text-morning-sub dark:text-dusk-sub">
                                Elder
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-morning-sub dark:text-dusk-sub">
                            {v.profession} · Standing {v.standingScore}
                          </div>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
                          style={{ color: meta.color, backgroundColor: meta.bg }}
                        >
                          {meta.glyph} {meta.label}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-morning-sub dark:text-dusk-sub">
                          <span>Affection</span>
                          <span className="font-mono">{v.affection}/100</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-morning-muted dark:bg-dusk-muted overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(0, Math.min(100, v.affection))}%`, backgroundColor: meta.color }}
                          />
                        </div>
                      </div>

                      <div className="text-[11px] text-morning-sub dark:text-dusk-sub flex justify-between gap-2">
                        <span>{spouse ? `Spouse: ${spouse.name}` : 'No spouse'}</span>
                        <span>{v.relativeUuids.length > 0 ? `${v.relativeUuids.length} family link(s)` : '—'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 9 Automated Spec GameTests */}
          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-sm font-semibold text-morning-ink dark:text-dusk-ink">
                  Automated Specification GameTests (Sec. 21.1)
                </h2>
                <p className="text-xs text-morning-sub dark:text-dusk-sub">
                  Evaluated live against your current Config Tuner thresholds.
                </p>
              </div>
              <span className="text-xs font-mono text-pine-700 dark:text-emerald-400">
                {specTests.filter((t) => t.passed).length}/{specTests.length} passing
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {specTests.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-3 flex items-start gap-2.5"
                >
                  {t.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-morning-ink dark:text-dusk-ink leading-snug">
                      {t.name}
                    </div>
                    <div className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub mt-0.5 break-words">
                      {t.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SYSTEMATIC CATALOG — COMPANION MODS, PROFESSIONS & INCLUDED SYSTEMS */}
      {subTab === 'catalog' && (
        <div className="space-y-6">
          {/* Overview KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Included Systems', value: `${RELATIONS_INCLUDED_MODULES.length} Modules`, icon: Layers },
              { label: 'Soft Mod Hooks', value: `${RELATIONS_COMPAT_MODS.length} Mods`, icon: Puzzle },
              { label: 'Custom + Overlays', value: '1 Job · 4 Roles', icon: Crown },
              { label: 'Supported Jobs', value: '8 Vanilla · 3 Hooks', icon: Briefcase },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-4 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#f9ecee] dark:bg-[#2f1a20] text-[#9f3448] dark:text-[#f29cb0] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] text-morning-sub dark:text-dusk-sub">{label}</div>
                  <div className="text-base font-bold text-morning-ink dark:text-dusk-ink">{value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Section 1: Companion / Soft-Integrated Mods */}
          <section
            aria-label="Soft-detected companion mods"
            className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-morning-border/70 dark:border-dusk-border/70 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-morning-ink dark:text-dusk-ink flex items-center gap-2">
                  <Puzzle className="w-4 h-4 text-[#9f3448]" />
                  <span>Included Mod Hooks & Optional Companions ({RELATIONS_COMPAT_MODS.length})</span>
                </h2>
                <p className="text-xs text-morning-sub dark:text-dusk-sub mt-0.5">
                  Declared under <code className="font-mono">suggests</code> in <code className="font-mono">fabric.mod.json</code> and probed via <code className="font-mono">FabricLoader.isModLoaded()</code> — zero hard dependencies.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSourceFile('src/main/resources/fabric.mod.json')}
                className="text-[11px] font-medium text-[#9f3448] dark:text-[#f29cb0] hover:underline cursor-pointer shrink-0"
              >
                Inspect fabric.mod.json
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {RELATIONS_COMPAT_MODS.map((mod) => (
                <div
                  key={mod.modId}
                  className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-morning-ink dark:text-dusk-ink">
                          {mod.name}
                        </div>
                        <div className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub">
                          {mod.modId}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded shrink-0 ${
                          mod.availability === 'studio'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : mod.availability === 'workforce-job'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-morning-muted dark:bg-dusk-muted text-morning-sub dark:text-dusk-sub'
                        }`}
                      >
                        {mod.availability === 'studio'
                          ? 'In Studio'
                          : mod.availability === 'workforce-job'
                            ? 'Workforce Job'
                            : 'External Hook'}
                      </span>
                    </div>
                    <p className="text-xs text-morning-sub dark:text-dusk-sub leading-relaxed">
                      {mod.integrationNote}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-morning-border/60 dark:border-dusk-border/60">
                    <span className="text-[10px] font-mono text-morning-sub dark:text-dusk-sub truncate">
                      {mod.loaderFlag}
                    </span>
                    {mod.studioTarget && onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate(mod.studioTarget!)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9f3448] dark:text-[#f29cb0] hover:underline cursor-pointer shrink-0"
                      >
                        <span>{mod.studioLabel}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Villager Professions & Civic Roles */}
          <section
            aria-label="Villager professions and civic roles"
            className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-morning-border/70 dark:border-dusk-border/70 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-morning-ink dark:text-dusk-ink flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#9f3448]" />
                  <span>Villager Professions, Civic Titles & Compatible Roles ({RELATIONS_PROFESSIONS.length})</span>
                </h2>
                <p className="text-xs text-morning-sub dark:text-dusk-sub mt-0.5">
                  Separates the custom registered <strong>Officiant</strong> profession, 4 renderer overlays, 8 vanilla professions in the village roster, and 3 soft-linked companion professions.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', `All (${RELATIONS_PROFESSIONS.length})`],
                    ['custom', 'Custom (1)'],
                    ['overlay', 'Overlays (4)'],
                    ['vanilla', 'Vanilla (8)'],
                    ['companion', 'Companion (3)'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setProfessionFilter(id)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      professionFilter === id
                        ? 'border-[#9f3448] bg-[#9f3448] text-white'
                        : 'border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas text-morning-sub dark:text-dusk-sub'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredProfessions.map((prof) => {
                const liveCount = countLiveVillagersForRole(prof.id);
                const groupLabel =
                  prof.group === 'custom'
                    ? 'Custom Profession'
                    : prof.group === 'overlay'
                      ? 'Civic Overlay'
                      : prof.group === 'vanilla'
                        ? 'Vanilla Supported'
                        : 'Companion Hook';
                const groupStyle =
                  prof.group === 'custom'
                    ? 'bg-[#f9ecee] text-[#86283a] dark:bg-[#2f1a20] dark:text-[#f29cb0]'
                    : prof.group === 'overlay'
                      ? 'bg-[#fbf4e4] text-[#8a5d14] dark:bg-[#2a2417] dark:text-[#f2cc70]'
                      : prof.group === 'vanilla'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-morning-muted dark:bg-dusk-muted text-morning-sub dark:text-dusk-sub';
                return (
                  <div
                    key={prof.id}
                    className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start gap-2.5">
                        {prof.textureUrl ? (
                          <div className="w-11 h-11 rounded-lg bg-[#e9e3d7] dark:bg-[#1e2430] border border-black/10 dark:border-white/10 p-1 flex items-center justify-center shrink-0">
                            <img
                              src={prof.textureUrl}
                              alt={`${prof.name} texture`}
                              className="w-full h-full object-contain"
                              style={{ imageRendering: 'pixelated' }}
                            />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-morning-muted dark:bg-dusk-muted border border-morning-border/60 dark:border-dusk-border/60 flex items-center justify-center shrink-0 text-morning-sub dark:text-dusk-sub">
                            <Users className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-morning-ink dark:text-dusk-ink leading-snug">
                            {prof.name}
                          </div>
                          <span className={`inline-block mt-1 text-[10px] font-medium px-1.5 py-0.5 rounded ${groupStyle}`}>
                            {groupLabel}
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-morning-sub dark:text-dusk-sub leading-relaxed">
                        {prof.summary}
                      </p>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-morning-border/60 dark:border-dusk-border/60 text-[10px] text-morning-sub dark:text-dusk-sub">
                      <div>
                        <span className="font-semibold text-morning-ink dark:text-dusk-ink">Station:</span>{' '}
                        {prof.workstation}
                      </div>
                      <div>
                        <span className="font-semibold text-morning-ink dark:text-dusk-ink">Rule:</span>{' '}
                        {prof.eligibility}
                      </div>
                      <div className="flex items-center justify-between gap-2 font-mono pt-0.5">
                        <span className="truncate">{prof.sourceRef}</span>
                        {prof.group !== 'companion' && (
                          <span className="text-[#9f3448] dark:text-[#f29cb0] shrink-0">
                            {liveCount} in sim
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3: Included Mod Sub-Systems & Feature Modules */}
          <section
            aria-label="Included Villager Relations sub-systems"
            className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-morning-border/70 dark:border-dusk-border/70 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-morning-ink dark:text-dusk-ink flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#9f3448]" />
                  <span>Included Feature Modules & Sub-Systems ({RELATIONS_INCLUDED_MODULES.length})</span>
                </h2>
                <p className="text-xs text-morning-sub dark:text-dusk-sub mt-0.5">
                  Every system shipped inside <code className="font-mono">villagerrelations-26.2</code> — click any module to jump straight to its source file.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', `All (${RELATIONS_INCLUDED_MODULES.length})`],
                    ['relationships', 'Relationships (4)'],
                    ['ceremonies', 'Ceremonies & Housing (5)'],
                    ['governance', 'Governance & Tooling (5)'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setModuleFilter(id)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      moduleFilter === id
                        ? 'border-[#9f3448] bg-[#9f3448] text-white'
                        : 'border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas text-morning-sub dark:text-dusk-sub'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredModules.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-morning-ink dark:text-dusk-ink">
                        {mod.title}
                      </div>
                      <span className="text-[10px] font-mono text-morning-sub dark:text-dusk-sub capitalize shrink-0">
                        {mod.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-morning-sub dark:text-dusk-sub leading-relaxed">
                      {mod.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-morning-border/60 dark:border-dusk-border/60">
                    <span className="text-[10px] font-mono text-morning-sub dark:text-dusk-sub truncate">
                      {mod.primaryFile.split('/').pop()}
                    </span>
                    <button
                      type="button"
                      onClick={() => openSourceFile(mod.primaryFile)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9f3448] dark:text-[#f29cb0] hover:underline cursor-pointer shrink-0"
                    >
                      <Code2 className="w-3 h-3" />
                      <span>View Code</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: INTERACTIVE IN-GAME GUIS & CONFIG TUNER */}
      {subTab === 'guis' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Registry Board 5-Tab GUI Mock */}
          <div className="xl:col-span-7 rounded-2xl border border-[#8e8577] dark:border-[#4b5362] bg-[#d8d0c2] dark:bg-[#1e232e] p-5 space-y-4 shadow-inner">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-mono text-[#5d5447] dark:text-[#98a2b3]">
                  RegistryBoardScreen.java
                </div>
                <h2 className="text-base font-bold text-[#2b251e] dark:text-[#f0f3f9]">
                  Village Registry Board (5-Tab GUI)
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['directory', 'Directory'],
                    ['housing', 'Housing Map'],
                    ['standing', 'Standing'],
                    ['elections', 'Elections'],
                    ['help', 'Help'],
                  ] as Array<[RegistryTab, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRegistryTab(id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      registryTab === id
                        ? 'bg-[#6b2634] text-white'
                        : 'bg-[#eee8dd] dark:bg-[#2a3140] text-[#3c3429] dark:text-[#cfd6e3]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#aba190] dark:border-[#394152] bg-[#f4efe6] dark:bg-[#171b24] p-4 min-h-[280px] text-xs space-y-2.5 text-[#2b251e] dark:text-[#e4e9f2]">
              {registryTab === 'directory' &&
                sim.villagers.slice(0, 7).map((v) => (
                  <div key={v.uuid} className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-2">
                    <span className="font-semibold">{v.name}</span>
                    <span className="text-[#6a6052] dark:text-[#98a2b3]">{v.profession}</span>
                    <span className="font-mono">{v.state}</span>
                  </div>
                ))}
              {registryTab === 'housing' &&
                sim.doubleBeds.map((b) => {
                  const hasCradle = sim.cradles.some((c) => isFamilyHome(b, c));
                  return (
                    <div key={b.id} className="flex items-center justify-between gap-2 border-b border-black/10 dark:border-white/10 pb-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Home className="w-3.5 h-3.5 text-[#9f3448]" />
                        {b.color} Double Bed ({b.x},{b.y})
                      </span>
                      <span className={hasCradle ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-amber-700 dark:text-amber-400'}>
                        {hasCradle ? 'Family Home (8×8×4 OK)' : 'Needs Cradle'}
                      </span>
                    </div>
                  );
                })}
              {registryTab === 'standing' &&
                [...sim.villagers]
                  .sort((a, b) => b.standingScore - a.standingScore)
                  .slice(0, 7)
                  .map((v, idx) => (
                    <div key={v.uuid} className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-2">
                      <span>
                        #{idx + 1} <strong>{v.name}</strong>
                      </span>
                      <span className="font-mono font-semibold text-pine-700 dark:text-emerald-400">
                        {v.standingScore} pts
                      </span>
                    </div>
                  ))}
              {registryTab === 'elections' && (
                <div className="space-y-3">
                  <p className="text-[#5e5548] dark:text-[#a4afc2]">
                    Minimum standing to run: <strong>{config.rules.elections.minStandingToRun}</strong> · Voting window:{' '}
                    <strong>{config.rules.elections.votingWindowTicks} ticks</strong>.
                  </p>
                  <div className="space-y-2">
                    {sim.villagers
                      .filter((v) => v.standingScore >= config.rules.elections.minStandingToRun)
                      .map((v) => (
                        <div key={v.uuid} className="flex items-center justify-between rounded-lg bg-black/5 dark:bg-white/5 px-3 py-2">
                          <span className="font-semibold">
                            {v.name} {v.isMayor ? '(Mayor)' : ''}
                          </span>
                          <span className="font-mono">{v.standingScore} pts</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
              {registryTab === 'help' && (
                <div className="space-y-2 leading-relaxed">
                  <p><strong>Shift-Right-Click Villager:</strong> Opens <code>GiftExchangeScreen</code>.</p>
                  <p><strong>Right-Click Altar Stand:</strong> Opens <code>OfficiantScreen</code> to confirm engaged pairs & ring tier.</p>
                  <p><strong>Place Nursery Cradle:</strong> Must lie inside an 8×8×4 box around a claimed Double Bed.</p>
                  <p><strong>Commands:</strong> <code>/vrelations info|setaffection|marry|divorce|standing|election start|reload</code>.</p>
                </div>
              )}
            </div>
          </div>

          {/* Live config/villagerrelations.json Tuner */}
          <div className="xl:col-span-5 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-morning-ink dark:text-dusk-ink">
                Live Config Tuner (config/villagerrelations.json)
              </h2>
              <p className="text-xs text-morning-sub dark:text-dusk-sub">
                Updates generated JSON, ZIP export, and automated GameTests immediately.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="flex justify-between">
                  <span>Courting Threshold</span>
                  <span className="font-mono">{config.rules.affection.courtingThreshold}</span>
                </span>
                <input
                  type="range"
                  min={20}
                  max={80}
                  value={config.rules.affection.courtingThreshold}
                  onChange={(e) => updateRule('affection', { courtingThreshold: Number(e.target.value) })}
                  className="w-full accent-[#9f3448]"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex justify-between">
                  <span>Engagement Threshold</span>
                  <span className="font-mono">{config.rules.affection.engagementThreshold}</span>
                </span>
                <input
                  type="range"
                  min={65}
                  max={99}
                  value={config.rules.affection.engagementThreshold}
                  onChange={(e) => updateRule('affection', { engagementThreshold: Number(e.target.value) })}
                  className="w-full accent-[#9f3448]"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex justify-between">
                  <span>Marriage Standing Bonus</span>
                  <span className="font-mono">+{config.rules.standing.marriageBonus}</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={40}
                  value={config.rules.standing.marriageBonus}
                  onChange={(e) => updateRule('standing', { marriageBonus: Number(e.target.value) })}
                  className="w-full accent-[#9f3448]"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex justify-between">
                  <span>Min Standing to Run for Mayor</span>
                  <span className="font-mono">{config.rules.elections.minStandingToRun}</span>
                </span>
                <input
                  type="range"
                  min={5}
                  max={60}
                  value={config.rules.elections.minStandingToRun}
                  onChange={(e) => updateRule('elections', { minStandingToRun: Number(e.target.value) })}
                  className="w-full accent-[#9f3448]"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex justify-between">
                  <span>Mourning Work-Speed Debuff</span>
                  <span className="font-mono">{config.rules.mourning.workSpeedDebuffPercent}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={config.rules.mourning.workSpeedDebuffPercent}
                  onChange={(e) => updateRule('mourning', { workSpeedDebuffPercent: Number(e.target.value) })}
                  className="w-full accent-[#9f3448]"
                />
              </label>

              <label className="flex items-center justify-between pt-2 border-t border-morning-border/70 dark:border-dusk-border/70 cursor-pointer">
                <span>Give Guide Book on First Join</span>
                <input
                  type="checkbox"
                  checked={config.giveGuideBookOnJoin}
                  onChange={(e) => onChange({ ...config, giveGuideBookOnJoin: e.target.checked })}
                  className="accent-[#9f3448] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span>Show Relationship Nametag Icons</span>
                <input
                  type="checkbox"
                  checked={config.rules.client.showRelationshipIcons}
                  onChange={(e) => updateRule('client', { showRelationshipIcons: e.target.checked })}
                  className="accent-[#9f3448] w-4 h-4"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 7-PAGE IN-GAME GUIDE BOOK */}
      {subTab === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-4 space-y-1.5">
            {RELATIONS_GUIDE_PAGES.map((p) => (
              <button
                key={p.page}
                type="button"
                onClick={() => setGuidePage(p.page)}
                className={`w-full px-3 py-2.5 rounded-lg text-left text-xs transition-colors cursor-pointer flex items-center gap-2.5 ${
                  guidePage === p.page
                    ? 'bg-[#f9ecee] dark:bg-[#2f1a20] text-[#86283a] dark:text-[#f29cb0] font-semibold'
                    : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-muted/60 dark:hover:bg-dusk-muted/60'
                }`}
              >
                <span className="font-mono text-[11px] opacity-75">0{p.page}</span>
                <span className="truncate">{p.title}</span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-[#d6c9b2] dark:border-[#3e372d] bg-[#fbf6ec] dark:bg-[#1f1c18] p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-[#8d6b3b] dark:text-[#d8b46d]">
                  Page {activeGuide.page} of {RELATIONS_GUIDE_PAGES.length} · guide_book.png
                </div>
                <h2 className="text-2xl font-bold text-[#2b2218] dark:text-[#f4ede1] mt-1">
                  {activeGuide.title}
                </h2>
                <p className="text-sm text-[#6b5c49] dark:text-[#b8aa95] mt-1">
                  {activeGuide.subtitle}
                </p>
              </div>
              <img
                src="/assets/relations/textures/item/guide_book.png"
                alt="Villager Relations Guide Book"
                className="w-12 h-12 shrink-0"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            <ul className="space-y-3 text-sm leading-relaxed text-[#3a2f22] dark:text-[#e5dac9]">
              {activeGuide.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <ScrollText className="w-4 h-4 mt-1 text-[#9f3448] shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            <div className="rounded-xl border border-[#dfd2ba] dark:border-[#494032] bg-[#f2e9d8] dark:bg-[#2a251f] px-4 py-3 text-xs text-[#5d4b35] dark:text-[#d9c8ab]">
              <strong>Tip:</strong> {activeGuide.tip}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 18 REAL EXTRACTED PNG TEXTURES */}
      {subTab === 'textures' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', `All (${RELATIONS_TEXTURE_SPECS.length})`],
                ['block', 'Blocks (5)'],
                ['item', 'Items (5)'],
                ['overlay', 'Villager Overlays (6)'],
                ['ui', 'Icon & Status (2)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTextureFilter(id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  textureFilter === id
                    ? 'border-[#9f3448] bg-[#9f3448] text-white'
                    : 'border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-morning-sub dark:text-dusk-sub'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filteredTextures.map((tex) => (
              <div
                key={tex.id}
                className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-3 flex flex-col items-center gap-2 text-center"
              >
                <div className="w-16 h-16 rounded-lg bg-[#e9e3d7] dark:bg-[#1e2430] border border-black/10 dark:border-white/10 flex items-center justify-center p-2">
                  <img
                    src={tex.url}
                    alt={tex.label}
                    className="w-full h-full object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <div className="text-[11px] font-medium text-morning-ink dark:text-dusk-ink leading-tight">
                  {tex.label}
                </div>
                <div className="text-[10px] font-mono text-morning-sub dark:text-dusk-sub">
                  {tex.size}×{tex.size} PNG
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: CI/CD PIPELINE */}
      {subTab === 'cicd' && (
        <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-sm font-semibold text-morning-ink dark:text-dusk-ink">
                Standalone GitHub Actions CI/CD (.github/workflows/build.yml)
              </h2>
              <p className="text-xs text-morning-sub dark:text-dusk-sub">
                Runs Java 25 (Temurin), Gradle {config.gradleVersion}, all 9 Fabric GameTests, compiles the standalone JAR, and publishes Releases on tags.
              </p>
            </div>
            {workflowFile && (
              <button
                type="button"
                onClick={() => copyText('ci', workflowFile.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border text-xs font-medium text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedKey === 'ci' ? 'Copied!' : 'Copy YAML'}</span>
              </button>
            )}
          </div>
          <pre className="rounded-xl bg-[#161922] text-[#dce3f0] p-4 text-xs font-mono overflow-x-auto max-h-[520px]">
            {workflowFile?.content ?? ''}
          </pre>
        </div>
      )}

      {/* TAB 6: EXTRACTED GENERATED CODE */}
      {subTab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-4 space-y-3">
            <input
              value={codeQuery}
              onChange={(e) => setCodeQuery(e.target.value)}
              placeholder="Filter 62 extracted files…"
              className="w-full rounded-lg border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas px-3 py-2 text-xs text-morning-ink dark:text-dusk-ink"
            />
            <div className="max-h-[540px] overflow-y-auto space-y-1 pr-1">
              {filteredFiles.map((f) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setSelectedCodePath(f.path)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                    activeFile?.path === f.path
                      ? 'bg-[#f9ecee] dark:bg-[#2f1a20] text-[#86283a] dark:text-[#f29cb0] font-semibold'
                      : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-muted/60 dark:hover:bg-dusk-muted/60'
                  }`}
                >
                  <div className="truncate font-mono text-[11px]">{f.name}</div>
                  <div className="truncate text-[10px] opacity-75">{f.path}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3 min-w-0">
            {activeFile && (
              <>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-morning-sub dark:text-dusk-sub break-all">
                      {activeFile.path}
                    </div>
                    <div className="text-xs text-morning-ink dark:text-dusk-ink mt-0.5">
                      {activeFile.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText('code', activeFile.content)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border text-xs font-medium text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedKey === 'code' ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="rounded-xl bg-[#161922] text-[#dce3f0] p-4 text-[11.5px] leading-relaxed font-mono overflow-auto max-h-[540px]">
                  {activeFile.content}
                </pre>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
