import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowRight } from 'lucide-react';
import type { FemaleSkinPalette, RenderStrategy } from '../types/mod';
import { buildIronGolemModel } from '../three/golemModels';
import {
  buildHumanoidFemaleModel,
  buildVillagerModel,
  disposeObjectTree,
} from '../three/minecraftModels';
import {
  applyGoldenHourMood,
  createAfterDrawPacer,
  createGoldenHourLighting,
  createVoxelLantern,
  createVoxelPoppy,
  detectSoftwareGl,
  getGoldenHourPalette,
  type GoldenHourLightRefs,
} from '../three/goldenHourRig';
import {
  BUILDER_SKIN_URL,
  LEADER_SKIN_URL,
  createArticulatedCharacter,
  loadMinecraftSkinTexture,
  type ArticulatedCharacter,
} from '../builder/three/mcSkin';
import {
  createBuildersWorkbench,
  createForemansDesk,
  createPixelTileTexture,
} from '../builder/three/workstations';
import { GOLEM_TEXTURE_URLS } from '../utils/golemConfigDefaults';
import {
  buildConvertedBabyGolemCanvas,
  buildConvertedFemaleGolemCanvas,
} from '../utils/golemUvConverter';
import { FEMALE_BASE_TEXTURE_URL } from '../utils/planData';
import {
  createConvertedVillagerDataUrl,
  createMaleVillagerTextureCanvas,
  createRecoloredSkinCanvas,
  extractRgbaFromImage,
  loadImageFromUrl,
} from '../utils/proceduralTextures';
import { SpecialtyEmblem } from './ModSpaceHeader';

export type DioramaKind = 'villager' | 'golem' | 'builder';

interface ModDioramaCard3DProps {
  kind: DioramaKind;
  title: string;
  subtitle: string;
  summary: string;
  bullets: string[];
  darkMode: boolean;
  renderStrategy?: RenderStrategy;
  skinPalette?: FemaleSkinPalette;
  customTextureUrl?: string | null;
  onOpen: () => void;
}

function makeNearestTex(source: HTMLImageElement | HTMLCanvasElement): THREE.Texture {
  const tex =
    source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(source) : new THREE.Texture(source);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function ModDioramaCard3D({
  kind,
  title,
  subtitle,
  summary,
  bullets,
  darkMode,
  renderStrategy = 'vanilla_converted',
  skinPalette,
  customTextureUrl,
  onOpen,
}: ModDioramaCard3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const lightRefsRef = useRef<GoldenHourLightRefs | null>(null);
  const darkRef = useRef(darkMode);
  darkRef.current = darkMode;
  const activeOverlay = hovered || focused;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 320;
    const height = container.clientHeight || 360;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const lightRefs = createGoldenHourLighting(scene, renderer, {
      darkMode: darkRef.current,
      isSoftwareGl,
      shadowBounds: 7,
      keyPosition: [6, 9, 8],
      rimPosition: [-6, 5, -6],
      fogNear: 12,
      fogFar: 26,
    });
    lightRefsRef.current = lightRefs;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.2, 50);
    if (kind === 'golem') {
      camera.position.set(1.8, 3.0, 10.2);
      camera.lookAt(0, 1.35, 0);
    } else if (kind === 'builder') {
      camera.position.set(1.8, 3.1, 8.6);
      camera.lookAt(0, 1.0, -0.35);
    } else {
      camera.position.set(1.4, 2.5, 7.0);
      camera.lookAt(0, 1.05, 0);
    }

    const stage = new THREE.Group();
    scene.add(stage);

    // Miniature grass/cobble voxel pedestal
    const pInit = getGoldenHourPalette(darkRef.current);
    const pedTex =
      kind === 'golem'
        ? createPixelTileTexture(['#9c978f', '#8e8a82', '#a8a39b', '#817d75'], 16, 4, 15)
        : createPixelTileTexture(['#6b9641', '#5f8a38', '#74a04a', '#568031'], 16, 4, 32);
    const pedSideMat = new THREE.MeshStandardMaterial({
      color: kind === 'golem' ? 0x6e6a64 : 0x735238,
      roughness: 0.96,
    });
    const pedBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 4.4), pedSideMat);
    pedBase.position.y = -0.5;
    pedBase.receiveShadow = true;
    stage.add(pedBase);

    const pedTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.2, 4.6),
      new THREE.MeshStandardMaterial({ map: pedTex, roughness: 0.94 }),
    );
    pedTop.position.y = -0.1;
    pedTop.receiveShadow = true;
    stage.add(pedTop);

    const lantern = createVoxelLantern(darkRef.current, 0.62);
    lantern.group.position.set(-2.25, 0, -1.7);
    lantern.group.rotation.y = 0.45;
    stage.add(lantern.group);
    lightRefs.lanternMats = [lantern.glassMat];

    const disposables: THREE.Texture[] = [pedTex];
    let disposed = false;
    let babyRef: THREE.Group | null = null;
    let heartRef: THREE.Mesh | null = null;
    let leaderRef: ArticulatedCharacter | null = null;
    let builderRef: ArticulatedCharacter | null = null;
    const risingBlocks: THREE.Mesh[] = [];

    if (kind === 'villager') {
      const poppy = createVoxelPoppy(0.75);
      poppy.position.set(1.65, 0, 1.05);
      stage.add(poppy);

      const hMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshStandardMaterial({
          color: 0xe64860,
          emissive: 0x801a28,
          emissiveIntensity: 0.35,
          roughness: 0.35,
        }),
      );
      hMesh.position.set(0, 2.55, 0.1);
      hMesh.rotation.set(0.45, 0.6, 0.4);
      heartRef = hMesh;
      stage.add(hMesh);

      const femaleSrc = customTextureUrl || FEMALE_BASE_TEXTURE_URL;
      loadImageFromUrl(femaleSrc)
        .then((femaleImg) => {
          if (disposed) return;
          const maleTex = makeNearestTex(createMaleVillagerTextureCanvas());
          let femaleTex: THREE.Texture;
          if (renderStrategy === 'vanilla_converted') {
            const { rgba, width: iw, height: ih } = extractRgbaFromImage(femaleImg);
            femaleTex = makeNearestTex(
              createConvertedVillagerDataUrl(rgba, iw, ih, skinPalette).canvas,
            );
          } else if (skinPalette?.enabled) {
            const { rgba, width: iw, height: ih } = extractRgbaFromImage(femaleImg);
            femaleTex = makeNearestTex(
              createRecoloredSkinCanvas(rgba, iw, ih, skinPalette).canvas,
            );
          } else {
            femaleTex = makeNearestTex(femaleImg);
          }
          disposables.push(maleTex, femaleTex);

          const vScale = 0.064;
          const male = buildVillagerModel(maleTex, null, false);
          male.group.scale.setScalar(vScale);
          male.group.position.set(-0.98, 0, 0.15);
          male.group.rotation.y = 0.34;

          const female =
            renderStrategy === 'humanoid'
              ? buildHumanoidFemaleModel(femaleTex, null, false)
              : buildVillagerModel(femaleTex, null, false);
          female.group.scale.setScalar(vScale);
          female.group.position.set(0.98, 0, 0.15);
          female.group.rotation.y = -0.34;

          stage.add(male.group, female.group);
        })
        .catch(() => {});
    } else if (kind === 'golem') {
      const poppy = createVoxelPoppy(0.8);
      poppy.position.set(1.55, 0, 1.45);
      stage.add(poppy);

      Promise.all([
        loadImageFromUrl(GOLEM_TEXTURE_URLS.male),
        buildConvertedFemaleGolemCanvas(GOLEM_TEXTURE_URLS.female, '256').then((r) =>
          loadImageFromUrl(r.dataUrl),
        ),
        buildConvertedBabyGolemCanvas(GOLEM_TEXTURE_URLS.baby, 1).then((r) =>
          loadImageFromUrl(r.dataUrl),
        ),
      ])
        .then(([mImg, fImg, bImg]) => {
          if (disposed) return;
          const mTex = makeNearestTex(mImg);
          const fTex = makeNearestTex(fImg);
          const bTex = makeNearestTex(bImg);
          disposables.push(mTex, fTex, bTex);

          const gScale = 0.062;
          const maleG = buildIronGolemModel(mTex, { isFemale: false });
          maleG.group.scale.setScalar(gScale);
          maleG.group.position.set(-1.68, 0, -0.35);
          maleG.group.rotation.y = 0.22;

          const femaleG = buildIronGolemModel(fTex, { isFemale: true });
          femaleG.group.scale.setScalar(gScale);
          femaleG.group.position.set(1.68, 0, -0.35);
          femaleG.group.rotation.y = -0.22;

          const babyG = buildIronGolemModel(bTex, { isBaby: true });
          babyG.group.scale.setScalar(gScale * 0.58);
          babyG.group.position.set(0, 0, 0.85);
          babyRef = babyG.group;

          stage.add(maleG.group, femaleG.group, babyG.group);
        })
        .catch(() => {});
    } else {
      // Builder Villager: Foreman Aldric + Bob Builder + Desk + Workbench + rising cottage blocks
      const desk = createForemansDesk(null);
      desk.position.set(-1.35, 0, -1.05);
      desk.scale.setScalar(0.68);
      desk.rotation.y = 0.2;
      stage.add(desk);

      const bench = createBuildersWorkbench(null);
      bench.position.set(1.35, 0, -1.05);
      bench.scale.setScalar(0.68);
      bench.rotation.y = -0.2;
      stage.add(bench);

      const leaderTex = loadMinecraftSkinTexture(LEADER_SKIN_URL);
      const builderTex = loadMinecraftSkinTexture(BUILDER_SKIN_URL);
      disposables.push(leaderTex, builderTex);

      const leader = createArticulatedCharacter({
        skinTexture: leaderTex,
        role: 'leader',
        name: 'Aldric',
        accentColor: '#c2781a',
        scale: 0.06,
        showLabel: false,
        showRoleRing: false,
      });
      leader.group.position.set(-1.05, 0, 0.35);
      leader.group.rotation.y = 0.32;
      leaderRef = leader;
      stage.add(leader.group);

      const bob = createArticulatedCharacter({
        skinTexture: builderTex,
        role: 'builder',
        name: 'Bob',
        accentColor: '#1d5f9c',
        scale: 0.06,
        showLabel: false,
        showRoleRing: false,
      });
      bob.group.position.set(1.05, 0, 0.35);
      bob.group.rotation.y = -0.32;
      builderRef = bob;
      stage.add(bob.group);

      // Animated rising voxel cottage wall blocks
      const plankMat = new THREE.MeshStandardMaterial({ color: 0xb38652, roughness: 0.88 });
      const cobbleMat = new THREE.MeshStandardMaterial({ color: 0x8e8980, roughness: 0.92 });
      const blockDefs: Array<[number, number, number, THREE.Material]> = [
        [-0.38, 0.26, -0.95, cobbleMat],
        [0.18, 0.26, -0.95, cobbleMat],
        [-0.38, 0.78, -0.95, plankMat],
        [0.18, 0.78, -0.95, plankMat],
      ];
      for (const [bx, by, bz, mat] of blockDefs) {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.5, 0.52), mat);
        blk.position.set(bx, by, bz);
        blk.castShadow = true;
        risingBlocks.push(blk);
        stage.add(blk);
      }
    }

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const nw = container.clientWidth || 320;
      const nh = container.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    // Ensure background matches initial golden-hour mood
    scene.background = new THREE.Color(pInit.skyHex);

    let frameId = 0;
    const startMs = performance.now();
    const paceAfterDraw = createAfterDrawPacer(
      renderer,
      () => disposed,
      (id) => {
        frameId = id;
      },
      120,
    );

    const tick = () => {
      if (disposed) return;
      const t = (performance.now() - startMs) / 1000;

      // Gentle diorama turntable sway
      stage.rotation.y = Math.sin(t * 0.45) * 0.26;

      if (heartRef) {
        heartRef.position.y = 2.5 + Math.sin(t * 2.2) * 0.14;
        heartRef.rotation.y = t * 1.3;
      }
      if (babyRef) {
        babyRef.position.y = Math.abs(Math.sin(t * 3.1)) * 0.28;
      }
      if (leaderRef && builderRef) {
        leaderRef.head.rotation.y = Math.sin(t * 0.9) * 0.22;
        leaderRef.rightArm.rotation.x = -0.82 + Math.sin(t * 1.6) * 0.08;
        builderRef.rightArm.rotation.x = -1.1 + Math.sin(t * 6.2) * 0.48;
      }
      risingBlocks.forEach((b, i) => {
        const phase = (t * 0.9 - i * 0.38) % 3.2;
        const vis = phase > 0 && phase < 2.6;
        b.scale.setScalar(vis ? 1 : 0.001);
      });

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        paceAfterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      leaderRef?.dispose();
      builderRef?.dispose();
      disposeObjectTree(stage);
      disposables.forEach((tx) => tx.dispose());
      envRT.dispose();
      renderer.dispose();
      lightRefsRef.current = null;
    };
  }, [kind, renderStrategy, skinPalette, customTextureUrl]);

  useEffect(() => {
    if (lightRefsRef.current) {
      applyGoldenHourMood(lightRefsRef.current, darkMode);
    }
  }, [darkMode]);

  const emblemVariant = kind === 'villager' ? 'studio' : kind;

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      data-testid={`mod-card-${kind}`}
      className="group flex flex-col items-center text-center w-full focus:outline-none cursor-pointer"
    >
      {/* Tall Portrait Live Three.js Box */}
      <div
        className={`relative w-full aspect-[4/5] max-h-[340px] rounded-2xl overflow-hidden border transition-all duration-200 ${
          activeOverlay
            ? 'border-pine-700 dark:border-emerald-400 shadow-lg -translate-y-0.5'
            : 'border-morning-border dark:border-dusk-border shadow-sm'
        } bg-[#efe3cb] dark:bg-[#1b1a29]`}
      >
        <div ref={mountRef} className="w-full h-full pointer-events-none" />

        {/* Subtle top-left specialty emblem badge */}
        <div className="pointer-events-none absolute top-3 left-3 w-8 h-8 rounded-lg border border-morning-border/90 dark:border-dusk-border/90 bg-morning-surface/92 dark:bg-dusk-surface/92 flex items-center justify-center text-morning-ink dark:text-dusk-ink shadow-xs">
          <SpecialtyEmblem variant={emblemVariant} size="sm" />
        </div>

        {/* High-contrast Hover/Focus In-Game Explanation Overlay (zero bleed-through) */}
        <div
          className={`absolute inset-0 bg-[#171411]/94 text-[#fbf7f0] p-5 flex flex-col justify-between text-left transition-opacity duration-200 ${
            activeOverlay ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="space-y-3">
            <div className="text-xs font-mono text-[#e6a23c]">In-Game Highlights</div>
            <h3 className="text-lg font-bold tracking-tight text-white">{title}</h3>
            <p className="text-xs leading-relaxed text-[#e6ddd0]">{summary}</p>
            <ul className="space-y-1.5 pt-1 text-xs text-[#f2ebe0]">
              {bullets.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <span className="text-[#34d399] font-bold shrink-0">•</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34d399]">
            Open {title} <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Mod Name Directly Below Box (matching user's sketch) */}
      <div className="mt-3 space-y-0.5">
        <div className="text-base font-bold tracking-tight text-morning-ink dark:text-dusk-ink group-hover:text-pine-700 dark:group-hover:text-emerald-400 transition-colors">
          {title}
        </div>
        <div className="text-xs text-morning-sub dark:text-dusk-sub">{subtitle}</div>
      </div>
    </button>
  );
}
