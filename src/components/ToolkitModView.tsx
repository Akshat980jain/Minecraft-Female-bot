import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Check,
  Code2,
  Copy,
  Download,
  Hammer,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  MOSS_BRUSH_RECIPES,
  computeMeasure,
  evaluateDurabilitySwap,
  type BuilderKitConfig,
  type MossBrushMode,
  type SymmetryMode,
  type TrailKitConfig,
} from '../types/toolkitMods';
import { generateBuilderKitFiles } from '../utils/builderKitGenerator';
import { generateTrailKitFiles } from '../utils/trailKitGenerator';
import {
  BUILDER_KIT_TEXTURE_SPECS,
  TRAIL_KIT_TEXTURE_SPECS,
  renderToolkitTextureCanvas,
  type ToolkitTextureSpec,
} from '../utils/toolkitTextures';
import {
  createDepositLectern,
  createLanternPole,
  createMarkerPost,
  createMossBrushBlock,
  createPicnicCamp,
  createSymmetryStation,
  createTimberSawHorse,
  createToolbeltRack,
} from '../three/toolkitProps';
import { disposeObjectTree } from '../three/minecraftModels';
import { ModSpaceHeader } from './ModSpaceHeader';

type ToolkitSubTab = 'features' | 'models' | 'simulator' | 'code';

const SUB_TABS: { id: ToolkitSubTab; label: string; icon: typeof SlidersHorizontal }[] = [
  { id: 'features', label: 'Features & Config', icon: SlidersHorizontal },
  { id: 'models', label: '3D Tools & Blocks', icon: Wrench },
  { id: 'simulator', label: 'Live Tool Simulator', icon: Sparkles },
  { id: 'code', label: 'Code & Assets', icon: Code2 },
];

function ToolkitTextureThumb({ spec }: { spec: ToolkitTextureSpec }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    const src = renderToolkitTextureCanvas(spec.id);
    target.width = src.width;
    target.height = src.height;
    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(src, 0, 0);
    }
  }, [spec.id]);
  return (
    <canvas
      ref={ref}
      className="w-12 h-12 rounded-lg border border-morning-border dark:border-dusk-border bg-[#efe3cb]/60 dark:bg-[#1a1f26]"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

function ToolkitModelInspector({
  items,
  darkMode,
}: {
  items: { id: string; label: string; note: string; recipe: string }[];
  darkMode: boolean;
}) {
  const [selectedId, setSelectedId] = useState(items[0]?.id ?? '');
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const width = el.clientWidth || 520;
    const height = el.clientHeight || 340;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(darkMode ? 0x151b23 : 0xefe6d5);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(2.5, 2.1, 3.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0.72, 0);
    controls.update();

    scene.add(new THREE.HemisphereLight(darkMode ? 0x9ec5e6 : 0xfff5e0, darkMode ? 0x26201a : 0x7b6a52, 1.0));
    const key = new THREE.DirectionalLight(0xfff1d6, 1.5);
    key.position.set(4, 6, 4);
    scene.add(key);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.55, 0.16, 24),
      new THREE.MeshStandardMaterial({ color: darkMode ? 0x2c343e : 0xc5b8a0, roughness: 0.92 }),
    );
    base.position.y = -0.08;
    scene.add(base);

    let prop: THREE.Group;
    let spinRing: THREE.Group | null = null;
    if (selectedId === 'symmetry_station') {
      const built = createSymmetryStation();
      prop = built.group;
      spinRing = built.ring;
    } else if (selectedId === 'marker_post') {
      prop = createMarkerPost();
    } else if (selectedId === 'moss_brush') {
      prop = createMossBrushBlock();
    } else if (selectedId === 'lantern_pole') {
      prop = createLanternPole(darkMode).group;
      controls.target.set(0, 0.95, 0);
    } else if (selectedId === 'toolbelt_rack') {
      prop = createToolbeltRack();
    } else if (selectedId === 'timber_saw') {
      prop = createTimberSawHorse();
    } else if (selectedId === 'deposit_lectern') {
      prop = createDepositLectern();
    } else {
      prop = createPicnicCamp(darkMode).group;
    }
    scene.add(prop);

    let raf = 0;
    let disposed = false;
    const start = performance.now();
    const tick = () => {
      if (disposed) return;
      const t = (performance.now() - start) / 1000;
      if (spinRing) spinRing.rotation.y = t * 0.9;
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const nw = el.clientWidth || 520;
      const nh = el.clientHeight || 340;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(el);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      disposeObjectTree(prop);
      base.geometry.dispose();
      (base.material as THREE.Material).dispose();
      renderer.dispose();
    };
  }, [selectedId, darkMode]);

  const active = items.find((i) => i.id === selectedId) ?? items[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 rounded-2xl border border-morning-border dark:border-dusk-border overflow-hidden bg-morning-surface dark:bg-dusk-surface">
        <div ref={mountRef} className="w-full h-[340px]" />
        {active && (
          <div className="p-4 border-t border-morning-border dark:border-dusk-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-morning-ink dark:text-dusk-ink">{active.label}</div>
              <p className="text-xs text-morning-sub dark:text-dusk-sub">{active.note}</p>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-morning-bg dark:bg-dusk-bg border border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink shrink-0">
              Recipe: {active.recipe}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelectedId(item.id)}
            className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
              selectedId === item.id
                ? 'border-pine-700 dark:border-emerald-400 bg-morning-surface dark:bg-dusk-surface shadow-xs'
                : 'border-morning-border dark:border-dusk-border bg-morning-surface/60 dark:bg-dusk-surface/60 hover:bg-morning-surface dark:hover:bg-dusk-surface'
            }`}
          >
            <div className="text-sm font-semibold text-morning-ink dark:text-dusk-ink">{item.label}</div>
            <div className="text-xs text-morning-sub dark:text-dusk-sub mt-0.5">{item.note}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function CodeExplorer({
  files,
  textures,
}: {
  files: ReturnType<typeof generateBuilderKitFiles>;
  textures: ToolkitTextureSpec[];
}) {
  const [selectedPath, setSelectedPath] = useState(files[0]?.path ?? '');
  const [copied, setCopied] = useState(false);
  const current = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = () => {
    if (!current) return;
    navigator.clipboard?.writeText(current.content).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        {textures.map((spec) => (
          <div
            key={spec.id}
            className="flex items-center gap-3 p-2.5 rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface"
          >
            <ToolkitTextureThumb spec={spec} />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-morning-ink dark:text-dusk-ink truncate">{spec.label}</div>
              <div className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub">{spec.size}×{spec.size}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface overflow-hidden">
        <div className="max-h-[460px] overflow-y-auto border-b lg:border-b-0 lg:border-r border-morning-border dark:border-dusk-border p-2 space-y-1">
          {files.map((file) => (
            <button
              key={file.path}
              type="button"
              onClick={() => setSelectedPath(file.path)}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono truncate cursor-pointer ${
                file.path === current?.path
                  ? 'bg-pine-700 text-white'
                  : 'text-morning-ink dark:text-dusk-ink hover:bg-morning-bg dark:hover:bg-dusk-bg'
              }`}
            >
              {file.path}
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 flex flex-col max-h-[460px]">
          <div className="px-4 py-2.5 border-b border-morning-border dark:border-dusk-border flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-mono font-semibold text-morning-ink dark:text-dusk-ink truncate">
                {current?.path}
              </div>
              <div className="text-[11px] text-morning-sub dark:text-dusk-sub truncate">{current?.description}</div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border border-morning-border dark:border-dusk-border hover:bg-morning-bg dark:hover:bg-dusk-bg text-morning-ink dark:text-dusk-ink shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-4 text-xs font-mono overflow-auto text-slate-800 dark:text-slate-100 leading-relaxed flex-1">
            {current?.content}
          </pre>
        </div>
      </div>
    </div>
  );
}

interface BuilderKitModViewProps {
  config: BuilderKitConfig;
  onChange: (next: BuilderKitConfig) => void;
  onExportZip: () => void;
  isExporting: boolean;
  darkMode: boolean;
}

export function BuilderKitModView({
  config,
  onChange,
  onExportZip,
  isExporting,
  darkMode,
}: BuilderKitModViewProps) {
  const [subTab, setSubTab] = useState<ToolkitSubTab>('features');
  const [symMode, setSymMode] = useState<SymmetryMode>('mirror_x');
  const [ptB, setPtB] = useState({ x: 12, y: 4, z: 6 });
  const [brushMode, setBrushMode] = useState<MossBrushMode>('mossify');

  const files = useMemo(() => generateBuilderKitFiles(config), [config]);
  const measure = useMemo(
    () => computeMeasure(0, 0, 0, ptB.x, ptB.y, ptB.z, symMode),
    [ptB, symMode],
  );

  const toggle = (key: keyof BuilderKitConfig) => {
    onChange({ ...config, [key]: !config[key] } as BuilderKitConfig);
  };

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="builderkit"
        title={config.modName}
        subtitle="Symmetry Wand & Tape Measure, Chalk Breadcrumbs & Marker Post Stencils, Moss/Copper Weathering Brush, Torch Launcher, and one-click stackable Lantern Poles."
        metadata={`${config.modId} · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · Standalone`}
        actions={
          <button
            type="button"
            disabled={isExporting}
            onClick={onExportZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#2e6076] hover:bg-[#234b5c] text-white transition-colors cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? 'Building ZIP…' : 'Download Field Kit (.zip)'}
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              subTab === id
                ? 'bg-[#2e6076] text-white border-[#2e6076]'
                : 'bg-morning-surface dark:bg-dusk-surface border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink hover:bg-morning-bg dark:hover:bg-dusk-bg'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {subTab === 'features' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              title: 'Symmetry Wand & Tape Measure',
              items: [
                { key: 'enableSymmetryWand' as const, label: 'Symmetry Wand hologram guides (X/Z/XZ/Circle)' },
                { key: 'enableTapeMeasure' as const, label: 'Tape Measure ΔX/ΔY/ΔZ block distance ruler' },
                { key: 'enableScaffoldLadders' as const, label: 'Sneak-click scaffold ladder column builder' },
              ],
              slider: {
                key: 'maxMeasureBlocks' as const,
                label: 'Max measure span',
                min: 16,
                max: 128,
                value: config.maxMeasureBlocks,
                suffix: ' blocks',
              },
            },
            {
              title: 'Chalk, Stamps & Floor Markers',
              items: [
                { key: 'enableChalkArrows' as const, label: 'Erasable chalk trail puffs' },
                { key: 'enableBreadcrumbDots' as const, label: 'Glowing cave breadcrumb dots' },
                { key: 'enableCrateStencils' as const, label: 'Marker Post stencil cycling (ORE/WOOD/FOOD…)' },
              ],
            },
            {
              title: 'Moss Brush & Copper Weathering',
              items: [
                { key: 'enableMossBrush' as const, label: 'Mossify cobblestone, stone bricks & walls' },
                { key: 'enableCopperWeathering' as const, label: 'Weather copper & crack stone bricks on demand' },
                { key: 'enableScrubClean' as const, label: 'Scrub moss & patina back to fresh blocks' },
              ],
              slider: {
                key: 'brushRadius' as const,
                label: 'Brush radius',
                min: 0,
                max: 4,
                value: config.brushRadius,
                suffix: ' blocks',
              },
            },
            {
              title: 'Torch Launcher & Lantern Poles',
              items: [
                { key: 'enableTorchLauncher' as const, label: 'Short-range ceiling/wall Torch Launcher' },
                { key: 'enableLanternPoles' as const, label: 'One-click stackable streetlamp Lantern Poles' },
              ],
              slider: {
                key: 'torchLaunchRange' as const,
                label: 'Torch launcher range',
                min: 8,
                max: 32,
                value: config.torchLaunchRange,
                suffix: 'm',
              },
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink flex items-center gap-2">
                <Hammer className="w-4 h-4 text-[#2e6076] dark:text-[#7dc0de]" />
                {card.title}
              </h3>
              <div className="space-y-2.5">
                {card.items.map((item) => (
                  <label key={item.key} className="flex items-center justify-between gap-3 text-xs cursor-pointer">
                    <span className="text-morning-ink dark:text-dusk-ink">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config[item.key])}
                      onChange={() => toggle(item.key)}
                      className="w-4 h-4 accent-[#2e6076]"
                    />
                  </label>
                ))}
              </div>
              {card.slider && (
                <div className="pt-2 border-t border-morning-border dark:border-dusk-border">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-morning-sub dark:text-dusk-sub">{card.slider.label}</span>
                    <span className="font-mono font-semibold text-morning-ink dark:text-dusk-ink">
                      {card.slider.value}{card.slider.suffix}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={card.slider.min}
                    max={card.slider.max}
                    value={card.slider.value}
                    onChange={(e) =>
                      onChange({ ...config, [card.slider.key]: Number(e.target.value) } as BuilderKitConfig)
                    }
                    className="w-full accent-[#2e6076]"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {subTab === 'models' && (
        <ToolkitModelInspector
          darkMode={darkMode}
          items={[
            {
              id: 'symmetry_station',
              label: 'Symmetry Wand & Tape Measure',
              note: 'Cyan hologram mirror ring with coiled surveyor tape measure.',
              recipe: 'Amethyst Shard + Gold Ingot + Stick',
            },
            {
              id: 'marker_post',
              label: 'Chalk Marker Post',
              note: 'Click to cycle ORE / WOOD / FOOD / TOOLS / REDSTONE / MISC stencils.',
              recipe: '2× Oak Planks + Bone Meal + 2× Stick',
            },
            {
              id: 'moss_brush',
              label: 'Moss & Weather Brush',
              note: 'Transforms cobblestone, stone bricks, walls, and copper finishes.',
              recipe: 'Moss Block + Oak Planks + Stick',
            },
            {
              id: 'lantern_pole',
              label: 'Stackable Lantern Pole',
              note: 'Right-click an existing pole with another pole to stack upward.',
              recipe: 'Lantern + 2× Iron Ingot',
            },
          ]}
        />
      )}

      {subTab === 'simulator' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
            <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
              Symmetry &amp; Tape Measure Simulator
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(['off', 'mirror_x', 'mirror_z', 'mirror_xz', 'circle'] as SymmetryMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSymMode(m)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono cursor-pointer border ${
                    symMode === m
                      ? 'bg-[#2e6076] text-white border-[#2e6076]'
                      : 'border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              {(['x', 'y', 'z'] as const).map((axis) => (
                <label key={axis} className="space-y-1">
                  <span className="font-mono text-morning-sub dark:text-dusk-sub">Point B {axis.toUpperCase()}</span>
                  <input
                    type="number"
                    min={-64}
                    max={64}
                    value={ptB[axis]}
                    onChange={(e) => setPtB({ ...ptB, [axis]: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-bg dark:bg-dusk-bg font-mono text-morning-ink dark:text-dusk-ink"
                  />
                </label>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-morning-bg dark:bg-dusk-bg border border-morning-border dark:border-dusk-border text-xs space-y-1.5">
              <div className="font-mono text-morning-ink dark:text-dusk-ink">
                ΔX={measure.dx} · ΔY={measure.dy} · ΔZ={measure.dz} · Linear={measure.euclidean.toFixed(2)} blocks
              </div>
              <div className="text-morning-sub dark:text-dusk-sub">{measure.symmetryHint}</div>
              {measure.euclidean > config.maxMeasureBlocks && (
                <div className="text-amber-600 dark:text-amber-400 font-semibold">
                  Exceeds current max span ({config.maxMeasureBlocks} blocks).
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
            <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
              Moss Brush Surface Preview
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(['mossify', 'weather', 'scrub'] as MossBrushMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBrushMode(m)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer border ${
                    brushMode === m
                      ? 'bg-[#2e6076] text-white border-[#2e6076]'
                      : 'border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink'
                  }`}
                >
                  {MOSS_BRUSH_RECIPES[m].label}
                </button>
              ))}
            </div>
            <ul className="space-y-2 text-xs">
              {MOSS_BRUSH_RECIPES[brushMode].swaps.map((s) => (
                <li
                  key={s.from}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-morning-bg dark:bg-dusk-bg border border-morning-border dark:border-dusk-border"
                >
                  <span className="text-morning-sub dark:text-dusk-sub">{s.from}</span>
                  <span className="font-mono text-[#2e6076] dark:text-[#7dc0de]">→</span>
                  <span className="font-semibold text-morning-ink dark:text-dusk-ink">{s.to}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {subTab === 'code' && <CodeExplorer files={files} textures={BUILDER_KIT_TEXTURE_SPECS} />}
    </div>
  );
}

interface TrailKitModViewProps {
  config: TrailKitConfig;
  onChange: (next: TrailKitConfig) => void;
  onExportZip: () => void;
  isExporting: boolean;
  darkMode: boolean;
}

export function TrailKitModView({
  config,
  onChange,
  onExportZip,
  isExporting,
  darkMode,
}: TrailKitModViewProps) {
  const [subTab, setSubTab] = useState<ToolkitSubTab>('features');
  const [remainingDurability, setRemainingDurability] = useState(4);
  const [hasBackup, setHasBackup] = useState(true);
  const [isNight, setIsNight] = useState(true);

  const files = useMemo(() => generateTrailKitFiles(config), [config]);
  const swapOutcome = useMemo(
    () => evaluateDurabilitySwap(remainingDurability, config.lowDurabilityThreshold, hasBackup),
    [remainingDurability, config.lowDurabilityThreshold, hasBackup],
  );

  const toggle = (key: keyof TrailKitConfig) => {
    onChange({ ...config, [key]: !config[key] } as TrailKitConfig);
  };

  return (
    <div className="space-y-6">
      <ModSpaceHeader
        variant="trailkit"
        title={config.modName}
        subtitle="Toolbelt & Low-Durability Auto-Swap, Timber Saw & Bamboo Leaf Rake, Pocket Satchel Magnet Ring & Deposit Lectern, plus Picnic Blankets, Roasting Sticks & Thermos Flasks."
        metadata={`${config.modId} · MC ${config.minecraftVersion} · Fabric ${config.fabricLoaderVersion} · Standalone`}
        actions={
          <button
            type="button"
            disabled={isExporting}
            onClick={onExportZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#4d692c] hover:bg-[#3b5221] text-white transition-colors cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? 'Building ZIP…' : 'Download Trail Kit (.zip)'}
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              subTab === id
                ? 'bg-[#4d692c] text-white border-[#4d692c]'
                : 'bg-morning-surface dark:bg-dusk-surface border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink hover:bg-morning-bg dark:hover:bg-dusk-bg'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {subTab === 'features' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              title: 'Toolbelt & Quick-Swap Pouch',
              items: [
                { key: 'enableToolbelt' as const, label: 'Quick-swap Toolbelt off-hand pouch' },
                { key: 'enableLowDurabilitySwap' as const, label: 'Auto-swap pickaxe before breaking' },
              ],
              slider: {
                key: 'lowDurabilityThreshold' as const,
                label: 'Safety swap threshold',
                min: 1,
                max: 25,
                value: config.lowDurabilityThreshold,
                suffix: ' uses',
              },
            },
            {
              title: 'Timber Saw & Leaf Sweeper',
              items: [
                { key: 'enableTimberSaw' as const, label: 'Bottom-up connected tree feller' },
                { key: 'enableAutoReplant' as const, label: 'Auto-replant matching sapling' },
                { key: 'enableLeafRake' as const, label: 'Bamboo rake gathers leaves, sticks & seeds' },
              ],
              slider: {
                key: 'maxLogsPerFell' as const,
                label: 'Max logs per fell',
                min: 16,
                max: 256,
                value: config.maxLogsPerFell,
                suffix: ' logs',
              },
            },
            {
              title: 'Pocket Satchel & Sorting Chests',
              items: [
                { key: 'enablePocketSatchel' as const, label: 'Stitched Pocket Satchel item' },
                { key: 'enableMagnetRing' as const, label: 'Toggleable drop-pull magnet ring' },
                { key: 'enableDepositLectern' as const, label: 'Deposit Lectern one-click quick-stash' },
              ],
              slider: {
                key: 'magnetRadius' as const,
                label: 'Magnet pull radius',
                min: 2,
                max: 12,
                value: config.magnetRadius,
                suffix: 'm',
              },
            },
            {
              title: 'Campfire Cooking & Picnic Blankets',
              items: [
                { key: 'enablePicnicBlanket' as const, label: 'Plaid Picnic Blanket rest cloth' },
                { key: 'enableRoastingStick' as const, label: 'Campfire marshmallow Roasting Stick' },
                { key: 'enableThermosFlask' as const, label: 'Refillable warm Thermos Flask' },
                { key: 'enableStarryNightBonus' as const, label: 'Starry-night Regeneration II rest bonus' },
              ],
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#4d692c] dark:text-[#b6d87e]" />
                {card.title}
              </h3>
              <div className="space-y-2.5">
                {card.items.map((item) => (
                  <label key={item.key} className="flex items-center justify-between gap-3 text-xs cursor-pointer">
                    <span className="text-morning-ink dark:text-dusk-ink">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config[item.key])}
                      onChange={() => toggle(item.key)}
                      className="w-4 h-4 accent-[#4d692c]"
                    />
                  </label>
                ))}
              </div>
              {card.slider && (
                <div className="pt-2 border-t border-morning-border dark:border-dusk-border">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-morning-sub dark:text-dusk-sub">{card.slider.label}</span>
                    <span className="font-mono font-semibold text-morning-ink dark:text-dusk-ink">
                      {card.slider.value}{card.slider.suffix}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={card.slider.min}
                    max={card.slider.max}
                    value={card.slider.value}
                    onChange={(e) =>
                      onChange({ ...config, [card.slider.key]: Number(e.target.value) } as TrailKitConfig)
                    }
                    className="w-full accent-[#4d692c]"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {subTab === 'models' && (
        <ToolkitModelInspector
          darkMode={darkMode}
          items={[
            {
              id: 'toolbelt_rack',
              label: 'Toolbelt & Quick-Swap Pouch',
              note: 'Holds spare pick, axe, and shovel; guards against breaking tools.',
              recipe: '5× Leather + Gold Ingot',
            },
            {
              id: 'timber_saw',
              label: 'Timber Saw & Bamboo Leaf Rake',
              note: 'Fells connected logs cleanly, replants saplings, sweeps forest drops.',
              recipe: '3× Iron + 2× Stick + Plank / 3× Bamboo + 2× Stick',
            },
            {
              id: 'deposit_lectern',
              label: 'Deposit Lectern & Magnet Ring',
              note: 'Quick-stashes matching inventory stacks into chests within 6m.',
              recipe: '3× Oak Planks + Chest + Oak Slab',
            },
            {
              id: 'picnic_camp',
              label: 'Picnic Blanket, Skewer & Thermos',
              note: 'Starry-night rest bonus beside campfire with marshmallow skewer & flask.',
              recipe: 'Red & White Carpets / Sugar + Berries + Stick',
            },
          ]}
        />
      )}

      {subTab === 'simulator' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
            <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
              Low-Durability Auto-Swap Guard
            </h3>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-morning-sub dark:text-dusk-sub">Pickaxe remaining uses</span>
                <span className="font-mono font-semibold text-morning-ink dark:text-dusk-ink">
                  {remainingDurability}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                value={remainingDurability}
                onChange={(e) => setRemainingDurability(Number(e.target.value))}
                className="w-full accent-[#4d692c]"
              />
            </div>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-morning-ink dark:text-dusk-ink">Backup pickaxe in pouch</span>
              <input
                type="checkbox"
                checked={hasBackup}
                onChange={(e) => setHasBackup(e.target.checked)}
                className="w-4 h-4 accent-[#4d692c]"
              />
            </label>
            <div
              className={`p-3.5 rounded-xl border text-xs font-medium ${
                swapOutcome.swapped
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-morning-bg dark:bg-dusk-bg border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink'
              }`}
            >
              {swapOutcome.message}
            </div>
          </div>

          <div className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-4">
            <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
              Picnic Blanket Sky &amp; Rest Bonus
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsNight(false)}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  !isNight
                    ? 'bg-[#4d692c] text-white border-[#4d692c]'
                    : 'border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink'
                }`}
              >
                Daytime Picnic
              </button>
              <button
                type="button"
                onClick={() => setIsNight(true)}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  isNight
                    ? 'bg-[#4d692c] text-white border-[#4d692c]'
                    : 'border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink'
                }`}
              >
                Starry Night
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-morning-bg dark:bg-dusk-bg border border-morning-border dark:border-dusk-border text-xs space-y-1">
              <div className="font-semibold text-morning-ink dark:text-dusk-ink">
                {isNight && config.enableStarryNightBonus
                  ? 'Regeneration II (15s) + Saturation + Starlight Sparks'
                  : 'Regeneration I (7s) + Saturation + Cozy Campfire Smoke'}
              </div>
              <div className="text-morning-sub dark:text-dusk-sub">
                Uses MC 26.2 <code className="font-mono">level.getOverworldClockTime()</code> for starry sky detection.
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'code' && <CodeExplorer files={files} textures={TRAIL_KIT_TEXTURE_SPECS} />}
    </div>
  );
}
