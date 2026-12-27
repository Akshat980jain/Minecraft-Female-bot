import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  Box,
  CheckCircle2,
  ClipboardList,
  Code2,
  Copy,
  Download,
  Eye,
  FileJson,
  Hammer,
  Layers,
  Share2,
} from 'lucide-react';
import {
  MONUMENT_BLUEPRINTS,
  MONUMENT_CATEGORIES,
  computePhaseReadiness,
  decodeBlueprintShareCode,
  encodeBlueprintShareCode,
  validateCustomBlueprintJson,
  type GrandArchitectConfig,
  type MonumentCategory,
} from '../types/grandArchitect';
import {
  buildMonumentVoxels,
  buildShoppingList,
  formatShoppingListText,
  parseCustomBlueprintToVoxels,
} from '../utils/grandArchitectBlueprints';
import { generateGrandArchitectFiles } from '../utils/grandArchitectGenerator';
import {
  GRAND_ARCHITECT_TEXTURE_SPECS,
  renderArchitectTextureDataUrl,
} from '../utils/grandArchitectTextures';
import { ModSpaceHeader } from './ModSpaceHeader';
import { MonumentPreview3D } from './MonumentPreview3D';
import { ArchitectGuideView } from './ArchitectGuideView';

interface GrandArchitectViewProps {
  config: GrandArchitectConfig;
  onChange: (next: GrandArchitectConfig) => void;
  onOpenZipPreview: () => void;
  onExportZip: () => void;
  isExporting: boolean;
}

type ArchitectSubTab =
  | 'catalog'
  | 'preview'
  | 'guide'
  | 'shopping'
  | 'importer'
  | 'settings'
  | 'code';

const SAMPLE_BLUEPRINT_JSON = JSON.stringify(
  {
    name: 'Guild Watch Bastion',
    width: 7,
    length: 7,
    height: 6,
    palette: {
      S: 'minecraft:stone_bricks',
      P: 'minecraft:oak_planks',
      L: 'minecraft:lantern',
    },
    blocks: [
      { x: 0, y: 0, z: 0, key: 'S', phase: 0 },
      { x: 6, y: 0, z: 0, key: 'S', phase: 0 },
      { x: 0, y: 0, z: 6, key: 'S', phase: 0 },
      { x: 6, y: 0, z: 6, key: 'S', phase: 0 },
      { x: 0, y: 1, z: 0, key: 'P', phase: 1 },
      { x: 6, y: 1, z: 0, key: 'P', phase: 1 },
      { x: 0, y: 1, z: 6, key: 'P', phase: 1 },
      { x: 6, y: 1, z: 6, key: 'P', phase: 1 },
      { x: 3, y: 4, z: 3, key: 'L', phase: 3 },
    ],
  },
  null,
  2,
);

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function GrandArchitectView({
  config,
  onChange,
  onOpenZipPreview,
  onExportZip,
  isExporting,
}: GrandArchitectViewProps) {
  const [subTab, setSubTab] = useState<ArchitectSubTab>('catalog');
  const [category, setCategory] = useState<MonumentCategory>('castles');
  const [selectedMonumentId, setSelectedMonumentId] = useState<string>('grandarchitect:stone_keep');
  const [customJson, setCustomJson] = useState<string>(SAMPLE_BLUEPRINT_JSON);
  const [shareCodeInput, setShareCodeInput] = useState<string>('');
  const [shareFeedback, setShareFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [textures, setTextures] = useState<Record<string, string>>({});
  const [selectedFile, setSelectedFile] = useState<string>('GrandArchitectMod.java');
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );

  useEffect(() => {
    const map: Record<string, string> = {};
    for (const spec of GRAND_ARCHITECT_TEXTURE_SPECS) {
      const url = renderArchitectTextureDataUrl(spec.id);
      if (url) map[spec.id] = url;
    }
    setTextures(map);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const obs = new MutationObserver(() => setIsDark(root.classList.contains('dark')));
    obs.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const generatedFiles = useMemo(() => generateGrandArchitectFiles(config), [config]);
  const activeFile = generatedFiles.find((f) => f.name === selectedFile) ?? generatedFiles[0];

  const validation = useMemo(
    () => validateCustomBlueprintJson(customJson, config.maxCustomDimension),
    [customJson, config.maxCustomDimension],
  );

  const customVoxelBp = useMemo(
    () => (validation.valid ? parseCustomBlueprintToVoxels(customJson, config.maxCustomDimension) : null),
    [customJson, config.maxCustomDimension, validation.valid],
  );

  const shoppingList = useMemo(() => {
    const bp =
      selectedMonumentId === 'grandarchitect:custom_preview' && customVoxelBp
        ? customVoxelBp
        : buildMonumentVoxels(selectedMonumentId) ?? buildMonumentVoxels('grandarchitect:stone_keep');
    return bp ? buildShoppingList(bp) : null;
  }, [selectedMonumentId, customVoxelBp]);

  const sampleReadiness = useMemo(
    () =>
      computePhaseReadiness(
        { 'minecraft:stone_bricks': 420, 'minecraft:cobblestone': 260, 'minecraft:spruce_planks': 120, 'minecraft:lantern': 16 },
        { 'minecraft:stone_bricks': 420, 'minecraft:cobblestone': 195, 'minecraft:spruce_planks': 120, 'minecraft:lantern': 12 },
      ),
    [],
  );

  const filteredBlueprints =
    category === 'custom'
      ? []
      : MONUMENT_BLUEPRINTS.filter((bp) => bp.category === category);

  const update = <K extends keyof GrandArchitectConfig>(key: K, value: GrandArchitectConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const openIn3D = (id: string) => {
    setSelectedMonumentId(id);
    setSubTab('preview');
  };

  const openShopping = (id: string) => {
    setSelectedMonumentId(id);
    setSubTab('shopping');
  };

  const handleGenerateShareCode = async () => {
    const res = encodeBlueprintShareCode(customJson, config.maxCustomDimension);
    if (!res.ok) {
      setShareFeedback({ ok: false, msg: res.error });
      return;
    }
    setShareCodeInput(res.code);
    try {
      await navigator.clipboard.writeText(res.code);
      setShareFeedback({ ok: true, msg: 'Share code generated and copied to clipboard.' });
    } catch {
      setShareFeedback({ ok: true, msg: 'Share code generated below — copy it manually.' });
    }
  };

  const handleImportShareCode = () => {
    const res = decodeBlueprintShareCode(shareCodeInput, config.maxCustomDimension);
    if (!res.ok) {
      setShareFeedback({ ok: false, msg: res.error });
      return;
    }
    setCustomJson(res.json);
    setShareFeedback({
      ok: true,
      msg: `Imported "${res.validation.name}" (${res.validation.blockCount} blocks).`,
    });
  };

  const handleCopyShopping = async () => {
    if (!shoppingList) return;
    try {
      await navigator.clipboard.writeText(formatShoppingListText(shoppingList));
      setCopyFeedback('Copied list');
      window.setTimeout(() => setCopyFeedback(null), 2000);
    } catch {
      setCopyFeedback('Select text to copy');
      window.setTimeout(() => setCopyFeedback(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="architect"
        title="Grand Architect Mod"
        subtitle="Standalone megastructure mod featuring 11 monuments, 3D voxel phase preview, 10-page Codex, auto site prep, scaffolding & cranes, repair queue, and custom GA1 blueprint sharing."
        metadata={`${config.modId} · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · Zero Cross-Mod Deps`}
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
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1F3F5B] hover:bg-[#163047] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Building ZIP…' : 'Download Architect ZIP'}
            </button>
          </>
        }
      />

      {/* 7 Sub-navigation tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-morning-border dark:border-dusk-border pb-3">
        {[
          { id: 'catalog' as const, label: 'Monument Catalog', icon: Layers },
          { id: 'preview' as const, label: '3D Preview', icon: Box },
          { id: 'guide' as const, label: 'Guide Book (10)', icon: BookOpen },
          { id: 'shopping' as const, label: 'Shopping List', icon: ClipboardList },
          { id: 'importer' as const, label: 'Custom Blueprints', icon: FileJson },
          { id: 'settings' as const, label: 'Crew & Depot Rules', icon: Hammer },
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
                  ? 'bg-[#e8eff6] dark:bg-[#172838] border-[#1F3F5B] dark:border-[#DFB252] text-[#1F3F5B] dark:text-[#DFB252]'
                  : 'bg-morning-surface dark:bg-dusk-surface border-morning-border dark:border-dusk-border text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Monument Catalog */}
      {subTab === 'catalog' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {MONUMENT_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F3F5B] text-white border-[#1F3F5B]'
                      : 'bg-morning-surface dark:bg-dusk-surface text-morning-sub dark:text-dusk-sub border-morning-border dark:border-dusk-border hover:text-morning-ink dark:hover:text-dusk-ink'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {category === 'custom' ? (
            <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-6 space-y-3">
              <h3 className="text-base font-bold text-morning-ink dark:text-dusk-ink">
                Custom Blueprint Folder & GA1 Share Codes
              </h3>
              <p className="text-sm text-morning-sub dark:text-dusk-sub">
                Place validated <code className="font-mono">.json</code> schematics inside{' '}
                <code className="font-mono">config/{config.modId}/blueprints/</code>, then click{' '}
                <strong>Reload</strong> in the Drafting Table or run{' '}
                <code className="font-mono">/architect reload</code>.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('importer')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#1F3F5B] text-white hover:bg-[#163047] cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" />
                Open Custom Blueprints
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBlueprints.map((bp) => (
                <article
                  key={bp.id}
                  className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold text-morning-ink dark:text-dusk-ink">{bp.name}</h3>
                      <span className="text-[11px] font-mono text-[#1F3F5B] dark:text-[#DFB252]">
                        {bp.width}×{bp.length}×{bp.height}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-morning-sub dark:text-dusk-sub">
                      {bp.summary}
                    </p>
                    <ol className="pt-1 space-y-1 text-[11px] text-morning-ink dark:text-dusk-ink">
                      {bp.phases.map((p, idx) => (
                        <li key={p} className="flex items-center gap-2">
                          <span className="font-mono text-[#1F3F5B] dark:text-[#DFB252] font-bold">
                            P{idx + 1}
                          </span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="pt-2 border-t border-morning-border/70 dark:border-dusk-border/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub">
                      ~{bp.estimatedBlocks.toLocaleString()} blocks
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openShopping(bp.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-morning-border dark:border-dusk-border text-[11px] font-semibold text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
                      >
                        <ClipboardList className="w-3 h-3" />
                        List
                      </button>
                      <button
                        type="button"
                        onClick={() => openIn3D(bp.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1F3F5B] text-white text-[11px] font-semibold hover:bg-[#163047] cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        View in 3D
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Supply Depot Readiness Preview */}
          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
                  Example Supply Depot Readiness Check (Phase 2)
                </h3>
                <p className="text-xs text-morning-sub dark:text-dusk-sub">
                  Shows how linked Supply Depot chests gate each construction phase before Masons start placing blocks.
                </p>
              </div>
              <span className="text-sm font-mono font-bold text-[#1F3F5B] dark:text-[#DFB252]">
                {sampleReadiness.percent}% ready ({sampleReadiness.totalAvailable}/{sampleReadiness.totalNeeded})
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-morning-muted dark:bg-dusk-muted overflow-hidden">
              <div
                className="h-full bg-[#2B6F4B] transition-all"
                style={{ width: `${sampleReadiness.percent}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] font-mono text-[#B23A2A] dark:text-[#f08b7e]">
              {sampleReadiness.missing.map((m) => (
                <span key={m.itemId}>
                  Missing {m.itemId.replace('minecraft:', '')}: -{m.shortage}
                </span>
              ))}
            </div>
          </div>

          {/* Bundled Textures */}
          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3">
            <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
              Bundled Pixel Textures ({GRAND_ARCHITECT_TEXTURE_SPECS.length} PNG assets)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
              {GRAND_ARCHITECT_TEXTURE_SPECS.map((spec) => (
                <div
                  key={spec.id}
                  className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-muted/40 dark:bg-dusk-muted/40 p-2 flex flex-col items-center gap-1.5 text-center"
                >
                  {textures[spec.id] && (
                    <img
                      src={textures[spec.id]}
                      alt={spec.label}
                      className="w-12 h-12 rounded border border-morning-border dark:border-dusk-border"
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
        </div>
      )}

      {/* 3D Monument Preview */}
      {subTab === 'preview' && (
        <MonumentPreview3D
          selectedId={selectedMonumentId}
          onSelectId={setSelectedMonumentId}
          customBlueprint={customVoxelBp}
          darkMode={isDark}
        />
      )}

      {/* 10-Page Studio Guide Book */}
      {subTab === 'guide' && <ArchitectGuideView onOpenIn3D={openIn3D} />}

      {/* Phase-by-Phase Material Shopping List */}
      {subTab === 'shopping' && shoppingList && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedMonumentId}
                onChange={(e) => setSelectedMonumentId(e.target.value)}
                className="rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted px-3 py-1.5 text-xs font-semibold text-morning-ink dark:text-dusk-ink"
              >
                {customVoxelBp && (
                  <option value="grandarchitect:custom_preview">Custom: {customVoxelBp.name}</option>
                )}
                {MONUMENT_BLUEPRINTS.map((bp) => (
                  <option key={bp.id} value={bp.id}>{bp.name}</option>
                ))}
              </select>
              <span className="text-xs font-mono text-morning-sub dark:text-dusk-sub">
                {shoppingList.totalBlocks.toLocaleString()} total blocks (water excluded)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShopping}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border text-xs font-semibold text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copyFeedback ?? 'Copy List'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `${shoppingList.monumentId.split(':')[1] ?? 'monument'}-shopping.txt`,
                    formatShoppingListText(shoppingList),
                    'text/plain',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border text-xs font-semibold text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export TXT
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `${shoppingList.monumentId.split(':')[1] ?? 'monument'}-shopping.json`,
                    JSON.stringify(shoppingList, null, 2),
                    'application/json',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F3F5B] text-white text-xs font-semibold hover:bg-[#163047] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shoppingList.phases.map((p) => (
              <div
                key={p.phaseIndex}
                className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#1F3F5B] dark:text-[#DFB252]">
                    P{p.phaseIndex + 1}: {p.phaseLabel}
                  </h4>
                  <span className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub">
                    {p.totalBlocks.toLocaleString()} blocks
                  </span>
                </div>
                <ul className="divide-y divide-morning-border/60 dark:divide-dusk-border/60 text-xs">
                  {p.items.map((it) => (
                    <li key={it.blockId} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="font-medium text-morning-ink dark:text-dusk-ink">{it.label}</span>
                      <span className="font-mono text-morning-sub dark:text-dusk-sub">
                        {it.count} ({it.stacksText})
                      </span>
                    </li>
                  ))}
                  {p.items.length === 0 && (
                    <li className="py-2 text-morning-sub dark:text-dusk-sub">No blocks in this phase.</li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Custom Blueprints & GA1 Share Codes */}
      {subTab === 'importer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
                Custom Blueprint JSON Editor
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!validation.valid}
                  onClick={() => downloadTextFile('custom-blueprint.json', customJson, 'application/json')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download JSON
                </button>
                <button
                  type="button"
                  disabled={!customVoxelBp}
                  onClick={() => openIn3D('grandarchitect:custom_preview')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1F3F5B] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View in 3D
                </button>
              </div>
            </div>
            <textarea
              value={customJson}
              onChange={(e) => setCustomJson(e.target.value)}
              spellCheck={false}
              rows={15}
              className="w-full rounded-xl border border-morning-border dark:border-dusk-border bg-morning-muted/40 dark:bg-dusk-muted/40 p-3 font-mono text-xs text-morning-ink dark:text-dusk-ink focus:outline-none focus:ring-2 focus:ring-[#1F3F5B]"
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                validation.valid
                  ? 'border-[#2B6F4B] bg-[#eef7f2] dark:bg-[#14261c]'
                  : 'border-[#B23A2A] bg-[#fdf1ef] dark:bg-[#2a1715]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                {validation.valid ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#2B6F4B]" />
                    <span className="text-[#2B6F4B]">Valid Blueprint JSON</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-[#B23A2A]" />
                    <span className="text-[#B23A2A]">Validation Error</span>
                  </>
                )}
              </div>
              {validation.valid ? (
                <p className="text-xs font-mono text-morning-ink dark:text-dusk-ink">
                  {validation.name} · {validation.width}×{validation.length}×{validation.height} ·{' '}
                  {validation.blockCount} blocks · {validation.paletteSize} palette entries
                </p>
              ) : (
                <p className="text-xs text-[#B23A2A] dark:text-[#f08b7e]">{validation.error}</p>
              )}
            </div>

            <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3">
              <div className="flex items-center gap-1.5 text-sm font-bold text-morning-ink dark:text-dusk-ink">
                <Share2 className="w-4 h-4 text-[#1F3F5B] dark:text-[#DFB252]" />
                Share Code (GA1:)
              </div>
              <p className="text-xs text-morning-sub dark:text-dusk-sub">
                Encode any validated blueprint into a compact URL-safe <code className="font-mono">GA1:</code> string, or paste one to import.
              </p>
              <textarea
                value={shareCodeInput}
                onChange={(e) => setShareCodeInput(e.target.value)}
                rows={4}
                placeholder="GA1:..."
                className="w-full rounded-xl border border-morning-border dark:border-dusk-border bg-morning-muted/40 dark:bg-dusk-muted/40 p-2.5 font-mono text-[11px] text-morning-ink dark:text-dusk-ink"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGenerateShareCode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F3F5B] text-white text-xs font-semibold hover:bg-[#163047] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Generate & Copy
                </button>
                <button
                  type="button"
                  onClick={handleImportShareCode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border text-xs font-semibold text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
                >
                  Import Code
                </button>
              </div>
              {shareFeedback && (
                <p
                  className={`text-xs font-medium ${
                    shareFeedback.ok ? 'text-[#2B6F4B]' : 'text-[#B23A2A]'
                  }`}
                >
                  {shareFeedback.msg}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Crew & Depot Rules */}
      {subTab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3">
            <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
              Monument Categories & Construction Features
            </h3>
            {[
              { key: 'enableCastles' as const, label: 'Castles, Keeps & Curtain Walls' },
              { key: 'enableCathedrals' as const, label: 'Cathedrals, Great Halls & Library' },
              { key: 'enableBridges' as const, label: 'Bridges, Aqueducts & Lighthouse' },
              { key: 'enablePlazas' as const, label: 'Market Plazas & Town Districts' },
              { key: 'enableCustomImporter' as const, label: 'Custom JSON Blueprint Importer' },
              { key: 'enableAutoTerrainPrep' as const, label: 'Auto Terrain Clearing & Foundation Pad' },
              { key: 'enableScaffoldingAndCranes' as const, label: 'Scaffolding & Timber Crane Props' },
              { key: 'enableSiteAnchorFlags' as const, label: 'Site Anchor Flags & Boundary Markers' },
              { key: 'enablePhaseRepair' as const, label: 'Pause, Resume & Phase Repair Queue' },
              { key: 'enablePhaseParticles' as const, label: 'Construction & Survey Particles' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-3 text-xs cursor-pointer">
                <span className="font-medium text-morning-ink dark:text-dusk-ink">{item.label}</span>
                <input
                  type="checkbox"
                  checked={config[item.key]}
                  onChange={(e) => update(item.key, e.target.checked)}
                  className="accent-[#1F3F5B] w-4 h-4"
                />
              </label>
            ))}
          </div>

          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
            <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
              Crew & Supply Depot Tuning
            </h3>
            {[
              { key: 'maxCrewSize' as const, label: 'Max Mason Crew Size', min: 2, max: 32 },
              { key: 'supplyScanRadius' as const, label: 'Supply Depot Scan Radius (blocks)', min: 8, max: 48 },
              { key: 'blocksPerTick' as const, label: 'Blocks Placed per Cycle', min: 1, max: 16 },
              { key: 'maxCustomDimension' as const, label: 'Max Custom Blueprint Dimension', min: 16, max: 128 },
            ].map((s) => (
              <div key={s.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-morning-ink dark:text-dusk-ink">{s.label}</span>
                  <span className="font-mono font-bold text-[#1F3F5B] dark:text-[#DFB252]">
                    {config[s.key]}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={config[s.key]}
                  onChange={(e) => update(s.key, Number(e.target.value))}
                  className="w-full accent-[#1F3F5B]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Generated Code */}
      {subTab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-2 max-h-[540px] overflow-y-auto space-y-1">
            {generatedFiles.map((f) => {
              const active = activeFile?.name === f.name;
              return (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setSelectedFile(f.name)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-mono truncate cursor-pointer ${
                    active
                      ? 'bg-[#1F3F5B] text-white'
                      : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-muted dark:hover:bg-dusk-muted hover:text-morning-ink dark:hover:text-dusk-ink'
                  }`}
                >
                  {f.name}
                </button>
              );
            })}
          </div>
          <div className="lg:col-span-8 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface overflow-hidden flex flex-col">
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
