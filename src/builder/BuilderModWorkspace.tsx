import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { BuilderSubTab } from '../types/mod';
import { BUILDER_SUB_TABS } from '../utils/navigation';
import { BLUEPRINT_REGISTRY, getBlueprintById, MAX_ORDER_RANGE } from './sim/blueprints';
import {
  cancelPreStart,
  createInitialSimulationState,
  depositMaterial,
  dismissBuilder,
  getSuggestedOrigin,
  handleLeaderDeath,
  handleWorkerDeath,
  pushLog,
  recruitBuilder,
  startBuildOrder,
  tickSimulation,
  triggerObstruction,
  validateLocation,
} from './sim/engine';
import type {
  CommandMode,
  Direction,
  GameMode,
  LocationValidationResult,
  MaterialId,
  SimulationState,
  Vec3,
} from './sim/types';
import { BuildOrderPanel } from './components/BuildOrderPanel';
import { CharacterPreview3D } from './components/CharacterPreview3D';
import { CodeViewer } from './components/CodeViewer';
import { GuideBookView } from './components/GuideBookView';
import { OverviewView as BuilderOverviewView } from './components/OverviewView';
import { RosterView } from './components/RosterView';
import { SkinsView } from './components/SkinsView';
import { type CameraPreset, VillageScene3D } from './components/VillageScene3D';
import { ZipPreviewModal } from './components/ZipPreviewModal';
import {
  downloadModZip,
  getAllModFiles,
  getBundledBinaryAssets,
} from './modgen/projectBuilder';
import { DEFAULT_MOD_OPTIONS } from './modgen/types';
import { ModSpaceHeader } from '../components/ModSpaceHeader';

const STORAGE_KEYS = {
  workbenchSkin: 'fd_workbench_skin_v1',
  deskSkin: 'fd_desk_skin_v1',
  soloDone: 'fd_solo_build_done_v1',
};

interface BuilderModWorkspaceProps {
  activeSubTab: BuilderSubTab;
  onChangeSubTab: (tab: BuilderSubTab) => void;
  selectedBlueprintId: string;
  onSelectBlueprintId: (id: string) => void;
  zipModalMode: 'preview' | 'build' | null;
  onChangeZipModalMode: (mode: 'preview' | 'build' | null) => void;
  onShowToast: (kind: 'success' | 'error', message: string) => void;
  darkMode?: boolean;
}

export function BuilderModWorkspace({
  activeSubTab,
  onChangeSubTab,
  selectedBlueprintId,
  onSelectBlueprintId,
  zipModalMode,
  onChangeZipModalMode,
  onShowToast,
  darkMode = false,
}: BuilderModWorkspaceProps) {
  const [downloadingZip, setDownloadingZip] = useState(false);

  const [simState, setSimState] = useState<SimulationState>(() => {
    const initial = createInitialSimulationState();
    try {
      if (localStorage.getItem(STORAGE_KEYS.soloDone) === '1') {
        initial.hasCompletedSoloBuild = true;
      }
    } catch {
      // ignore storage access errors
    }
    return initial;
  });

  const [commandMode, setCommandMode] = useState<CommandMode>('group');
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const [origin, setOrigin] = useState<Vec3>(() => getSuggestedOrigin(BLUEPRINT_REGISTRY[1]));
  const [direction, setDirection] = useState<Direction>('N');
  const [locationCheck, setLocationCheck] = useState<LocationValidationResult | null>(null);
  const [depositFeedback, setDepositFeedback] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [recruitMode, setRecruitMode] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showZonesPreview, setShowZonesPreview] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [simSpeed, setSimSpeed] = useState<1 | 2>(1);

  const [workbenchSkinUrl, setWorkbenchSkinUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.workbenchSkin);
    } catch {
      return null;
    }
  });
  const [deskSkinUrl, setDeskSkinUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.deskSkin);
    } catch {
      return null;
    }
  });

  const handleUploadWorkbenchSkin = (url: string | null) => {
    setWorkbenchSkinUrl(url);
    try {
      if (url) localStorage.setItem(STORAGE_KEYS.workbenchSkin, url);
      else localStorage.removeItem(STORAGE_KEYS.workbenchSkin);
    } catch {
      // ignore quota errors
    }
  };

  const handleUploadDeskSkin = (url: string | null) => {
    setDeskSkinUrl(url);
    try {
      if (url) localStorage.setItem(STORAGE_KEYS.deskSkin, url);
      else localStorage.removeItem(STORAGE_KEYS.deskSkin);
    } catch {
      // ignore quota errors
    }
  };

  // Clear stale validation check when blueprint/coords/direction change
  useEffect(() => {
    setLocationCheck(null);
    setStartError(null);
  }, [
    selectedBlueprintId,
    origin.x,
    origin.y,
    origin.z,
    direction,
    commandMode,
    simState.selectedLeaderId,
    simState.selectedBuilderId,
  ]);

  useEffect(() => {
    if (simState.hasCompletedSoloBuild) {
      try {
        localStorage.setItem(STORAGE_KEYS.soloDone, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [simState.hasCompletedSoloBuild]);

  // Fixed-rate simulation tick loop for active block-by-block builds
  useEffect(() => {
    if (simState.activeOrders.length === 0) return;
    const interval = window.setInterval(() => {
      setSimState((prev) => tickSimulation(prev, 0.22 * simSpeed, simSpeed === 2 ? 3 : 2));
    }, 180);
    return () => window.clearInterval(interval);
  }, [simState.activeOrders.length, simSpeed]);

  // Keyboard shortcut H to toggle bottom controls dock in Simulator view
  useEffect(() => {
    if (activeSubTab !== 'simulator') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSubTab]);

  const triggerCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  };

  const handleCheckLocation = useCallback(() => {
    const bp = getBlueprintById(selectedBlueprintId);
    if (!bp) return;
    const anchor =
      commandMode === 'group'
        ? simState.leaders.find((l) => l.uuid === simState.selectedLeaderId)?.position
        : simState.builders.find((b) => b.uuid === simState.selectedBuilderId)?.position;
    if (!anchor) return;
    const result = validateLocation({
      blueprint: bp,
      origin,
      direction,
      anchorPosition: anchor,
      reservations: simState.reservations,
      maxRange: MAX_ORDER_RANGE,
    });
    setLocationCheck(result);
    setSimState((prev) =>
      pushLog(
        prev,
        result.valid ? 'success' : 'warning',
        result.valid
          ? `Check Location passed for ${bp.displayName} (${result.rotatedWidth}×${result.rotatedLength} at ${origin.x}, ${origin.z}).`
          : `Check Location failed: ${result.reason}`,
      ),
    );
  }, [
    selectedBlueprintId,
    commandMode,
    simState.leaders,
    simState.builders,
    simState.selectedLeaderId,
    simState.selectedBuilderId,
    simState.reservations,
    origin,
    direction,
  ]);

  const handleUseMyPosition = () => {
    setOrigin({ ...simState.playerPosition });
  };

  const handleDeposit = (material: MaterialId, qty: number) => {
    const bp = getBlueprintById(selectedBlueprintId);
    if (!bp) return;
    setDepositFeedback(null);
    if (commandMode === 'group') {
      const leader = simState.leaders.find((l) => l.uuid === simState.selectedLeaderId);
      if (!leader) return;
      const res = depositMaterial(leader.inventory, bp, material, qty);
      if (!res.accepted) {
        setDepositFeedback(res.reason);
        setSimState((prev) => pushLog(prev, 'warning', res.reason ?? 'Deposit rejected.'));
        return;
      }
      setSimState((prev) => ({
        ...prev,
        leaders: prev.leaders.map((l) =>
          l.uuid === leader.uuid
            ? { ...l, inventory: res.inventory, assignedPlayerName: prev.activePlayerName }
            : l,
        ),
      }));
    } else {
      const builder = simState.builders.find((b) => b.uuid === simState.selectedBuilderId);
      if (!builder) return;
      const res = depositMaterial(builder.inventory, bp, material, qty);
      if (!res.accepted) {
        setDepositFeedback(res.reason);
        setSimState((prev) => pushLog(prev, 'warning', res.reason ?? 'Deposit rejected.'));
        return;
      }
      setSimState((prev) => ({
        ...prev,
        builders: prev.builders.map((b) =>
          b.uuid === builder.uuid
            ? { ...b, inventory: res.inventory, assignedPlayerName: prev.activePlayerName }
            : b,
        ),
      }));
    }
  };

  const handleDepositAllMissing = () => {
    const bp = getBlueprintById(selectedBlueprintId);
    if (!bp) return;
    setDepositFeedback(null);
    setSimState((prev) => {
      if (commandMode === 'group') {
        const leaders = prev.leaders.map((l) => {
          if (l.uuid !== prev.selectedLeaderId) return l;
          const inv = { ...l.inventory };
          for (const m of bp.materials) {
            inv[m.material] = Math.max(inv[m.material] ?? 0, m.required);
          }
          return { ...l, inventory: inv, assignedPlayerName: prev.activePlayerName };
        });
        return pushLog(
          { ...prev, leaders },
          'info',
          `Deposited required materials into ${bp.displayName} Leader stock.`,
        );
      }
      const builders = prev.builders.map((b) => {
        if (b.uuid !== prev.selectedBuilderId) return b;
        const inv = { ...b.inventory };
        for (const m of bp.materials) {
          inv[m.material] = Math.max(inv[m.material] ?? 0, m.required);
        }
        return { ...b, inventory: inv, assignedPlayerName: prev.activePlayerName };
      });
      return pushLog({ ...prev, builders }, 'info', 'Deposited required materials into Builder inventory.');
    });
  };

  const handleStart = () => {
    setStartError(null);
    const res = startBuildOrder(simState, {
      mode: commandMode,
      gameMode,
      blueprintId: selectedBlueprintId,
      origin,
      direction,
    });
    if (!res.ok) {
      setStartError(res.error);
      return;
    }
    setSimState(res.state);
    setLocationCheck(null);
    setDepositFeedback(null);
    setShowZonesPreview(false);
    triggerCamera('follow');
  };

  const handleCancel = () => {
    const entityId =
      commandMode === 'group' ? simState.selectedLeaderId : simState.selectedBuilderId;
    setSimState((prev) => cancelPreStart(prev, commandMode, entityId));
    setLocationCheck(null);
    setDepositFeedback(null);
    setStartError(null);
  };

  const handleRecruit = (leaderId: string, builderId: string): string | null => {
    const res = recruitBuilder(simState, leaderId, builderId);
    if (!res.ok) return res.error;
    setSimState(res.state);
    return null;
  };

  const handleEntityClick = (kind: 'leader' | 'builder', uuid: string) => {
    if (recruitMode && kind === 'builder') {
      const err = handleRecruit(simState.selectedLeaderId, uuid);
      setStartError(err);
      setRecruitMode(false);
      return;
    }
    if (kind === 'leader') {
      setCommandMode('group');
      setSimState((prev) => ({ ...prev, selectedLeaderId: uuid }));
    } else {
      setCommandMode('solo');
      setSimState((prev) => ({ ...prev, selectedBuilderId: uuid }));
    }
  };

  const handleGroundClick = (x: number, z: number) => {
    if (activeSubTab !== 'simulator') return;
    setOrigin({ x, y: 0, z });
    setShowZonesPreview(true);
  };

  const handleResetVillage = () => {
    setSimState(createInitialSimulationState());
    setLocationCheck(null);
    setDepositFeedback(null);
    setStartError(null);
    setRecruitMode(false);
    setShowZonesPreview(true);
    triggerCamera('overview');
  };

  const modOptions = useMemo(
    () => ({
      ...DEFAULT_MOD_OPTIONS,
      workbenchSkinUrl,
      deskSkinUrl,
    }),
    [workbenchSkinUrl, deskSkinUrl],
  );
  const modFiles = useMemo(() => getAllModFiles(modOptions), [modOptions]);
  const binaryAssets = useMemo(() => getBundledBinaryAssets(modOptions), [modOptions]);
  const totalBundleFileCount = modFiles.length + binaryAssets.length;

  const handleDownloadMod = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    try {
      const { filename, fileCount } = await downloadModZip(modOptions);
      onShowToast('success', `Downloaded ${filename} (${fileCount} files).`);
    } catch (err) {
      onShowToast(
        'error',
        err instanceof Error ? err.message : 'Failed to build Builder mod ZIP archive.',
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  const activeOrder =
    simState.activeOrders.find((o) => o.status === 'Active') ?? simState.activeOrders[0];
  const latestDone = simState.completedOrders[0];

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="builder"
        title="Builder Villager Mod"
        subtitle="Foreman Aldric and Bob Builder villagers claim custom workstations, validate rotatable blueprints, and construct structures block by block."
        metadata={`builder_villager · MC 26.2 · Fabric · ${totalBundleFileCount} Files`}
        actions={
          <>
            <button
              type="button"
              onClick={() => onChangeZipModalMode('preview')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-muted text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-border transition-colors cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              Preview ZIP
            </button>
            <button
              type="button"
              onClick={handleDownloadMod}
              disabled={downloadingZip}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-pine-700 hover:bg-pine-800 disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingZip ? 'Packing…' : 'Download Builder Mod'}
            </button>
          </>
        }
      />

      <div
        className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface text-[#1f1c18] overflow-hidden"
        data-builder-subtab={activeSubTab}
        data-sim-active-orders={simState.activeOrders.length}
        data-sim-completed-orders={simState.completedOrders.length}
      >
        {/* Internal Builder Mod Toolbar */}
        <div className="px-4 sm:px-5 py-3 bg-[#fffdf9] border-b border-morning-border flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Builder Mod tools"
            className="flex items-center gap-1 p-1 bg-morning-muted rounded-lg overflow-x-auto max-w-full"
          >
            {BUILDER_SUB_TABS.map((tab) => {
              const active = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeSubTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1f1c18] shadow-xs'
                      : 'text-[#5f574b] hover:text-[#1f1c18]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline text-xs font-mono text-[#5f574b] whitespace-nowrap">
            6 Blueprints · Foreman + Crew
          </span>
        </div>

      {/* Sub-views */}
      {activeSubTab === 'overview' && (
        <div className="bg-[#faf6ee]">
          <BuilderOverviewView
            fileCount={totalBundleFileCount}
            workbenchSkinUrl={workbenchSkinUrl}
            deskSkinUrl={deskSkinUrl}
            darkMode={darkMode}
            onOpenPreview={() => onChangeSubTab('preview')}
            onOpenCode={() => onChangeSubTab('code')}
            onOpenSimulator={() => onChangeSubTab('simulator')}
            onOpenSkins={() => onChangeSubTab('skins')}
            onOpenBuildGuide={() => onChangeZipModalMode('build')}
            onOpenZipPreview={() => onChangeZipModalMode('preview')}
          />
        </div>
      )}

      {activeSubTab === 'preview' && (
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-8 space-y-6 bg-[#faf6ee]">
          <div className="border-b border-[#e4dacb] pb-5 space-y-1.5">
            <p className="text-xs font-mono-num text-[#5f574b]">
              3D Turntable · 64×64 Minecraft UV Mapping · Foreman&apos;s Desk &amp; Workbench
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1f1c18]">
              Leader &amp; Builder 3D Preview
            </h2>
            <p className="text-sm text-[#5f574b] max-w-2xl">
              Inspect your Foreman (Leader) and Builder (Worker) skins up close across Idle, Walk,
              and Build animations. Toggle outer overlay layers to verify hats, vests, and toolbelts.
            </p>
          </div>
          <CharacterPreview3D
            workbenchSkinUrl={workbenchSkinUrl}
            deskSkinUrl={deskSkinUrl}
            darkMode={darkMode}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#e4dacb] rounded-xl p-5 space-y-1.5">
              <p className="text-xs font-mono-num text-[#a85d17]">
                Foreman Profession · Left Pedestal
              </p>
              <h3 className="font-display text-lg font-semibold text-[#1f1c18]">
                Leader (Foreman)
              </h3>
              <p className="text-sm text-[#5f574b] leading-relaxed">
                Carries a rolled blueprint scroll and oversees up to 8 permanently linked Builders
                from the Foreman&apos;s Desk. Holds the unified build-order GUI and centralized
                material stock during group builds.
              </p>
            </div>
            <div className="bg-white border border-[#e4dacb] rounded-xl p-5 space-y-1.5">
              <p className="text-xs font-mono-num text-[#1d5f9c]">
                Worker Profession · Right Pedestal
              </p>
              <h3 className="font-display text-lg font-semibold text-[#1f1c18]">
                Builder (Worker)
              </h3>
              <p className="text-sm text-[#5f574b] leading-relaxed">
                Carries an oak-and-iron mallet and claims the Builder&apos;s Workbench. Can work solo
                directly or report to a build site when called by its linked Leader, constructing its
                assigned zone block by block.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'simulator' && (
        <div className="min-h-[600px] lg:h-[calc(100vh-14rem)] lg:min-h-[560px] lg:max-h-[760px] flex flex-col lg:flex-row bg-[#f4f1ea]">
          <div className="relative flex-1 min-h-[440px] lg:min-h-0 bg-[#efe3cb]">
            <VillageScene3D
              simState={simState}
              previewBlueprintId={selectedBlueprintId}
              previewOrigin={origin}
              previewDirection={direction}
              commandMode={commandMode}
              showZonesPreview={showZonesPreview}
              cameraPreset={cameraPreset}
              cameraTrigger={cameraTrigger}
              recruitMode={recruitMode}
              workbenchSkinUrl={workbenchSkinUrl}
              deskSkinUrl={deskSkinUrl}
              darkMode={darkMode}
              onEntityClick={handleEntityClick}
              onGroundClick={handleGroundClick}
            />

            <div className="absolute top-3.5 left-3.5 z-10 bg-white/95 border border-[#DDD6C8] rounded-md px-3 py-1.5 text-xs text-[#1F2421] pointer-events-none">
              <span className="font-semibold">
                {activeOrder
                  ? `${activeOrder.blueprintName} (${activeOrder.status})`
                  : latestDone
                    ? `Last built: ${latestDone.blueprintName}`
                    : 'Click ground to position footprint'}
              </span>
              {activeOrder && (
                <span className="font-mono-num text-[#59615C] ml-2">
                  {activeOrder.blocks.filter((b) => b.placed).length}/{activeOrder.blocks.length}{' '}
                  blocks
                </span>
              )}
              {!activeOrder && latestDone?.farmValidation && (
                <span className="text-[#2A684C] ml-2">
                  Farm validator passed ({latestDone.farmValidation.hydratedCount} hydrated)
                </span>
              )}
            </div>

            {!drawerOpen && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="absolute top-3.5 right-3.5 z-10 px-3 py-1.5 text-xs font-semibold bg-white border border-[#DDD6C8] rounded-md shadow-sm flex items-center gap-1.5 text-[#1F2421] cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Build Order
              </button>
            )}

            <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 max-w-[94%]">
              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                className="px-2.5 py-0.5 text-[11px] font-medium bg-white/95 border border-[#DDD6C8] rounded-md text-[#59615C] hover:text-[#1F2421] flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                {dockCollapsed ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
                {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
              </button>
              {!dockCollapsed && (
                <div className="bg-white/95 border border-[#DDD6C8] rounded-lg px-2 py-1.5 flex items-center gap-2 overflow-x-auto shadow-sm">
                  <div className="flex items-center gap-1" role="group" aria-label="Camera views">
                    <Camera className="w-3.5 h-3.5 text-[#59615C] mx-1 shrink-0" />
                    {(
                      [
                        ['overview', 'Overview'],
                        ['site', 'Site'],
                        ['desk', 'Desk'],
                        ['follow', 'Follow'],
                      ] as const
                    ).map(([preset, label]) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => triggerCamera(preset)}
                        className={`px-2 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                          cameraPreset === preset
                            ? 'bg-[#1D5F9C] text-white'
                            : 'hover:bg-[#EBE6DA] text-[#1F2421]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="h-4 w-px bg-[#DDD6C8] shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setShowZonesPreview((v) => !v)}
                    className="px-2 py-1 text-xs font-medium rounded hover:bg-[#EBE6DA] text-[#1F2421] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showZonesPreview ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    Zones
                  </button>
                  <span className="h-4 w-px bg-[#DDD6C8] shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setSimSpeed((s) => (s === 1 ? 2 : 1))}
                    className="px-2 py-1 text-xs font-mono-num font-semibold rounded hover:bg-[#EBE6DA] text-[#1F2421] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {simSpeed}× Speed
                  </button>
                  <span className="h-4 w-px bg-[#DDD6C8] shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={handleResetVillage}
                    className="px-2 py-1 text-xs font-medium rounded hover:bg-[#EBE6DA] text-[#59615C] hover:text-[#1F2421] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              )}
            </div>
          </div>

          {drawerOpen && (
            <BuildOrderPanel
              simState={simState}
              commandMode={commandMode}
              setCommandMode={setCommandMode}
              gameMode={gameMode}
              setGameMode={setGameMode}
              selectedBlueprintId={selectedBlueprintId}
              setSelectedBlueprintId={(id) => {
                onSelectBlueprintId(id);
                setShowZonesPreview(true);
              }}
              origin={origin}
              setOrigin={(v) => {
                setOrigin(v);
                setShowZonesPreview(true);
              }}
              direction={direction}
              setDirection={(d) => {
                setDirection(d);
                setShowZonesPreview(true);
              }}
              locationCheck={locationCheck}
              onCheckLocation={handleCheckLocation}
              onUseMyPosition={handleUseMyPosition}
              onDeposit={handleDeposit}
              onDepositAllMissing={handleDepositAllMissing}
              depositFeedback={depositFeedback}
              onStart={handleStart}
              onCancel={handleCancel}
              recruitMode={recruitMode}
              setRecruitMode={setRecruitMode}
              onSelectLeader={(uuid) => setSimState((p) => ({ ...p, selectedLeaderId: uuid }))}
              onSelectBuilder={(uuid) => setSimState((p) => ({ ...p, selectedBuilderId: uuid }))}
              onTogglePlayerView={() =>
                setSimState((p) => ({
                  ...p,
                  activePlayerName: p.activePlayerName === 'Alex' ? 'Sam' : 'Alex',
                }))
              }
              onSimulateObstruction={() => setSimState((p) => triggerObstruction(p))}
              onSimulateWorkerDeath={() => {
                const active = simState.activeOrders[0];
                const livingZone = active?.zones.find((z) => z.workerAlive && z.assignedWorkerId);
                if (livingZone?.assignedWorkerId) {
                  setSimState((p) => handleWorkerDeath(p, livingZone.assignedWorkerId!));
                }
              }}
              onSimulateLeaderDeath={() => {
                const active = simState.activeOrders[0];
                if (active && active.mode === 'group') {
                  setSimState((p) => handleLeaderDeath(p, active.ownerUuid));
                }
              }}
              onCloseDrawer={() => setDrawerOpen(false)}
              startError={startError}
            />
          )}
        </div>
      )}

      {activeSubTab === 'roster' && (
        <RosterView
          simState={simState}
          onRecruit={handleRecruit}
          onDismiss={(lId, bId) => setSimState((p) => dismissBuilder(p, lId, bId))}
          onToggleChunkLoaded={(bId) =>
            setSimState((p) => ({
              ...p,
              builders: p.builders.map((b) =>
                b.uuid === bId ? { ...b, chunkLoaded: !b.chunkLoaded } : b,
              ),
            }))
          }
          onToggleBusy={(bId) =>
            setSimState((p) => ({
              ...p,
              builders: p.builders.map((b) =>
                b.uuid === bId ? { ...b, busyLabel: b.busyLabel ? null : 'solo job' } : b,
              ),
            }))
          }
        />
      )}

      {activeSubTab === 'guide' && (
        <GuideBookView hasCompletedSoloBuild={simState.hasCompletedSoloBuild} />
      )}

      {activeSubTab === 'skins' && (
        <SkinsView
          workbenchSkinUrl={workbenchSkinUrl}
          deskSkinUrl={deskSkinUrl}
          onUploadWorkbenchSkin={handleUploadWorkbenchSkin}
          onUploadDeskSkin={handleUploadDeskSkin}
        />
      )}

      {activeSubTab === 'code' && (
        <CodeViewer
          files={modFiles}
          onDownloadZip={handleDownloadMod}
          downloadingZip={downloadingZip}
        />
      )}

      <ZipPreviewModal
        mode={zipModalMode}
        files={modFiles}
        binaryAssets={binaryAssets}
        onClose={() => onChangeZipModalMode(null)}
        onDownloadZip={handleDownloadMod}
        onSwitchMode={onChangeZipModalMode}
        downloadingZip={downloadingZip}
      />
      </div>
    </div>
  );
}
