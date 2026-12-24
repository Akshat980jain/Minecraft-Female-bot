import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildIronGolemModel } from '../three/golemModels';
import { disposeObjectTree, type ArticulatedModel } from '../three/minecraftModels';
import { GOLEM_TEXTURE_URLS } from '../utils/golemConfigDefaults';
import {
  buildConvertedBabyGolemCanvas,
  buildConvertedFemaleGolemCanvas,
} from '../utils/golemUvConverter';
import { loadImageFromUrl } from '../utils/proceduralTextures';
import {
  applyGoldenHourMood,
  createGoldenHourLighting,
  createRadialContactShadowTexture,
  createWarmStonePedestal,
  getGoldenHourPalette,
  type GoldenHourLightRefs,
} from '../three/goldenHourRig';

interface GolemViewer3DProps {
  cameraPreset?: 'threeQuarter' | 'front' | 'back' | 'closeup';
  focusVariant?: 'all' | 'male' | 'female' | 'baby';
  showNametags?: boolean;
  darkMode?: boolean;
  heightClass?: string;
}

interface TagPos {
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

function makeNearestTexture(img: HTMLImageElement): THREE.Texture {
  const tex = new THREE.Texture(img);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function GolemViewer3D({
  cameraPreset = 'threeQuarter',
  focusVariant = 'all',
  showNametags = true,
  darkMode = false,
  heightClass = 'h-[360px]',
}: GolemViewer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tags, setTags] = useState<{ male: TagPos; female: TagPos; baby: TagPos }>({
    male: { x: 0, y: 0, visible: false },
    female: { x: 0, y: 0, visible: false },
    baby: { x: 0, y: 0, visible: false },
  });

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    actorsGroup: THREE.Group;
    models: {
      male: ArticulatedModel | null;
      female: ArticulatedModel | null;
      baby: ArticulatedModel | null;
    };
    requestRender: () => void;
    texturesToDispose: THREE.Texture[];
    lightRefs: GoldenHourLightRefs;
    pedestal: ReturnType<typeof createWarmStonePedestal>;
    grid: THREE.GridHelper;
  } | null>(null);

  // Mount Three.js renderer and studio scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.5, 500);
    camera.position.set(28, 36, 108);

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
      shadowBounds: 65,
      keyPosition: [48, 82, 64],
      rimPosition: [-55, 42, -55],
      fogNear: 150,
      fogFar: 320,
    });

    // Warm stone & brass-trimmed golden-hour plaza pedestal
    const pedestal = createWarmStonePedestal({
      topRadius: 52,
      bottomRadius: 54,
      height: 2.4,
      darkMode,
    });
    scene.add(pedestal.group);

    const pInit = getGoldenHourPalette(darkMode);
    const grid = new THREE.GridHelper(88, 11, pInit.gridPrimaryHex, pInit.gridSecondaryHex);
    grid.position.y = 0.03;
    scene.add(grid);

    const shadowTex = createRadialContactShadowTexture(0.3);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(82, 34),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.05;
    scene.add(shadowPlane);

    const actorsGroup = new THREE.Group();
    scene.add(actorsGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 21, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 30;
    controls.maxDistance = 180;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    container.appendChild(renderer.domElement);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

    const updateTags = () => {
      const ctx = sceneRef.current;
      if (!ctx) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 360;

      const project = (m: ArticulatedModel | null): TagPos => {
        if (!m || !m.group.visible) return { x: 0, y: 0, visible: false };
        _projVec.set(m.group.position.x, m.nametagAnchorY, m.group.position.z);
        _projVec.project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) return { x: 0, y: 0, visible: false };
        return {
          x: (_projVec.x * 0.5 + 0.5) * w,
          y: (-_projVec.y * 0.5 + 0.5) * h,
          visible: true,
        };
      };

      setTags({
        male: project(ctx.models.male),
        female: project(ctx.models.female),
        baby: project(ctx.models.baby),
      });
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
        updateTags();
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    });
    resizeObserver.observe(container);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      actorsGroup,
      models: { male: null, female: null, baby: null },
      requestRender,
      texturesToDispose: [],
      lightRefs,
      pedestal,
      grid,
    };

    // Load male raw vanilla UV + converted vanilla-UV female & baby textures (1:1 Minecraft match)
    let cancelled = false;
    Promise.all([
      loadImageFromUrl(GOLEM_TEXTURE_URLS.male),
      buildConvertedFemaleGolemCanvas(GOLEM_TEXTURE_URLS.female, '256').then((r) =>
        loadImageFromUrl(r.dataUrl),
      ),
      buildConvertedBabyGolemCanvas(GOLEM_TEXTURE_URLS.baby, 1).then((r) =>
        loadImageFromUrl(r.dataUrl),
      ),
    ])
      .then(([maleImg, femaleImg, babyImg]) => {
        if (cancelled || !sceneRef.current) return;
        const ctx = sceneRef.current;

        const maleTex = makeNearestTexture(maleImg);
        const femaleTex = makeNearestTexture(femaleImg);
        const babyTex = makeNearestTexture(babyImg);
        ctx.texturesToDispose.push(maleTex, femaleTex, babyTex);

        const male = buildIronGolemModel(maleTex, { isFemale: false });
        male.group.position.set(-24, 0, -2);
        male.group.rotation.y = 0.2;

        const female = buildIronGolemModel(femaleTex, { isFemale: true });
        female.group.position.set(20, 0, -2);
        female.group.rotation.y = -0.2;

        const baby = buildIronGolemModel(babyTex, { isBaby: true });
        baby.group.position.set(-2, 0, 10);
        baby.group.rotation.y = 0.06;

        ctx.actorsGroup.add(male.group, female.group, baby.group);
        ctx.models = { male, female, baby };
        ctx.requestRender();
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load golem textures.');
        }
      });

    requestRender();

    return () => {
      cancelled = true;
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

  // Theme sync without tearing down WebGL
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

  // Focus & camera presets
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    const { male, female, baby } = ctx.models;
    if (male) male.group.visible = focusVariant === 'all' || focusVariant === 'male';
    if (female) female.group.visible = focusVariant === 'all' || focusVariant === 'female';
    if (baby) baby.group.visible = focusVariant === 'all' || focusVariant === 'baby';

    let tx = 0;
    let ty = 21;
    let tz = 0;
    let dist = 108;

    if (focusVariant === 'male' && male) {
      tx = male.group.position.x;
      tz = male.group.position.z;
      dist = 78;
    } else if (focusVariant === 'female' && female) {
      tx = female.group.position.x;
      tz = female.group.position.z;
      dist = 78;
    } else if (focusVariant === 'baby' && baby) {
      tx = baby.group.position.x;
      ty = 12;
      tz = baby.group.position.z;
      dist = 54;
    }

    if (cameraPreset === 'front') {
      ctx.camera.position.set(tx, ty + 8, tz + dist);
    } else if (cameraPreset === 'back') {
      ctx.camera.position.set(tx, ty + 10, tz - dist);
    } else if (cameraPreset === 'closeup') {
      const closeY =
        focusVariant === 'baby' ? 18.5 : focusVariant === 'female' ? 32.5 : 34.5;
      const closeDist = focusVariant === 'baby' ? 36 : 48;
      ty = closeY;
      ctx.camera.position.set(tx + 9, closeY + 4, tz + closeDist);
    } else {
      ctx.camera.position.set(tx + 26, ty + 16, tz + dist);
    }
    ctx.controls.target.set(tx, ty, tz);
    ctx.controls.update();
    ctx.requestRender();
  }, [cameraPreset, focusVariant]);

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden rounded-2xl border border-morning-border dark:border-dusk-border bg-[#efe3cb] dark:bg-[#1b1a29] select-none`}
      data-testid="golem-3d-viewport"
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {showNametags && tags.male.visible && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-sm text-xs font-mono font-medium text-white bg-black/70 whitespace-nowrap"
          style={{ left: `${tags.male.x}px`, top: `${tags.male.y}px` }}
        >
          Male Golem ♂
        </div>
      )}
      {showNametags && tags.female.visible && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-sm text-xs font-mono font-medium text-white bg-black/70 whitespace-nowrap"
          style={{ left: `${tags.female.x}px`, top: `${tags.female.y}px` }}
        >
          Female Golem ♀
        </div>
      )}
      {showNametags && tags.baby.visible && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-sm text-xs font-mono font-medium text-white bg-black/70 whitespace-nowrap"
          style={{ left: `${tags.baby.x}px`, top: `${tags.baby.y}px` }}
        >
          Baby Golem
        </div>
      )}

      <div className="pointer-events-none absolute top-3 left-3 text-xs text-slate-600 dark:text-slate-300 bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded-md px-2.5 py-1">
        Drag to orbit · Scroll to zoom
      </div>

      {!loadError && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            Male · 128×128
          </span>
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            Baby · 128×128 (Vanilla UV)
          </span>
          <span className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 rounded px-2 py-0.5">
            Female · 256×256 (Vanilla UV Fixed)
          </span>
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100/95 dark:bg-slate-900/95 p-6 text-center">
          <div>
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">
              3D golem preview unavailable
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{loadError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
