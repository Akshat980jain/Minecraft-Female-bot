import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FemaleSkinPalette, NametagMode, ProfessionOverlay, RenderStrategy } from '../types/mod';
import {
  buildHumanoidFemaleModel,
  buildVillagerModel,
  disposeObjectTree,
  type ArticulatedModel,
} from '../three/minecraftModels';
import {
  createConvertedVillagerDataUrl,
  createMaleVillagerTextureCanvas,
  createProfessionOverlayCanvas,
  createRecoloredSkinCanvas,
  extractRgbaFromImage,
  loadImageFromUrl,
} from '../utils/proceduralTextures';
import { FEMALE_BASE_TEXTURE_URL } from '../utils/planData';

interface VillagerViewer3DProps {
  renderStrategy: RenderStrategy;
  profession: ProfessionOverlay;
  nametagMode: NametagMode;
  maleSymbol: string;
  femaleSymbol: string;
  compareMode?: boolean;
  customTextureUrl?: string | null;
  hideFemaleProfessionOverlays?: boolean;
  skinPalette?: FemaleSkinPalette;
  heightClass?: string;
  compact?: boolean;
  cameraPreset?: 'front' | 'threeQuarter' | 'back' | 'closeup';
  darkMode?: boolean;
}

interface NametagScreenPos {
  x: number;
  y: number;
  visible: boolean;
}

const _projVec = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makePixelTexture(source: HTMLImageElement | HTMLCanvasElement): THREE.Texture {
  const tex = source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(source) : new THREE.Texture(source);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function VillagerViewer3D({
  renderStrategy,
  profession,
  nametagMode,
  maleSymbol,
  femaleSymbol,
  compareMode = true,
  customTextureUrl,
  hideFemaleProfessionOverlays = false,
  skinPalette,
  heightClass = 'h-[420px]',
  compact = false,
  cameraPreset = 'threeQuarter',
  darkMode = false,
}: VillagerViewer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoverTarget, setHoverTarget] = useState<'none' | 'male' | 'female'>('none');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [maleTag, setMaleTag] = useState<NametagScreenPos>({ x: 0, y: 0, visible: false });
  const [femaleTag, setFemaleTag] = useState<NametagScreenPos>({ x: 0, y: 0, visible: false });

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    actorsGroup: THREE.Group;
    femaleModel: ArticulatedModel | null;
    maleModel: ArticulatedModel | null;
    requestRender: () => void;
    isSoftwareGl: boolean;
    texturesToDispose: THREE.Texture[];
    floorMat: THREE.MeshStandardMaterial;
  } | null>(null);

  const propsRef = useRef({
    compareMode,
    nametagMode,
    cameraPreset,
  });
  propsRef.current = { compareMode, nametagMode, cameraPreset };

  // Mount Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(darkMode ? 0x0f172a : 0xeef2f6);
    scene.fog = new THREE.Fog(darkMode ? 0x0f172a : 0xeef2f6, 120, 260);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.5, 400);
    camera.position.set(28, 30, 74);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm key + cool sky/ground hemisphere + subtle rim light
    const hemi = new THREE.HemisphereLight(0xeef5ff, 0x807568, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.05);
    keyLight.position.set(42, 68, 52);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -45;
    keyLight.shadow.camera.right = 45;
    keyLight.shadow.camera.top = 45;
    keyLight.shadow.camera.bottom = -45;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa5d8ff, 0.5);
    rimLight.position.set(-45, 30, -45);
    scene.add(rimLight);

    // Subtle procedural grass/workshop studio plinth
    const floorGeo = new THREE.CylinderGeometry(38, 40, 2, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: darkMode ? 0x1e293b : 0xdde3ea,
      roughness: 0.92,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -1, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    // Soft radial contact shadow decal
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.34)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 30),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.04;
    scene.add(shadowPlane);

    const grid = new THREE.GridHelper(64, 8, darkMode ? 0x334155 : 0xc1cbd6, darkMode ? 0x1f2937 : 0xd0d8e1);
    grid.position.y = 0.02;
    scene.add(grid);

    const actorsGroup = new THREE.Group();
    scene.add(actorsGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 17, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 24;
    controls.maxDistance = 135;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    container.appendChild(renderer.domElement);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

    const updateNametagProjections = () => {
      const ctx = sceneRef.current;
      if (!ctx) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;

      const project = (model: ArticulatedModel | null): NametagScreenPos => {
        if (!model || !model.group.visible) return { x: 0, y: 0, visible: false };
        _projVec.set(model.group.position.x, model.nametagAnchorY, model.group.position.z);
        _projVec.project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) return { x: 0, y: 0, visible: false };
        return {
          x: (_projVec.x * 0.5 + 0.5) * w,
          y: (-_projVec.y * 0.5 + 0.5) * h,
          visible: true,
        };
      };

      setMaleTag(project(ctx.maleModel));
      setFemaleTag(project(ctx.femaleModel));
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        updateNametagProjections();
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);

    const handleResize = () => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      actorsGroup,
      femaleModel: null,
      maleModel: null,
      requestRender,
      isSoftwareGl,
      texturesToDispose: [],
      floorMat,
    };

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      if (sceneRef.current) {
        disposeObjectTree(sceneRef.current.actorsGroup);
        sceneRef.current.texturesToDispose.forEach((t) => t.dispose());
      }
      envTex.dispose();
      shadowTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update theme colors without tearing down WebGL context
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    const bgHex = darkMode ? 0x0f172a : 0xeef2f6;
    ctx.scene.background = new THREE.Color(bgHex);
    ctx.scene.fog = new THREE.Fog(bgHex, 120, 260);
    ctx.floorMat.color.setHex(darkMode ? 0x1e293b : 0xdde3ea);
    ctx.requestRender();
  }, [darkMode]);

  // Update camera preset cleanly
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    const dist = compareMode ? (compact ? 88 : 76) : 62;
    const targetY = compact ? 19.5 : 17.5;
    if (cameraPreset === 'front') {
      ctx.camera.position.set(0, targetY + 4, dist);
      ctx.controls.target.set(0, targetY, 0);
    } else if (cameraPreset === 'back') {
      ctx.camera.position.set(0, targetY + 7, -dist);
      ctx.controls.target.set(0, targetY, 0);
    } else if (cameraPreset === 'closeup') {
      ctx.camera.position.set(compareMode ? 12 : 8, 28, 36);
      ctx.controls.target.set(compareMode ? 10 : 0, 24, 0);
    } else {
      ctx.camera.position.set(compareMode ? 28 : 24, targetY + 11, dist);
      ctx.controls.target.set(0, targetY, 0);
    }
    ctx.controls.update();
    ctx.requestRender();
  }, [cameraPreset, compareMode, compact]);

  // Rebuild villager meshes when texture, strategy, profession, or compare mode changes
  useEffect(() => {
    let cancelled = false;
    const ctx = sceneRef.current;
    if (!ctx) return;

    async function rebuildActors() {
      if (!ctx) return;
      try {
        setLoadError(null);
        const femaleUrl = customTextureUrl || FEMALE_BASE_TEXTURE_URL;
        const femaleImg = await loadImageFromUrl(femaleUrl);
        if (cancelled) return;

        // Clean up previous meshes & textures
        disposeObjectTree(ctx.actorsGroup);
        ctx.actorsGroup.clear();
        ctx.texturesToDispose.forEach((t) => t.dispose());
        ctx.texturesToDispose = [];

        const maleCanvas = createMaleVillagerTextureCanvas();
        const maleTex = makePixelTexture(maleCanvas);
        ctx.texturesToDispose.push(maleTex);

        const overlayCanvas = createProfessionOverlayCanvas(profession);
        const overlayTex = overlayCanvas ? makePixelTexture(overlayCanvas) : null;
        if (overlayTex) ctx.texturesToDispose.push(overlayTex);

        let femaleTex: THREE.Texture;
        if (renderStrategy === 'vanilla_converted') {
          const { rgba, width, height } = extractRgbaFromImage(femaleImg);
          const { canvas } = createConvertedVillagerDataUrl(rgba, width, height, skinPalette);
          femaleTex = makePixelTexture(canvas);
        } else if (skinPalette?.enabled) {
          const { rgba, width, height } = extractRgbaFromImage(femaleImg);
          const { canvas } = createRecoloredSkinCanvas(rgba, width, height, skinPalette);
          femaleTex = makePixelTexture(canvas);
        } else {
          femaleTex = makePixelTexture(femaleImg);
        }
        ctx.texturesToDispose.push(femaleTex);

        const showBrim = profession === 'farmer';
        const femaleOverlay = hideFemaleProfessionOverlays ? null : overlayTex;
        const femaleBrim = hideFemaleProfessionOverlays ? false : showBrim;

        const femaleModel =
          renderStrategy === 'humanoid'
            ? buildHumanoidFemaleModel(femaleTex, femaleOverlay, femaleBrim)
            : buildVillagerModel(femaleTex, femaleOverlay, femaleBrim);

        const maleModel = buildVillagerModel(maleTex, overlayTex, showBrim);

        if (compareMode) {
          maleModel.group.position.set(-14, 0, 0);
          maleModel.group.rotation.y = 0.14;
          femaleModel.group.position.set(14, 0, 0);
          femaleModel.group.rotation.y = -0.14;
          ctx.actorsGroup.add(maleModel.group);
          ctx.actorsGroup.add(femaleModel.group);
        } else {
          maleModel.group.visible = false;
          femaleModel.group.position.set(0, 0, 0);
          femaleModel.group.rotation.y = 0;
          ctx.actorsGroup.add(femaleModel.group);
        }

        ctx.maleModel = maleModel;
        ctx.femaleModel = femaleModel;
        ctx.requestRender();
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to render 3D textures');
        }
      }
    }

    rebuildActors();

    return () => {
      cancelled = true;
    };
  }, [
    renderStrategy,
    profession,
    compareMode,
    customTextureUrl,
    hideFemaleProfessionOverlays,
    skinPalette,
  ]);

  const profLabel =
    profession === 'none'
      ? 'Villager'
      : profession.charAt(0).toUpperCase() + profession.slice(1);

  const showMaleTag =
    compareMode &&
    maleTag.visible &&
    (nametagMode === 'always' || (nametagMode === 'hover' && hoverTarget === 'male'));
  const showFemaleTag =
    femaleTag.visible &&
    (nametagMode === 'always' || (nametagMode === 'hover' && hoverTarget === 'female'));

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 select-none`}
      data-testid="villager-3d-viewport"
      data-strategy={renderStrategy}
      data-profession={profession}
      onMouseMove={(e) => {
        if (nametagMode !== 'hover') return;
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        if (compareMode) {
          setHoverTarget(relX < 0.48 ? 'male' : relX > 0.52 ? 'female' : 'none');
        } else {
          setHoverTarget(relX > 0.25 && relX < 0.75 ? 'female' : 'none');
        }
      }}
      onMouseLeave={() => setHoverTarget('none')}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minecraft-style crisp 2D projected nametags (no backdrop-filter over WebGL) */}
      {showMaleTag && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-sm text-xs font-mono font-medium text-white bg-black/70 whitespace-nowrap"
          style={{ left: `${maleTag.x}px`, top: `${maleTag.y}px` }}
        >
          {profLabel} {maleSymbol}
        </div>
      )}

      {showFemaleTag && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-sm text-xs font-mono font-medium text-white bg-black/70 whitespace-nowrap"
          style={{ left: `${femaleTag.x}px`, top: `${femaleTag.y}px` }}
        >
          {profLabel} {femaleSymbol}
        </div>
      )}

      {/* Subtle corner orientation hint (no pulsing dots or clutter) */}
      {!compact && (
        <div className="pointer-events-none absolute top-3 left-3 text-xs text-slate-600 dark:text-slate-300 bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded-md px-2.5 py-1">
          Drag to orbit · Scroll to zoom
          {nametagMode === 'hover' ? ' · Hover model for nametag' : ''}
        </div>
      )}

      {compareMode && !loadError && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            Male · Vanilla Villager
          </span>
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            Female ·{' '}
            {renderStrategy === 'humanoid'
              ? 'Humanoid Rig'
              : renderStrategy === 'vanilla_converted'
                ? 'Converted Villager UV'
                : 'Raw PNG (UV Mismatch)'}
          </span>
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100/95 dark:bg-slate-900/95 p-6 text-center">
          <div className="max-w-sm">
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">
              Texture preview unavailable
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{loadError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
