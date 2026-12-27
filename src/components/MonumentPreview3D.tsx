import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import { MONUMENT_BLUEPRINTS } from '../types/grandArchitect';
import {
  buildMonumentVoxels,
  buildOverlayVoxels,
  getBlockVisual,
  rotateVoxelCoord,
  type BlueprintVoxel,
  type FacingDir,
  type MonumentVoxelBlueprint,
} from '../utils/grandArchitectBlueprints';

interface MonumentPreview3DProps {
  selectedId: string;
  onSelectId: (id: string) => void;
  customBlueprint?: MonumentVoxelBlueprint | null;
  darkMode?: boolean;
}

const FACINGS: FacingDir[] = ['N', 'E', 'S', 'W'];

export function MonumentPreview3D({
  selectedId,
  onSelectId,
  customBlueprint,
  darkMode = false,
}: MonumentPreview3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const voxelGroupRef = useRef<THREE.Group | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});

  const [maxPhase, setMaxPhase] = useState<number>(3);
  const [layerSlice, setLayerSlice] = useState<number>(99);
  const [facing, setFacing] = useState<FacingDir>('N');
  const [highlightActive, setHighlightActive] = useState<boolean>(false);
  const [showPad, setShowPad] = useState<boolean>(true);
  const [showScaffolding, setShowScaffolding] = useState<boolean>(true);
  const [showFlags, setShowFlags] = useState<boolean>(true);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [snapFeedback, setSnapFeedback] = useState<string | null>(null);

  const activeBp = useMemo<MonumentVoxelBlueprint | null>(() => {
    if (selectedId === 'grandarchitect:custom_preview' && customBlueprint) {
      return customBlueprint;
    }
    return buildMonumentVoxels(selectedId) ?? buildMonumentVoxels('grandarchitect:stone_keep');
  }, [selectedId, customBlueprint]);

  // Reset slice ceiling when monument changes
  useEffect(() => {
    if (activeBp) {
      setLayerSlice(activeBp.height);
    }
  }, [activeBp?.id, activeBp?.height]);

  const effectiveSlice = activeBp ? Math.min(layerSlice, activeBp.height) : 1;

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(340, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 260);
    camera.position.set(24, 20, 26);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight('#f4f7fc', '#5c5a52', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2dc', 1.75);
    keyLight.position.set(28, 38, 22);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#8ab8e6', 0.65);
    rimLight.position.set(-24, 18, -22);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(48, 48, '#6e8296', '#b8c3ce');
    grid.position.y = -0.52;
    scene.add(grid);

    const voxelGroup = new THREE.Group();
    scene.add(voxelGroup);
    voxelGroupRef.current = voxelGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 8;
    controls.maxDistance = 95;
    controls.target.set(0, 5, 0);
    controls.update();
    controlsRef.current = controls;

    let rafId = 0;
    let needsRender = true;
    const draw = () => {
      rafId = 0;
      if (!needsRender) return;
      needsRender = false;
      controls.update();
      renderer.render(scene, camera);
    };
    const requestRender = () => {
      needsRender = true;
      if (!rafId) rafId = requestAnimationFrame(draw);
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    const ro = new ResizeObserver(() => {
      const w = Math.max(260, container.clientWidth);
      const h = Math.max(300, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    requestRender();

    return () => {
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      voxelGroupRef.current = null;
    };
  }, []);

  // Update background & fog on theme toggle
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const bgHex = darkMode ? '#141b24' : '#e9eef4';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 62, 165);
    requestRenderRef.current();
  }, [darkMode]);

  // Rebuild instanced voxels whenever blueprint or view toggles change
  useEffect(() => {
    const group = voxelGroupRef.current;
    if (!group || !activeBp) return;

    // Dispose old meshes cleanly
    while (group.children.length > 0) {
      const child = group.children.pop() as THREE.InstancedMesh;
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }

    const baseVoxels = activeBp.voxels.filter(
      (v) => v.phase <= maxPhase && v.y < effectiveSlice,
    );
    const overlays = buildOverlayVoxels(activeBp, {
      showPad,
      showScaffolding: showScaffolding && maxPhase < 3,
      showFlags,
    }).filter((v) => v.y < effectiveSlice || v.y === -1);

    const allVoxels: (BlueprintVoxel & { isOverlay?: boolean })[] = [
      ...baseVoxels,
      ...overlays.map((o) => ({ ...o, isOverlay: true })),
    ];

    const rotW = facing === 'E' || facing === 'W' ? activeBp.length : activeBp.width;
    const rotL = facing === 'E' || facing === 'W' ? activeBp.width : activeBp.length;
    const halfW = (rotW - 1) / 2;
    const halfL = (rotL - 1) / 2;

    // Group by visual bucket: blockId + dimmed flag
    const buckets = new Map<string, { blockId: string; dimmed: boolean; items: { x: number; y: number; z: number }[] }>();
    for (const v of allVoxels) {
      const dimmed = highlightActive && !v.isOverlay && v.phase !== maxPhase;
      const key = `${v.blockId}|${dimmed ? 'd' : 'a'}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { blockId: v.blockId, dimmed, items: [] };
        buckets.set(key, bucket);
      }
      const pos = rotateVoxelCoord(v, activeBp.width, activeBp.length, facing);
      bucket.items.push({ x: pos.x - halfW, y: pos.y, z: pos.z - halfL });
    }

    const dummy = new THREE.Object3D();
    for (const bucket of buckets.values()) {
      const vis = getBlockVisual(bucket.blockId);
      const [sx, sy, sz] = vis.scale ?? [1, 1, 1];
      const geom = new THREE.BoxGeometry(sx * 0.99, sy * 0.99, sz * 0.99);
      const isTransparent = bucket.dimmed || (vis.opacity !== undefined && vis.opacity < 1);
      const mat = new THREE.MeshStandardMaterial({
        color: bucket.dimmed ? '#9aa3ad' : vis.color,
        emissive: !bucket.dimmed && vis.emissive ? new THREE.Color(vis.emissive) : new THREE.Color('#000000'),
        emissiveIntensity: !bucket.dimmed && vis.emissive ? 0.55 : 0,
        roughness: vis.roughness,
        metalness: vis.metalness,
        transparent: isTransparent,
        opacity: bucket.dimmed ? 0.28 : (vis.opacity ?? 1),
      });
      const mesh = new THREE.InstancedMesh(geom, mat, bucket.items.length);
      const yOff = vis.yOffset ?? 0;
      for (let i = 0; i < bucket.items.length; i++) {
        const pt = bucket.items[i];
        dummy.position.set(pt.x, pt.y + yOff, pt.z);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      group.add(mesh);
    }

    requestRenderRef.current();
  }, [activeBp, maxPhase, effectiveSlice, facing, highlightActive, showPad, showScaffolding, showFlags]);

  // Reframe camera when monument changes
  const resetCamera = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl || !activeBp) return;
    const span = Math.max(activeBp.width, activeBp.length, activeBp.height);
    const dist = span * 1.48;
    ctrl.target.set(0, activeBp.height * 0.34, 0);
    cam.position.set(dist * 0.85, dist * 0.68, dist * 0.92);
    ctrl.update();
    requestRenderRef.current();
  };

  useEffect(() => {
    resetCamera();
  }, [activeBp?.id]);

  const handleSnapshot = () => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera || !activeBp) return;
    renderer.render(scene, camera);

    const src = renderer.domElement;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(src, 0, 0);

    // Framed title bar
    const pad = 16;
    ctx.fillStyle = 'rgba(20, 31, 44, 0.84)';
    ctx.fillRect(pad, out.height - 54, Math.min(460, out.width - pad * 2), 38);
    ctx.fillStyle = '#DFB252';
    ctx.fillRect(pad, out.height - 54, 4, 38);
    ctx.fillStyle = '#F4F1EA';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${activeBp.name}  •  P1–P${maxPhase + 1}  •  ${facing}`, pad + 14, out.height - 30);

    const url = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBp.id.split(':')[1] ?? 'monument'}-p${maxPhase + 1}.png`;
    a.click();
    setSnapFeedback('Saved PNG snapshot');
    window.setTimeout(() => setSnapFeedback(null), 2200);
  };

  const visibleCount = useMemo(() => {
    if (!activeBp) return 0;
    return activeBp.voxels.filter((v) => v.phase <= maxPhase && v.y < effectiveSlice).length;
  }, [activeBp, maxPhase, effectiveSlice]);

  return (
    <div
      data-testid="monument-preview-3d"
      className="relative rounded-2xl border border-morning-border dark:border-dusk-border overflow-hidden bg-[#e9eef4] dark:bg-[#141b24]"
      style={{ height: '560px' }}
    >
      {/* WebGL Canvas mount */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top overlay bar (wraps cleanly on narrow mobile viewports) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5 rounded-xl bg-white/88 dark:bg-[#182230]/90 border border-morning-border dark:border-dusk-border px-3 py-1.5">
          <span className="text-xs font-bold text-[#1F3F5B] dark:text-[#DFB252]">
            {activeBp?.name ?? 'Monument'}
          </span>
          <span className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub">
            {activeBp ? `${activeBp.width}×${activeBp.length}×${activeBp.height}` : ''} · {visibleCount.toLocaleString()} blocks · {facing}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSnapshot}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/92 dark:bg-[#182230]/94 border border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink hover:bg-white dark:hover:bg-[#223044] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Snapshot PNG
          </button>
          <button
            type="button"
            onClick={resetCamera}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/92 dark:bg-[#182230]/94 border border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink hover:bg-white dark:hover:bg-[#223044] cursor-pointer"
            aria-label="Reset camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {snapFeedback && (
        <div className="absolute top-14 right-3 rounded-lg bg-[#1F3F5B] text-white text-[11px] font-semibold px-3 py-1.5">
          {snapFeedback}
        </div>
      )}

      {/* Collapsible bottom control dock */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center gap-1.5 pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold bg-white/92 dark:bg-[#182230]/95 border border-morning-border dark:border-dusk-border text-morning-ink dark:text-dusk-ink hover:bg-white dark:hover:bg-[#223044] cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full max-w-4xl rounded-xl bg-white/94 dark:bg-[#182230]/96 border border-morning-border dark:border-dusk-border p-3 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
            {/* Monument picker + facing */}
            <div className="md:col-span-4 flex flex-col gap-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wide text-morning-sub dark:text-dusk-sub">
                Monument & Facing
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedId}
                  onChange={(e) => onSelectId(e.target.value)}
                  className="flex-1 min-w-0 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-morning-ink dark:text-dusk-ink px-2 py-1.5 text-xs font-medium"
                >
                  {customBlueprint && (
                    <option value="grandarchitect:custom_preview">
                      Custom: {customBlueprint.name}
                    </option>
                  )}
                  {MONUMENT_BLUEPRINTS.map((bp) => (
                    <option key={bp.id} value={bp.id}>
                      {bp.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center rounded-lg border border-morning-border dark:border-dusk-border overflow-hidden">
                  {FACINGS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setFacing(d)}
                      className={`px-2 py-1.5 text-[11px] font-mono font-bold cursor-pointer ${
                        facing === d
                          ? 'bg-[#1F3F5B] text-white'
                          : 'bg-morning-surface dark:bg-dusk-surface text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Phase slider + Y-layer slice */}
            <div className="md:col-span-4 grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wide text-morning-sub dark:text-dusk-sub">
                  Phase: P1–P{maxPhase + 1}
                </span>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={1}
                  value={maxPhase}
                  onChange={(e) => setMaxPhase(Number(e.target.value))}
                  aria-label="Construction phase"
                  className="accent-[#1F3F5B]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wide text-morning-sub dark:text-dusk-sub">
                  Layer Y: {effectiveSlice}/{activeBp?.height ?? 16}
                </span>
                <input
                  type="range"
                  min={1}
                  max={activeBp?.height ?? 16}
                  step={1}
                  value={effectiveSlice}
                  onChange={(e) => setLayerSlice(Number(e.target.value))}
                  aria-label="Layer slice height"
                  className="accent-[#1F3F5B]"
                />
              </div>
            </div>

            {/* Overlay toggles */}
            <div className="md:col-span-4 flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wide text-morning-sub dark:text-dusk-sub">
                Site Overlays
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Pad', on: showPad, toggle: () => setShowPad((v) => !v) },
                  { label: 'Scaffold & Crane', on: showScaffolding, toggle: () => setShowScaffolding((v) => !v) },
                  { label: 'Flags', on: showFlags, toggle: () => setShowFlags((v) => !v) },
                  { label: 'Highlight Phase', on: highlightActive, toggle: () => setHighlightActive((v) => !v) },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={opt.toggle}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                      opt.on
                        ? 'bg-[#e8eff6] dark:bg-[#172838] border-[#1F3F5B] dark:border-[#DFB252] text-[#1F3F5B] dark:text-[#DFB252]'
                        : 'bg-morning-surface dark:bg-dusk-surface border-morning-border dark:border-dusk-border text-morning-sub dark:text-dusk-sub'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
