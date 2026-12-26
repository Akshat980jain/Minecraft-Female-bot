import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FemaleSkinPalette, NametagMode, ProfessionOverlay, RenderStrategy } from '../types/mod';
import {
  buildBabyVillagerModel,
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
import { loadNormalizedBabyAsset, resolveBabySourceUrl } from '../utils/babyTextures';
import { FEMALE_BASE_TEXTURE_URL } from '../utils/planData';
import {
  applyGoldenHourMood,
  createGoldenHourLighting,
  createRadialContactShadowTexture,
  createWarmStonePedestal,
  getGoldenHourPalette,
  type GoldenHourLightRefs,
} from '../three/goldenHourRig';

export type VillagerViewMode = 'adults' | 'babies' | 'family' | 'female';

interface VillagerViewer3DProps {
  renderStrategy: RenderStrategy;
  profession: ProfessionOverlay;
  nametagMode: NametagMode;
  maleSymbol: string;
  femaleSymbol: string;
  compareMode?: boolean;
  viewMode?: VillagerViewMode;
  customTextureUrl?: string | null;
  customBabyMaleUrl?: string | null;
  customBabyFemaleUrl?: string | null;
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

const HIDDEN_TAG: NametagScreenPos = { x: 0, y: 0, visible: false };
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
  const tex =
    source instanceof HTMLCanvasElement
      ? new THREE.CanvasTexture(source)
      : new THREE.Texture(source);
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
  viewMode,
  customTextureUrl,
  customBabyMaleUrl,
  customBabyFemaleUrl,
  hideFemaleProfessionOverlays = false,
  skinPalette,
  heightClass = 'h-[420px]',
  compact = false,
  cameraPreset = 'threeQuarter',
  darkMode = false,
}: VillagerViewer3DProps) {
  const activeMode: VillagerViewMode = viewMode ?? (compareMode ? 'adults' : 'female');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoverTarget, setHoverTarget] = useState<'none' | 'male' | 'female' | 'babyMale' | 'babyFemale'>('none');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [maleTag, setMaleTag] = useState<NametagScreenPos>(HIDDEN_TAG);
  const [femaleTag, setFemaleTag] = useState<NametagScreenPos>(HIDDEN_TAG);
  const [babyMaleTag, setBabyMaleTag] = useState<NametagScreenPos>(HIDDEN_TAG);
  const [babyFemaleTag, setBabyFemaleTag] = useState<NametagScreenPos>(HIDDEN_TAG);

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    actorsGroup: THREE.Group;
    femaleModel: ArticulatedModel | null;
    maleModel: ArticulatedModel | null;
    babyMaleModel: ArticulatedModel | null;
    babyFemaleModel: ArticulatedModel | null;
    requestRender: () => void;
    isSoftwareGl: boolean;
    texturesToDispose: THREE.Texture[];
    lightRefs: GoldenHourLightRefs;
    pedestal: ReturnType<typeof createWarmStonePedestal>;
    grid: THREE.GridHelper;
  } | null>(null);

  const propsRef = useRef({ activeMode, nametagMode, cameraPreset });
  propsRef.current = { activeMode, nametagMode, cameraPreset };

  // Mount Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.5, 400);
    camera.position.set(28, 30, 74);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const lightRefs = createGoldenHourLighting(scene, renderer, {
      darkMode,
      isSoftwareGl,
      shadowBounds: 45,
      keyPosition: [42, 68, 52],
      rimPosition: [-45, 30, -45],
      fogNear: 120,
      fogFar: 260,
    });

    const pedestal = createWarmStonePedestal({
      topRadius: 42,
      bottomRadius: 44,
      height: 2.2,
      darkMode,
    });
    scene.add(pedestal.group);

    const shadowTex = createRadialContactShadowTexture(0.34);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 32),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.04;
    scene.add(shadowPlane);

    const pInit = getGoldenHourPalette(darkMode);
    const grid = new THREE.GridHelper(68, 8, pInit.gridPrimaryHex, pInit.gridSecondaryHex);
    grid.position.y = 0.02;
    scene.add(grid);

    const actorsGroup = new THREE.Group();
    scene.add(actorsGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 17, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 16;
    controls.maxDistance = 150;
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
        if (!model || !model.group.visible) return HIDDEN_TAG;
        _projVec.set(model.group.position.x, model.nametagAnchorY, model.group.position.z);
        _projVec.project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) return HIDDEN_TAG;
        return {
          x: (_projVec.x * 0.5 + 0.5) * w,
          y: (-_projVec.y * 0.5 + 0.5) * h,
          visible: true,
        };
      };

      setMaleTag(project(ctx.maleModel));
      setFemaleTag(project(ctx.femaleModel));
      setBabyMaleTag(project(ctx.babyMaleModel));
      setBabyFemaleTag(project(ctx.babyFemaleModel));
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
      babyMaleModel: null,
      babyFemaleModel: null,
      requestRender,
      isSoftwareGl,
      texturesToDispose: [],
      lightRefs,
      pedestal,
      grid,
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
      pedestal.dispose();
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
    applyGoldenHourMood(ctx.lightRefs, darkMode);
    const p = getGoldenHourPalette(darkMode);
    ctx.pedestal.topMat.color.setHex(p.pedestalTopHex);
    ctx.pedestal.sideMat.color.setHex(p.pedestalSideHex);
    ctx.pedestal.trimMat.color.setHex(darkMode ? 0x6b5332 : 0xb88f4c);
    const gridMats = Array.isArray(ctx.grid.material) ? ctx.grid.material : [ctx.grid.material];
    if (gridMats[0] instanceof THREE.LineBasicMaterial) gridMats[0].color.setHex(p.gridPrimaryHex);
    if (gridMats[1] instanceof THREE.LineBasicMaterial) gridMats[1].color.setHex(p.gridSecondaryHex);
    ctx.requestRender();
  }, [darkMode]);

  // Update camera preset cleanly per activeMode
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;

    if (activeMode === 'babies') {
      const dist = compact ? 52 : 44;
      const targetY = 9.2;
      if (cameraPreset === 'front') {
        ctx.camera.position.set(0, targetY + 2.5, dist);
        ctx.controls.target.set(0, targetY, 0);
      } else if (cameraPreset === 'back') {
        ctx.camera.position.set(0, targetY + 4, -dist);
        ctx.controls.target.set(0, targetY, 0);
      } else if (cameraPreset === 'closeup') {
        ctx.camera.position.set(10, 14.5, 38);
        ctx.controls.target.set(0, 11.2, 0);
      } else {
        ctx.camera.position.set(16, targetY + 6.5, dist);
        ctx.controls.target.set(0, targetY, 0);
      }
    } else if (activeMode === 'family') {
      const dist = compact ? 106 : 94;
      const targetY = 15.5;
      if (cameraPreset === 'front') {
        ctx.camera.position.set(0, targetY + 4, dist);
        ctx.controls.target.set(0, targetY, 2);
      } else if (cameraPreset === 'back') {
        ctx.camera.position.set(0, targetY + 8, -dist);
        ctx.controls.target.set(0, targetY, 2);
      } else if (cameraPreset === 'closeup') {
        ctx.camera.position.set(10, 15, 36);
        ctx.controls.target.set(0, 11.5, 11);
      } else {
        ctx.camera.position.set(34, targetY + 13, dist);
        ctx.controls.target.set(0, targetY, 2);
      }
    } else {
      const isPair = activeMode === 'adults';
      const dist = isPair ? (compact ? 88 : 76) : 62;
      const targetY = compact ? 19.5 : 17.5;
      if (cameraPreset === 'front') {
        ctx.camera.position.set(0, targetY + 4, dist);
        ctx.controls.target.set(0, targetY, 0);
      } else if (cameraPreset === 'back') {
        ctx.camera.position.set(0, targetY + 7, -dist);
        ctx.controls.target.set(0, targetY, 0);
      } else if (cameraPreset === 'closeup') {
        ctx.camera.position.set(isPair ? 12 : 8, 28, 36);
        ctx.controls.target.set(isPair ? 10 : 0, 24, 0);
      } else {
        ctx.camera.position.set(isPair ? 28 : 24, targetY + 11, dist);
        ctx.controls.target.set(0, targetY, 0);
      }
    }
    ctx.controls.update();
    ctx.requestRender();
  }, [cameraPreset, activeMode, compact]);

  // Rebuild villager meshes when texture, strategy, profession, view mode, or baby skins change
  useEffect(() => {
    let cancelled = false;
    const ctx = sceneRef.current;
    if (!ctx) return;

    async function rebuildActors() {
      if (!ctx) return;
      try {
        setLoadError(null);
        const femaleUrl = customTextureUrl || FEMALE_BASE_TEXTURE_URL;
        const needBabies = activeMode === 'babies' || activeMode === 'family';

        const [femaleImg, boyBabyAsset, girlBabyAsset] = await Promise.all([
          loadImageFromUrl(femaleUrl),
          needBabies ? loadNormalizedBabyAsset(resolveBabySourceUrl('male', { male: customBabyMaleUrl })) : null,
          needBabies ? loadNormalizedBabyAsset(resolveBabySourceUrl('female', { female: customBabyFemaleUrl })) : null,
        ]);
        if (cancelled) return;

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

        let babyMaleModel: ArticulatedModel | null = null;
        let babyFemaleModel: ArticulatedModel | null = null;

        if (boyBabyAsset && girlBabyAsset) {
          const boyTex = makePixelTexture(boyBabyAsset.canvas);
          const girlTex = makePixelTexture(girlBabyAsset.canvas);
          ctx.texturesToDispose.push(boyTex, girlTex);
          babyMaleModel = buildBabyVillagerModel(boyTex, { isGirl: false });
          babyFemaleModel = buildBabyVillagerModel(girlTex, { isGirl: true });
        }

        if (activeMode === 'adults') {
          maleModel.group.position.set(-14, 0, 0);
          maleModel.group.rotation.y = 0.14;
          femaleModel.group.position.set(14, 0, 0);
          femaleModel.group.rotation.y = -0.14;
          ctx.actorsGroup.add(maleModel.group, femaleModel.group);
        } else if (activeMode === 'babies' && babyMaleModel && babyFemaleModel) {
          maleModel.group.visible = false;
          femaleModel.group.visible = false;
          babyMaleModel.group.position.set(-9.5, 0, 0);
          babyMaleModel.group.rotation.y = 0.16;
          babyFemaleModel.group.position.set(9.5, 0, 0);
          babyFemaleModel.group.rotation.y = -0.16;
          ctx.actorsGroup.add(babyMaleModel.group, babyFemaleModel.group);
        } else if (activeMode === 'family' && babyMaleModel && babyFemaleModel) {
          maleModel.group.position.set(-16.5, 0, -4);
          maleModel.group.rotation.y = 0.15;
          femaleModel.group.position.set(16.5, 0, -4);
          femaleModel.group.rotation.y = -0.15;
          babyMaleModel.group.position.set(-6.5, 0, 12);
          babyMaleModel.group.rotation.y = 0.12;
          babyFemaleModel.group.position.set(6.5, 0, 12);
          babyFemaleModel.group.rotation.y = -0.12;
          ctx.actorsGroup.add(
            maleModel.group,
            femaleModel.group,
            babyMaleModel.group,
            babyFemaleModel.group,
          );
        } else {
          maleModel.group.visible = false;
          femaleModel.group.position.set(0, 0, 0);
          femaleModel.group.rotation.y = 0;
          ctx.actorsGroup.add(femaleModel.group);
        }

        ctx.maleModel = maleModel;
        ctx.femaleModel = femaleModel;
        ctx.babyMaleModel = babyMaleModel;
        ctx.babyFemaleModel = babyFemaleModel;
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
    activeMode,
    customTextureUrl,
    customBabyMaleUrl,
    customBabyFemaleUrl,
    hideFemaleProfessionOverlays,
    skinPalette,
  ]);

  const profLabel =
    profession === 'none'
      ? 'Villager'
      : profession.charAt(0).toUpperCase() + profession.slice(1);

  const showMaleTag =
    (activeMode === 'adults' || activeMode === 'family') &&
    maleTag.visible &&
    (nametagMode === 'always' || (nametagMode === 'hover' && hoverTarget === 'male'));
  const showFemaleTag =
    activeMode !== 'babies' &&
    femaleTag.visible &&
    (nametagMode === 'always' || (nametagMode === 'hover' && hoverTarget === 'female'));
  const showBabyMaleTag =
    (activeMode === 'babies' || activeMode === 'family') &&
    babyMaleTag.visible &&
    (nametagMode === 'always' || (nametagMode === 'hover' && hoverTarget === 'babyMale'));
  const showBabyFemaleTag =
    (activeMode === 'babies' || activeMode === 'family') &&
    babyFemaleTag.visible &&
    (nametagMode === 'always' || (nametagMode === 'hover' && hoverTarget === 'babyFemale'));

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden rounded-2xl border border-morning-border dark:border-dusk-border bg-[#efe3cb] dark:bg-[#1b1a29] select-none`}
      data-testid="villager-3d-viewport"
      data-strategy={renderStrategy}
      data-profession={profession}
      data-view-mode={activeMode}
      onMouseMove={(e) => {
        if (nametagMode !== 'hover') return;
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        const relY = (e.clientY - rect.top) / rect.height;
        if (activeMode === 'babies') {
          setHoverTarget(relX < 0.48 ? 'babyMale' : relX > 0.52 ? 'babyFemale' : 'none');
        } else if (activeMode === 'family') {
          if (relY > 0.52) {
            setHoverTarget(relX < 0.5 ? 'babyMale' : 'babyFemale');
          } else {
            setHoverTarget(relX < 0.5 ? 'male' : 'female');
          }
        } else if (activeMode === 'adults') {
          setHoverTarget(relX < 0.48 ? 'male' : relX > 0.52 ? 'female' : 'none');
        } else {
          setHoverTarget(relX > 0.25 && relX < 0.75 ? 'female' : 'none');
        }
      }}
      onMouseLeave={() => setHoverTarget('none')}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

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

      {showBabyMaleTag && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-sm text-xs font-mono font-medium text-white bg-black/70 whitespace-nowrap"
          style={{ left: `${babyMaleTag.x}px`, top: `${babyMaleTag.y}px` }}
        >
          Boy Baby {maleSymbol}
        </div>
      )}

      {showBabyFemaleTag && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-sm text-xs font-mono font-medium text-white bg-black/70 whitespace-nowrap"
          style={{ left: `${babyFemaleTag.x}px`, top: `${babyFemaleTag.y}px` }}
        >
          Girl Baby {femaleSymbol}
        </div>
      )}

      {!compact && (
        <div className="pointer-events-none absolute top-3 left-3 text-xs text-slate-600 dark:text-slate-300 bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded-md px-2.5 py-1">
          Drag to orbit · Scroll to zoom
          {nametagMode === 'hover' ? ' · Hover model for nametag' : ''}
        </div>
      )}

      {!loadError && activeMode === 'adults' && (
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

      {!loadError && activeMode === 'babies' && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            Boy Baby · 64×64 Tiny Takeover UV
          </span>
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            Girl Baby · 64×64 Crisp Pixel Art
          </span>
        </div>
      )}

      {!loadError && activeMode === 'family' && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            Full Family · Male, Female, Boy &amp; Girl Babies
          </span>
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            MC 26.2 Baby UVs · 64×64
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
