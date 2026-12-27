import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Camera, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { FemaleSkinPalette, RenderStrategy } from '../types/mod';
import {
  buildBabyVillagerModel,
  buildHumanoidFemaleModel,
  buildVillagerModel,
  disposeObjectTree,
} from '../three/minecraftModels';
import { buildIronGolemModel } from '../three/golemModels';
import {
  applyGoldenHourMood,
  createAfterDrawPacer,
  createGoldenHourLighting,
  createLanternHead,
  createSkyGradientTexture,
  createVoxelDandelion,
  createVoxelLantern,
  createVoxelPoppy,
  detectSoftwareGl,
  getGoldenHourPalette,
  type GoldenHourLightRefs,
} from '../three/goldenHourRig';
import { renderWorkforceTextureCanvas } from '../utils/workforceTextures';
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
  createVoxelOakTree,
} from '../builder/three/workstations';
import {
  createCharterLectern,
  createDirectionalSignpost,
  createFeedTrough,
  createFestivalPole,
  createGuardPost,
  createHearthKettle,
  createHouseSignpost,
  createNoticeBoard,
  createOakHallTable,
  createRoadLantern,
  createStormUmbrella,
  createSurveyorsPost,
  createTrainingDummy,
} from '../three/expansionWorkstations';
import { GOLEM_TEXTURE_URLS } from '../utils/golemConfigDefaults';
import {
  buildConvertedBabyGolemCanvas,
  buildConvertedFemaleGolemCanvas,
} from '../utils/golemUvConverter';
import { loadNormalizedBabyAsset, resolveBabySourceUrl } from '../utils/babyTextures';
import { FEMALE_BASE_TEXTURE_URL } from '../utils/planData';
import {
  createConvertedVillagerDataUrl,
  createMaleVillagerTextureCanvas,
  createRecoloredSkinCanvas,
  drawCompositedVillagerOverlay,
  extractRgbaFromImage,
  loadImageFromUrl,
} from '../utils/proceduralTextures';
import {
  makeMcMat,
  mcBrassTex,
  mcCobbleTex,
  mcCottageDoorTex,
  mcCottageWindowTex,
  mcDarkOakTex,
  mcFabricTex,
  mcHeartTex,
  mcLogBarkTex,
  mcOakPlankTex,
  mcShingleRoofTex,
  mcStoneBrickTex,
  mcWaterTex,
  mcWoolTex,
} from '../three/mcPixelTextures';

export type HeroFocus = 'overview' | 'villagers' | 'golems' | 'builders' | 'charter' | 'world' | 'watch' | 'workforce' | 'relations';

export const HERALD_SKIN_URL = '/assets/skins/charter_herald.png';
export const BARNKEEPER_SKIN_URL = '/assets/skins/barnkeeper.png';
export const WATCH_CAPTAIN_SKIN_URL = '/assets/skins/watch_captain.png';
export const INNKEEPER_SKIN_URL = '/assets/skins/innkeeper.png';

interface HeroVillage3DProps {
  darkMode: boolean;
  renderStrategy: RenderStrategy;
  skinPalette?: FemaleSkinPalette;
  customTextureUrl?: string | null;
  customBabyMaleUrl?: string | null;
  customBabyFemaleUrl?: string | null;
  customHeraldSkinUrl?: string | null;
  customBarnkeeperSkinUrl?: string | null;
  customCaptainSkinUrl?: string | null;
  customInnkeeperSkinUrl?: string | null;
  onSelectMod?: (mod: 'studio' | 'golem' | 'builder' | 'charter' | 'world' | 'watch' | 'workforce' | 'relations') => void;
}

const CAMERA_PRESETS: Record<HeroFocus, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [0.2, 8.9, 25.0], target: [0.0, 1.45, -0.3] },
  villagers: { pos: [-7.4, 3.0, 8.2], target: [-4.8, 1.25, 2.4] },
  golems: { pos: [7.8, 3.4, 8.4], target: [4.8, 1.45, 2.4] },
  builders: { pos: [2.2, 4.0, 1.8], target: [0, 1.4, -5.2] },
  charter: { pos: [-11.8, 3.4, 2.4], target: [-8.2, 1.35, -2.5] },
  world: { pos: [12.0, 3.5, 2.4], target: [8.4, 1.3, -2.4] },
  watch: { pos: [1.8, 3.1, 10.6], target: [0, 1.25, 4.6] },
  workforce: { pos: [8.6, 3.6, 8.2], target: [9.95, 1.0, 2.45] },
  relations: { pos: [-9.25, 4.15, 9.25], target: [-9.85, 0.95, 2.35] },
};

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();

function makeNearestTexture(source: HTMLImageElement | HTMLCanvasElement): THREE.Texture {
  const tex =
    source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(source) : new THREE.Texture(source);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildMiniOakCottage(darkMode: boolean): {
  group: THREE.Group;
  windowMat: THREE.MeshStandardMaterial;
} {
  const p = getGoldenHourPalette(darkMode);
  const group = new THREE.Group();

  const cobbleTex = mcCobbleTex(101, 2, 1);
  const plankTex = mcOakPlankTex(202, 2, 2);
  const logMat = makeMcMat(mcLogBarkTex(205), { roughness: 0.92 });
  const roofMat = makeMcMat(mcShingleRoofTex('#7a482b', '#4d2b18', '#995c39', 207, 3, 1), { roughness: 0.88 });
  const plankMat = makeMcMat(plankTex, { roughness: 0.9 });
  const cobbleMat = makeMcMat(cobbleTex, { roughness: 0.94 });
  const doorMat = makeMcMat(mcCottageDoorTex(), { roughness: 0.86 });
  const winTex = mcCottageWindowTex();
  const windowMat = makeMcMat(winTex, {
    emissive: p.lanternEmissiveHex,
    emissiveIntensity: darkMode ? 1.05 : 0.35,
    emissiveMap: winTex,
    roughness: 0.25,
  });

  // Cobblestone foundation
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 3.8), cobbleMat);
  foundation.position.y = 0.225;
  foundation.receiveShadow = true;
  foundation.castShadow = true;
  group.add(foundation);

  // Main oak plank walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.3, 2.35, 3.3), plankMat);
  walls.position.y = 1.62;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Corner oak logs
  const corners: Array<[number, number]> = [
    [-2.15, -1.65],
    [2.15, -1.65],
    [-2.15, 1.65],
    [2.15, 1.65],
  ];
  for (const [cx, cz] of corners) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.5, 0.42), logMat);
    pillar.position.set(cx, 1.68, cz);
    pillar.castShadow = true;
    group.add(pillar);
  }

  // Front recessed door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.55, 0.14), doorMat);
  door.position.set(0, 1.22, 1.68);
  group.add(door);

  // Warm glowing windows
  for (const wx of [-1.25, 1.25]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.14), windowMat);
    win.position.set(wx, 1.65, 1.68);
    group.add(win);
  }

  // Stepped voxel gable roof
  for (let tier = 0; tier < 4; tier++) {
    const w = 5.1;
    const d = 4.2 - tier * 0.88;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, Math.max(0.7, d)), roofMat);
    slab.position.y = 2.95 + tier * 0.42;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);
  }

  // Small stone chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.55, 0.65), cobbleMat);
  chimney.position.set(1.45, 4.15, -0.65);
  chimney.castShadow = true;
  group.add(chimney);

  return { group, windowMat };
}

function buildVillageWell(darkMode: boolean): THREE.Group {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(231, 2, 1), { roughness: 0.92 });
  const woodMat = makeMcMat(mcDarkOakTex(233), { roughness: 0.9 });
  const roofMat = makeMcMat(mcShingleRoofTex('#7a482b', '#4d2b18', '#995c39', 235, 2, 1), { roughness: 0.88 });
  const waterMat = makeMcMat(mcWaterTex(237), {
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: darkMode ? 0.84 : 0.9,
  });

  // Outer stone rim
  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 2.1), cobbleMat);
  rim.position.y = 0.325;
  rim.castShadow = true;
  rim.receiveShadow = true;
  group.add(rim);

  const water = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.56, 1.45), waterMat);
  water.position.y = 0.38;
  group.add(water);

  // Corner posts
  for (const [px, pz] of [
    [-0.86, -0.86],
    [0.86, -0.86],
    [-0.86, 0.86],
    [0.86, 0.86],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 0.18), woodMat);
    post.position.set(px, 1.45, pz);
    post.castShadow = true;
    group.add(post);
  }

  // Canopies
  const cap1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 2.3), roofMat);
  cap1.position.y = 2.36;
  cap1.castShadow = true;
  const cap2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 1.5), roofMat);
  cap2.position.y = 2.6;
  cap2.castShadow = true;
  group.add(cap1, cap2);

  return group;
}

export function HeroVillage3D({
  darkMode,
  renderStrategy,
  skinPalette,
  customTextureUrl,
  customBabyMaleUrl,
  customBabyFemaleUrl,
  customHeraldSkinUrl,
  customBarnkeeperSkinUrl,
  customCaptainSkinUrl,
  customInnkeeperSkinUrl,
  onSelectMod,
}: HeroVillage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [focus, setFocus] = useState<HeroFocus>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const focusTriggerRef = useRef<{ focus: HeroFocus; seq: number }>({ focus: 'overview', seq: 0 });
  const lightRefsRef = useRef<GoldenHourLightRefs | null>(null);
  const skyDomeMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const skyTexRef = useRef<THREE.CanvasTexture | null>(null);
  const darkModeRef = useRef(darkMode);
  darkModeRef.current = darkMode;

  const villagerActorsRef = useRef<{
    group: THREE.Group;
    textures: THREE.Texture[];
  } | null>(null);
  const heraldActorRef = useRef<{
    group: THREE.Group;
    textures: THREE.Texture[];
    head: THREE.Group | null;
  } | null>(null);
  const barnkeeperActorRef = useRef<{
    group: THREE.Group;
    textures: THREE.Texture[];
    head: THREE.Group | null;
  } | null>(null);
  const captainActorRef = useRef<{
    group: THREE.Group;
    textures: THREE.Texture[];
    head: THREE.Group | null;
  } | null>(null);
  const innkeeperActorRef = useRef<{
    group: THREE.Group;
    textures: THREE.Texture[];
    head: THREE.Group | null;
  } | null>(null);
  const relationsActorsRef = useRef<{
    group: THREE.Group;
    textures: THREE.Texture[];
    heads: THREE.Group[];
  } | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  const handleSelectFocus = (next: HeroFocus) => {
    setFocus(next);
    focusTriggerRef.current = { focus: next, seq: focusTriggerRef.current.seq + 1 };
  };

  // Mount Three.js Hero Village once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 460;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser.');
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

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const lightRefs = createGoldenHourLighting(scene, renderer, {
      darkMode: darkModeRef.current,
      isSoftwareGl,
      shadowBounds: 18,
      keyPosition: [18, 22, 16],
      rimPosition: [-16, 12, -16],
      fogNear: 24,
      fogFar: 64,
    });
    lightRefsRef.current = lightRefs;

    // Sky gradient dome
    const skyTex = createSkyGradientTexture(darkModeRef.current);
    skyTexRef.current = skyTex;
    const skyGeo = new THREE.SphereGeometry(58, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    skyDomeMatRef.current = skyMat;
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Low golden sun / lantern moon disc
    const pInit = getGoldenHourPalette(darkModeRef.current);
    const sunDiscGeo = new THREE.BoxGeometry(5.5, 5.5, 0.4);
    const sunDiscMat = new THREE.MeshBasicMaterial({
      color: pInit.sunHex,
      transparent: true,
      opacity: pInit.sunOpacity,
      fog: false,
    });
    const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
    sunDisc.position.set(8.5, 7.6, -32);
    sunDisc.lookAt(0, 0, 0);
    scene.add(sunDisc);
    lightRefs.sunDisc = sunDisc;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.25, 120);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 5;
    controls.maxDistance = 32;
    controls.update();

    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    controls.addEventListener('start', () => {
      camTransition = null;
    });

    // Floating voxel diorama island base (expanded for all 5 standalone mod districts)
    const grassTex = createPixelTileTexture(['#68953f', '#5d8a37', '#74a047', '#568031'], 16, 12, 12);
    const dirtTex = createPixelTileTexture(['#78563a', '#6c4b32', '#825e40', '#63432c'], 16, 8, 44);
    const pathTex = createPixelTileTexture(['#c4a678', '#b8986b', '#cfaF82', '#aa8c5f'], 16, 5, 88);
    const stoneTex = mcStoneBrickTex(77, 4, 4);

    const islandDirt = new THREE.Mesh(
      new THREE.BoxGeometry(25.6, 2.2, 18.0),
      new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.96 }),
    );
    islandDirt.position.set(0, -1.35, -0.4);
    islandDirt.receiveShadow = true;
    scene.add(islandDirt);

    const islandGrass = new THREE.Mesh(
      new THREE.BoxGeometry(26.0, 0.36, 18.4),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 }),
    );
    islandGrass.position.set(0, -0.18, -0.4);
    islandGrass.receiveShadow = true;
    scene.add(islandGrass);

    // Subtle dirt paths connecting all 5 mod districts to the central village well
    const pathMat = new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.94 });
    const mainPath = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.06, 2.1), pathMat);
    mainPath.position.set(0, 0.03, 2.4);
    mainPath.receiveShadow = true;
    scene.add(mainPath);

    const northPath = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 8.2), pathMat);
    northPath.position.set(0, 0.03, -1.6);
    northPath.receiveShadow = true;
    scene.add(northPath);

    const wingPath = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.06, 1.5), pathMat);
    wingPath.position.set(0, 0.03, -2.5);
    wingPath.receiveShadow = true;
    scene.add(wingPath);

    // Warm cobblestone pads for Golem Family trio & Villager Family
    const plazaMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 });
    const golemPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.07, 4.4), plazaMat);
    golemPad.position.set(4.8, 0.035, 2.4);
    golemPad.receiveShadow = true;
    scene.add(golemPad);

    const villagerPad = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.07, 4.0), plazaMat);
    villagerPad.position.set(-4.8, 0.035, 2.4);
    villagerPad.receiveShadow = true;
    scene.add(villagerPad);

    // Central village well
    const well = buildVillageWell(darkModeRef.current);
    well.position.set(0, 0, 2.4);
    scene.add(well);

    // Oak trees framing the corners without blocking any of the 5 mod districts
    const treePositions: Array<[number, number, number]> = [
      [-11.2, -6.8, 1.05],
      [11.2, -6.6, 1.0],
      [-11.9, 6.4, 0.64],
      [11.9, 6.4, 0.64],
    ];
    for (const [tx, tz, sc] of treePositions) {
      const tree = createVoxelOakTree(sc);
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    }

    // Glowing Minecraft brass lanterns (tracked for dark-mode emissive boost!)
    const lanternMats: THREE.MeshStandardMaterial[] = [];
    const lanternSpots: Array<[number, number, number]> = [
      [-2.2, 3.6, 0],
      [2.2, 3.6, Math.PI],
      [-3.1, -2.5, Math.PI * 0.25],
      [3.1, -2.5, Math.PI * 0.75],
    ];
    for (const [lx, lz, rot] of lanternSpots) {
      const l = createVoxelLantern(darkModeRef.current, 0.95);
      l.group.position.set(lx, 0, lz);
      l.group.rotation.y = rot;
      lanternMats.push(l.glassMat);
      scene.add(l.group);
    }

    // Flowers scattered around grass edges
    const flowers: Array<[number, number, 'poppy' | 'dandelion']> = [
      [-6.8, 4.8, 'poppy'],
      [-5.9, 5.2, 'dandelion'],
      [6.4, 4.4, 'poppy'],
      [7.1, 3.8, 'poppy'],
      [3.6, 4.6, 'dandelion'],
      [-3.2, 5.1, 'dandelion'],
      [-6.6, -2.4, 'poppy'],
      [6.2, -2.0, 'dandelion'],
    ];
    for (const [fx, fz, kind] of flowers) {
      const fl = kind === 'poppy' ? createVoxelPoppy(0.85) : createVoxelDandelion(0.85);
      fl.position.set(fx, 0, fz);
      scene.add(fl);
    }

    // Mini Oak Cottage (Builder Villager showcase centerpiece)
    const { group: cottage, windowMat } = buildMiniOakCottage(darkModeRef.current);
    cottage.position.set(0.2, 0, -5.8);
    lanternMats.push(windowMat);
    scene.add(cottage);
    lightRefs.lanternMats = lanternMats;

    // Foreman's Desk & Builder's Workbench right in front of cottage
    const desk = createForemansDesk(null);
    desk.position.set(-2.2, 0, -3.5);
    desk.scale.setScalar(0.88);
    desk.rotation.y = 0.25;
    scene.add(desk);

    const bench = createBuildersWorkbench(null);
    bench.position.set(2.4, 0, -3.5);
    bench.scale.setScalar(0.88);
    bench.rotation.y = -0.25;
    scene.add(bench);

    // --- DISTRICT 4: Village Charter & Life (west wing) ---
    const charterZone = new THREE.Group();
    charterZone.position.set(-8.2, 0, -2.5);
    const darkOakMat = makeMcMat(mcDarkOakTex(701), { roughness: 0.88 });
    const oakMat = makeMcMat(mcOakPlankTex(703), { roughness: 0.85 });
    const goldMat = makeMcMat(mcBrassTex(705), { metalness: 0.65, roughness: 0.32 });

    const dais = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 3.8), plazaMat);
    dais.position.set(0, 0.1, 0);
    dais.receiveShadow = true;
    charterZone.add(dais);

    // Redesigned multi-part Charter Lectern
    const charterLectern = createCharterLectern();
    charterLectern.position.set(-0.05, 0.2, -0.3);
    charterLectern.scale.setScalar(0.92);
    charterLectern.rotation.y = 0.2;
    charterZone.add(charterLectern);

    // Upgraded multi-part Festival Pole with swaying bunting ribbons
    const { group: festPole, ribbons: heroFestRibbons } = createFestivalPole();
    festPole.position.set(-1.55, 0.2, -0.85);
    festPole.scale.setScalar(1.06);
    festPole.rotation.y = 0.18;
    charterZone.add(festPole);

    // Redesigned multi-part Oak Hall Table + brass tabletop lantern + scroll + key
    const { group: oakHallTable, lanternMat: hallTableLanternMat } = createOakHallTable(darkModeRef.current);
    oakHallTable.position.set(1.36, 0.2, 0.58);
    oakHallTable.scale.setScalar(0.78);
    oakHallTable.rotation.y = -0.22;
    charterZone.add(oakHallTable);
    lanternMats.push(hallTableLanternMat);

    // Claimed door frame + gold nameplate plaque + House Signpost
    const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.55, 0.14), darkOakMat);
    dFrame.position.set(1.02, 0.98, -1.35);
    const dPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.08), goldMat);
    dPlaque.position.set(1.02, 1.9, -1.25);
    const heroHouseSign = createHouseSignpost();
    heroHouseSign.position.set(1.68, 0.2, -0.78);
    heroHouseSign.scale.setScalar(0.82);
    heroHouseSign.rotation.y = -0.22;
    charterZone.add(dFrame, dPlaque, heroHouseSign);

    scene.add(charterZone);

    // --- DISTRICT 5: Village World & Weather (east wing) ---
    const worldZone = new THREE.Group();
    worldZone.position.set(8.4, 0, -2.4);
    const cobbleRoadMat = makeMcMat(mcCobbleTex(711), { roughness: 0.92 });
    const brookMat = makeMcMat(mcWaterTex(713, 4, 1), {
      roughness: 0.2,
      metalness: 0.08,
      transparent: true,
      opacity: 0.9,
    });
    const woolMat = makeMcMat(mcWoolTex(715), { roughness: 0.95 });

    // Sparkling brook + cobble road + timber bridge
    const wBrook = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 0.95), brookMat);
    wBrook.position.set(0, 0.04, 0.2);
    const wRoadBack = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 1.45), cobbleRoadMat);
    wRoadBack.position.set(0, 0.05, -0.95);
    const wRoadFront = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 1.25), cobbleRoadMat);
    wRoadFront.position.set(0, 0.05, 1.25);
    const wBridge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.15), oakMat);
    wBridge.position.set(0, 0.18, 0.2);
    wBridge.castShadow = true;
    worldZone.add(wBrook, wRoadBack, wRoadFront, wBridge);
    for (const side of [-0.68, 0.68]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 1.18), darkOakMat);
      rail.position.set(side, 0.38, 0.2);
      worldZone.add(rail);
    }

    // Upgraded multi-part Road Lantern post (shifted outward-left for clear sightline to Surveyor's Post)
    const { group: heroRoadLantern, lanternMat: rGlowMat } = createRoadLantern(darkModeRef.current);
    heroRoadLantern.position.set(-1.82, 0, -0.72);
    heroRoadLantern.scale.setScalar(1.06);
    lanternMats.push(rGlowMat);
    worldZone.add(heroRoadLantern);

    // Upgraded multi-part Directional Signpost beside front road (clear of umbrella)
    const heroDirSign = createDirectionalSignpost();
    heroDirSign.position.set(-0.88, 0, 1.56);
    heroDirSign.scale.setScalar(0.8);
    heroDirSign.rotation.y = 0.26;
    worldZone.add(heroDirSign);

    // Redesigned multi-part Feed Trough (hollow basin, trestle legs, iron straps, hay, bucket, pitchfork)
    const feedTrough = createFeedTrough();
    feedTrough.position.set(1.52, 0, 1.2);
    feedTrough.scale.setScalar(0.84);
    feedTrough.rotation.y = -0.25;
    worldZone.add(feedTrough);

    // Redesigned multi-part Surveyor's Post (cleanly on left grass shoulder beside road & lantern)
    const { group: surveyorsPost, lanternMat: surveyorLanternMat } = createSurveyorsPost(darkModeRef.current);
    surveyorsPost.position.set(-0.98, 0, -1.28);
    surveyorsPost.scale.setScalar(0.82);
    surveyorsPost.rotation.y = 0.32;
    worldZone.add(surveyorsPost);
    lanternMats.push(surveyorLanternMat);

    // Voxel sheep gently grazing near Feed Trough
    const heroSheep = new THREE.Group();
    const sBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.88), woolMat);
    sBody.position.y = 0.56;
    sBody.castShadow = true;
    const sHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.34, 0.4),
      makeMcMat(mcFabricTex('#e3cbb0', '#c7ac8f', '#f2e0ca', 721), { roughness: 0.92 }),
    );
    sHead.position.set(0, 0.72, 0.52);
    heroSheep.add(sBody, sHead);
    const sLegMat = makeMcMat(mcFabricTex('#ccb49a', '#ab9277', '#e0cbb2', 723), { roughness: 0.92 });
    for (const [lx, lz] of [[-0.2, -0.26], [0.2, -0.26], [-0.2, 0.26], [0.2, 0.26]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), sLegMat);
      leg.position.set(lx, 0.17, lz);
      heroSheep.add(leg);
    }
    heroSheep.position.set(1.56, 0, -0.98);
    heroSheep.rotation.y = -0.55;
    worldZone.add(heroSheep);

    // Upgraded scalloped Storm Umbrella
    const heroUmbrella = createStormUmbrella();
    heroUmbrella.position.set(-1.72, 0, 0.62);
    heroUmbrella.scale.setScalar(0.92);
    heroUmbrella.rotation.y = 0.18;
    worldZone.add(heroUmbrella);

    scene.add(worldZone);

    // Mount actor groups for Herald (Charter) & Barnkeeper (World)
    const heraldGroup = new THREE.Group();
    heraldGroup.position.set(-8.65, 0.2, -1.35);
    heraldGroup.rotation.y = 0.45;
    scene.add(heraldGroup);
    heraldActorRef.current = { group: heraldGroup, textures: [], head: null };

    const barnkeeperGroup = new THREE.Group();
    barnkeeperGroup.position.set(9.1, 0, -1.85);
    barnkeeperGroup.rotation.y = -0.5;
    scene.add(barnkeeperGroup);
    barnkeeperActorRef.current = { group: barnkeeperGroup, textures: [], head: null };

    // --- DISTRICT 6: Village Watch & Hearth (south square) ---
    const watchZone = new THREE.Group();
    watchZone.position.set(0, 0, 4.6);

    const watchPlaza = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 3.4), plazaMat);
    watchPlaza.position.set(0, 0.08, 0);
    watchPlaza.receiveShadow = true;
    watchZone.add(watchPlaza);

    const { group: heroGuardPost, lanternMat: heroGuardGlow } = createGuardPost(darkModeRef.current);
    heroGuardPost.position.set(-1.68, 0.16, -0.78);
    heroGuardPost.scale.setScalar(0.84);
    heroGuardPost.rotation.y = 0.25;
    watchZone.add(heroGuardPost);
    lanternMats.push(heroGuardGlow);

    const heroDummy = createTrainingDummy();
    heroDummy.position.set(-1.72, 0.16, 0.88);
    heroDummy.scale.setScalar(0.76);
    heroDummy.rotation.y = 0.35;
    watchZone.add(heroDummy);

    const { group: heroKettle, emberMat: heroEmberMat, steamPuffs: heroSteamPuffs } = createHearthKettle(darkModeRef.current);
    heroKettle.position.set(1.52, 0.16, 0.72);
    heroKettle.scale.setScalar(0.82);
    watchZone.add(heroKettle);
    lanternMats.push(heroEmberMat);

    const heroBoard = createNoticeBoard();
    heroBoard.position.set(1.55, 0.16, -0.82);
    heroBoard.scale.setScalar(0.82);
    heroBoard.rotation.y = -0.25;
    watchZone.add(heroBoard);

    scene.add(watchZone);

    const captainGroup = new THREE.Group();
    captainGroup.position.set(-0.55, 0.16, 4.65);
    captainGroup.rotation.y = 0.25;
    scene.add(captainGroup);
    captainActorRef.current = { group: captainGroup, textures: [], head: null };

    const innkeeperGroup = new THREE.Group();
    innkeeperGroup.position.set(0.58, 0.16, 4.55);
    innkeeperGroup.rotation.y = -0.28;
    scene.add(innkeeperGroup);
    innkeeperActorRef.current = { group: innkeeperGroup, textures: [], head: null };

    // --- DISTRICT 7: Village Workforce Guild Plaza (east foreground) ---
    const workforceConnector = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.055, 1.35), pathMat);
    workforceConnector.position.set(7.9, 0.028, 2.5);
    workforceConnector.receiveShadow = true;
    scene.add(workforceConnector);

    const workforceZone = new THREE.Group();
    workforceZone.position.set(9.9, 0, 2.5);
    const makeWfTex = (id: string) => {
      const tex = new THREE.CanvasTexture(renderWorkforceTextureCanvas(id));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return tex;
    };
    const wfCobbleMat = makeMcMat(mcCobbleTex(83), { roughness: 0.92 });
    const wfStoneMat = makeMcMat(mcStoneBrickTex(87), { roughness: 0.9 });
    const wfDarkOakMat = makeMcMat(mcDarkOakTex(89), { roughness: 0.88 });
    const wfBrassMat = makeMcMat(mcBrassTex(91), { roughness: 0.3, metalness: 0.78 });
    const wfSteelMat = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, roughness: 0.28, metalness: 0.8 });

    const wfOuter = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 3.05), wfCobbleMat);
    wfOuter.position.set(0, 0.06, 0);
    wfOuter.receiveShadow = true;
    workforceZone.add(wfOuter);

    const wfInner = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.08, 2.65), wfStoneMat);
    wfInner.position.set(0, 0.16, 0);
    wfInner.receiveShadow = true;
    workforceZone.add(wfInner);

    const wfOakMat = makeMcMat(mcOakPlankTex(93), { roughness: 0.86 });
    const wfCreamMat = makeMcMat(mcWoolTex(97), { roughness: 0.9 });
    const wfIronMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.42, metalness: 0.65 });
    const wfStations: Array<{
      x: number;
      z: number;
      topId: string;
      sideId: string;
      metal: 'iron' | 'brass';
      prop: 'pick' | 'emerald' | 'honey' | 'codex';
    }> = [
      { x: -0.78, z: -0.62, topId: 'ws_quarry_bench_top', sideId: 'ws_quarry_bench_side', metal: 'iron', prop: 'pick' },
      { x: 0.78, z: -0.62, topId: 'ws_ledger_chest_top', sideId: 'ws_ledger_chest_side', metal: 'brass', prop: 'emerald' },
      { x: -0.78, z: 0.68, topId: 'ws_apiary_rack_top', sideId: 'ws_apiary_rack_side', metal: 'brass', prop: 'honey' },
      { x: 0.78, z: 0.68, topId: 'ws_arcane_lectern_top', sideId: 'ws_arcane_lectern_side', metal: 'brass', prop: 'codex' },
    ];
    wfStations.forEach(({ x, z, topId, sideId, metal, prop }) => {
      const g = new THREE.Group();
      g.position.set(x, 0.2, z);
      const sideM = makeMcMat(makeWfTex(sideId), { roughness: 0.84 });
      const topM = makeMcMat(makeWfTex(topId), { roughness: 0.72 });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.68), [sideM, sideM, topM, wfDarkOakMat, sideM, sideM]);
      cube.position.y = 0.32;
      cube.castShadow = true;
      cube.receiveShadow = true;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.06, 0.71), wfDarkOakMat);
      foot.position.y = 0.03;
      g.add(cube, foot);

      const capMat = metal === 'iron' ? wfIronMat : wfBrassMat;
      ([
        [-0.315, -0.315],
        [0.315, -0.315],
        [-0.315, 0.315],
        [0.315, 0.315],
      ] as Array<[number, number]>).forEach(([rx, rz]) => {
        const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.06), capMat);
        rivet.position.set(rx, 0.64, rz);
        g.add(rivet);
      });

      if (prop === 'pick') {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.34), wfOakMat);
        handle.position.set(0.01, 0.663, 0.03);
        handle.rotation.y = 0.55;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.065), wfSteelMat);
        head.position.set(-0.075, 0.668, -0.1);
        head.rotation.y = 0.55;
        const ore = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.1), wfCobbleMat);
        ore.position.set(0.16, 0.68, 0.14);
        g.add(handle, head, ore);
      } else if (prop === 'emerald') {
        const em = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.22, metalness: 0.18 }));
        em.position.set(-0.1, 0.69, 0.05);
        const au = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.09), wfBrassMat);
        au.position.set(0.1, 0.675, -0.05);
        const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.07), wfCreamMat);
        scroll.position.set(0.02, 0.66, 0.15);
        scroll.rotation.y = -0.22;
        g.add(em, au, scroll);
      } else if (prop === 'honey') {
        const jar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.16), new THREE.MeshStandardMaterial({ color: 0xd98a16, roughness: 0.2, metalness: 0.06 }));
        jar.position.set(-0.04, 0.735, 0.01);
        const label = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.065, 0.168), wfCreamMat);
        label.position.set(-0.04, 0.725, 0.01);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.18), wfDarkOakMat);
        lid.position.set(-0.04, 0.848, 0.01);
        const comb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));
        comb.position.set(0.14, 0.675, 0.11);
        comb.rotation.y = 0.35;
        g.add(jar, label, lid, comb);
      } else {
        const cover = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.24), wfDarkOakMat);
        cover.position.set(0, 0.665, 0);
        cover.rotation.x = -0.14;
        const pages = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.035, 0.2), wfCreamMat);
        pages.position.set(0, 0.688, 0);
        pages.rotation.x = -0.14;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x6b21a8, emissiveIntensity: 0.52, roughness: 0.18 }));
        gem.position.set(0, 0.83, -0.02);
        g.add(cover, pages, gem);
      }
      workforceZone.add(g);
    });

    const wfPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.54), wfStoneMat);
    wfPedestal.position.set(0, 0.3, 0);
    wfPedestal.castShadow = true;
    const wfPost = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.42, 0.2), wfDarkOakMat);
    wfPost.position.set(0, 1.11, 0);
    wfPost.castShadow = true;
    const wfCrossbar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.1), wfBrassMat);
    wfCrossbar.position.set(0, 1.56, 0.1);
    const wfBannerTex = makeWfTex('icon');
    const wfBannerBack = makeMcMat(mcFabricTex('#182a42', '#0f1c2e', '#243c5c', 99), { roughness: 0.84 });
    const wfBanner = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.6, 0.06),
      [wfBannerBack, wfBannerBack, wfBannerBack, wfBannerBack, makeMcMat(wfBannerTex, { roughness: 0.72 }), wfBannerBack],
    );
    wfBanner.position.set(0, 1.23, 0.12);
    wfBanner.castShadow = true;
    const wfCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), wfStoneMat);
    wfCap.position.set(0, 1.84, 0);
    const wfLantern = createLanternHead(darkModeRef.current, 0.88);
    wfLantern.group.position.set(0, 1.88, 0);
    lanternMats.push(wfLantern.glassMat);
    workforceZone.add(wfPedestal, wfPost, wfCrossbar, wfBanner, wfCap, wfLantern.group);
    scene.add(workforceZone);

    // --- DISTRICT 8: Villager Relations Wedding Altar (west foreground, symmetric with Workforce) ---
    const relConnector = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.055, 1.35), pathMat);
    relConnector.position.set(-7.9, 0.028, 2.5);
    relConnector.receiveShadow = true;
    scene.add(relConnector);

    const relZone = new THREE.Group();
    relZone.position.set(-9.85, 0, 2.5);
    const loadRelPng = (url: string, fallbackHex = '#8c6a43', size = 32) => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = fallbackHex;
        ctx.fillRect(0, 0, size, size);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.userData.disposeWithTree = true;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!ctx || !renderer.domElement.isConnected) return;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        tex.needsUpdate = true;
        renderer.render(scene, camera);
      };
      img.src = url;
      return tex;
    };
    const relOuter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 3.35), wfCobbleMat);
    relOuter.position.set(0, 0.06, 0);
    relOuter.receiveShadow = true;
    const relInner = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 2.95), wfStoneMat);
    relInner.position.set(0, 0.16, 0);
    relInner.receiveShadow = true;
    relZone.add(relOuter, relInner);

    // Altar Stand with compact floating wedding ring (center-back, unobstructed)
    const relAltarTop = makeMcMat(loadRelPng('/assets/relations/textures/block/altar_stand_top.png'), { roughness: 0.65 });
    const relAltarSide = makeMcMat(loadRelPng('/assets/relations/textures/block/altar_stand_side.png'), { roughness: 0.82 });
    const relAltar = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.72, 0.56),
      [relAltarSide, relAltarSide, relAltarTop, wfDarkOakMat, relAltarSide, relAltarSide],
    );
    relAltar.position.set(0, 0.56, -0.44);
    relAltar.castShadow = true;
    relAltar.receiveShadow = true;
    const relRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.032, 8, 18), wfBrassMat);
    relRing.position.set(0, 1.07, -0.44);
    relRing.rotation.y = 0.35;
    const relHeart = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.5, roughness: 0.2 }),
    );
    relHeart.position.set(0, 1.22, -0.44);
    relZone.add(relAltar, relRing, relHeart);

    // Framed icon crest stand (back-left corner)
    const relCrestPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 0.12), wfDarkOakMat);
    relCrestPost.position.set(-1.24, 0.63, -0.96);
    const relCrestBack = makeMcMat(mcFabricTex('#4c1c28', '#33121b', '#692737', 131), { roughness: 0.82 });
    const relCrestFront = makeMcMat(loadRelPng('/assets/relations/icon.png', '#4c1c28', 128), { roughness: 0.65 });
    const relCrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.06),
      [relCrestBack, relCrestBack, relCrestBack, relCrestBack, relCrestFront, relCrestBack],
    );
    relCrest.position.set(-1.24, 1.18, -0.88);
    relZone.add(relCrestPost, relCrest);

    // Symmetric altar corner lantern (back-right corner)
    const relPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.15, 0.15), wfOakMat);
    relPost.position.set(1.24, 0.77, -0.96);
    const relLantern = createLanternHead(darkModeRef.current, 0.82);
    relLantern.group.position.set(1.24, 1.35, -0.96);
    lanternMats.push(relLantern.glassMat);
    relZone.add(relPost, relLantern.group);

    // Registry Board (left flank, clear of Elder)
    const relBoardTop = makeMcMat(loadRelPng('/assets/relations/textures/block/registry_board_top.png'), { roughness: 0.72 });
    const relBoardSide = makeMcMat(loadRelPng('/assets/relations/textures/block/registry_board_side.png'), { roughness: 0.84 });
    const relBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.58, 0.52),
      [relBoardSide, relBoardSide, relBoardTop, wfDarkOakMat, relBoardSide, relBoardSide],
    );
    relBoard.position.set(-1.2, 0.49, 0.04);
    relBoard.rotation.y = 0.18;
    relBoard.castShadow = true;
    relZone.add(relBoard);

    // Nursery Cradle (right flank, clear of Child)
    const relCradleMat = makeMcMat(loadRelPng('/assets/relations/textures/block/cradle_wood.png'), { roughness: 0.84 });
    const relCradleGroup = new THREE.Group();
    relCradleGroup.position.set(1.18, 0.34, 0.04);
    relCradleGroup.rotation.y = -0.18;
    const relCradle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.28, 0.48), relCradleMat);
    relCradle.castShadow = true;
    const relBlanket = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.09, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xb93753, roughness: 0.72 }),
    );
    relBlanket.position.set(0.02, 0.16, 0);
    const relPillow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.32), wfCreamMat);
    relPillow.position.set(-0.18, 0.17, 0);
    relCradleGroup.add(relCradle, relBlanket, relPillow);
    relZone.add(relCradleGroup);

    // Dedicated container for the 5 real 3D Villager Relations characters
    const relationsGroup = new THREE.Group();
    relZone.add(relationsGroup);
    relationsActorsRef.current = { group: relationsGroup, textures: [], heads: [] };

    scene.add(relZone);

    // Floating golden dust motes
    const moteCount = isSoftwareGl ? 18 : 42;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3 + 0] = (Math.random() - 0.5) * 18;
      motePositions[i * 3 + 1] = 1.0 + Math.random() * 5.2;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xffd97d,
      size: 0.16,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Floating crimson heart cube above villagers
    const heartMat = makeMcMat(mcHeartTex(), {
      emissive: 0xa61f38,
      emissiveIntensity: 0.35,
      roughness: 0.38,
    });
    const heartMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), heartMat);
    heartMesh.position.set(-4.8, 2.75, 2.4);
    heartMesh.rotation.set(0.45, 0.6, 0.4);
    scene.add(heartMesh);

    // Actor group for Villagers (updated reactively if strategy/palette changes)
    const villagerGroup = new THREE.Group();
    scene.add(villagerGroup);
    villagerActorsRef.current = { group: villagerGroup, textures: [] };

    // Builder characters (Foreman Aldric & Bob Builder)
    const leaderTex = loadMinecraftSkinTexture(LEADER_SKIN_URL);
    const builderTex = loadMinecraftSkinTexture(BUILDER_SKIN_URL);
    const leader: ArticulatedCharacter = createArticulatedCharacter({
      skinTexture: leaderTex,
      role: 'leader',
      name: 'Aldric',
      accentColor: '#c2781a',
      scale: 0.062,
      showLabel: false,
      showRoleRing: false,
    });
    leader.group.position.set(-1.35, 0, -2.55);
    leader.group.rotation.y = 0.22;
    scene.add(leader.group);

    const builder: ArticulatedCharacter = createArticulatedCharacter({
      skinTexture: builderTex,
      role: 'builder',
      name: 'Bob',
      accentColor: '#1d5f9c',
      scale: 0.062,
      showLabel: false,
      showRoleRing: false,
    });
    builder.group.position.set(1.4, 0, -2.45);
    builder.group.rotation.y = -0.35;
    scene.add(builder.group);

    // Golem Family trio (Male, Female w/ flower crown, Baby hopping!)
    const golemGroup = new THREE.Group();
    scene.add(golemGroup);
    const golemTextures: THREE.Texture[] = [];
    let babyGolemMesh: THREE.Group | null = null;
    let disposed = false;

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
        if (disposed) return;
        const mTex = makeNearestTexture(maleImg);
        const fTex = makeNearestTexture(femaleImg);
        const bTex = makeNearestTexture(babyImg);
        golemTextures.push(mTex, fTex, bTex);

        const gScale = 0.06;
        const maleG = buildIronGolemModel(mTex, { isFemale: false });
        maleG.group.scale.setScalar(gScale);
        maleG.group.position.set(3.45, 0, 1.75);
        maleG.group.rotation.y = 0.14;

        const femaleG = buildIronGolemModel(fTex, { isFemale: true });
        femaleG.group.scale.setScalar(gScale);
        femaleG.group.position.set(6.15, 0, 1.75);
        femaleG.group.rotation.y = -0.18;

        const babyG = buildIronGolemModel(bTex, { isBaby: true });
        babyG.group.scale.setScalar(gScale * 0.58);
        babyG.group.position.set(4.8, 0, 2.95);
        babyG.group.rotation.y = 0.04;
        babyGolemMesh = babyG.group;

        golemGroup.add(maleG.group, femaleG.group, babyG.group);
      })
      .catch(() => {
        // Keep diorama graceful if textures fail to decode
      });

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 460;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    let frameId = 0;
    let lastSeq = focusTriggerRef.current.seq;
    const startMs = performance.now();
    let prevMs = startMs;
    const paceAfterDraw = createAfterDrawPacer(
      renderer,
      () => disposed,
      (id) => {
        frameId = id;
      },
      95,
    );

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - prevMs) / 1000, 0.08);
      prevMs = now;
      const t = (now - startMs) / 1000;

      // Camera glide triggered by bottom dock buttons
      if (focusTriggerRef.current.seq !== lastSeq) {
        lastSeq = focusTriggerRef.current.seq;
        const preset = CAMERA_PRESETS[focusTriggerRef.current.focus];
        camTransition = {
          pos: new THREE.Vector3(...preset.pos),
          target: new THREE.Vector3(...preset.target),
        };
      }
      if (camTransition) {
        const k = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(_goalPos.copy(camTransition.pos), k);
        controls.target.lerp(_goalTarget.copy(camTransition.target), k);
        if (camera.position.distanceTo(camTransition.pos) < 0.05) {
          camTransition = null;
        }
      }

      // Gentle living animations
      heartMesh.position.y = 2.65 + Math.sin(t * 2.2) * 0.18;
      heartMesh.rotation.y = t * 1.4;

      if (babyGolemMesh) {
        babyGolemMesh.position.y = Math.abs(Math.sin(t * 3.1)) * 0.28;
      }

      // Foreman reading blueprint & Bob swinging mallet
      leader.head.rotation.y = Math.sin(t * 0.9) * 0.22;
      leader.rightArm.rotation.x = -0.85 + Math.sin(t * 1.8) * 0.08;
      builder.rightArm.rotation.x = -1.05 + Math.sin(t * 6.5) * 0.45;
      builder.head.rotation.y = Math.cos(t * 1.2) * 0.16;

      // Living motion in Charter & World districts
      heroFestRibbons.forEach((rib, idx) => {
        rib.rotation.y = Math.sin(t * 2.1 + idx * 0.65) * 0.2;
      });
      heroSheep.position.y = Math.abs(Math.sin(t * 1.8)) * 0.06;
      if (heraldActorRef.current?.head) {
        heraldActorRef.current.head.rotation.y = Math.sin(t * 0.8) * 0.18;
      }
      if (barnkeeperActorRef.current?.head) {
        barnkeeperActorRef.current.head.rotation.y = Math.cos(t * 0.9) * 0.2;
      }
      if (captainActorRef.current?.head) {
        captainActorRef.current.head.rotation.y = Math.sin(t * 0.75 + 0.6) * 0.18;
      }
      if (innkeeperActorRef.current?.head) {
        innkeeperActorRef.current.head.rotation.y = Math.cos(t * 0.8 + 1.1) * 0.18;
      }
      if (relationsActorsRef.current?.heads.length) {
        relationsActorsRef.current.heads.forEach((h, idx) => {
          h.rotation.y = Math.sin(t * 0.75 + idx * 1.1) * 0.16;
        });
      }
      heroSteamPuffs.forEach((puff, idx) => {
        const phase = (t * 0.52 + idx * 0.34) % 1;
        puff.position.y = 1.06 + phase * 0.82;
        puff.scale.setScalar(0.76 + phase * 0.54);
      });

      // Subtle floating dust drift
      motes.rotation.y = t * 0.03;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        paceAfterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    renderNowRef.current = () => {
      if (!disposed) renderer.render(scene, camera);
    };

    tick();

    return () => {
      disposed = true;
      renderNowRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposeObjectTree(villagerGroup);
      villagerActorsRef.current?.textures.forEach((tx) => tx.dispose());
      villagerActorsRef.current = null;
      disposeObjectTree(heraldGroup);
      heraldActorRef.current?.textures.forEach((tx) => tx.dispose());
      heraldActorRef.current = null;
      disposeObjectTree(barnkeeperGroup);
      barnkeeperActorRef.current?.textures.forEach((tx) => tx.dispose());
      barnkeeperActorRef.current = null;
      disposeObjectTree(captainGroup);
      captainActorRef.current?.textures.forEach((tx) => tx.dispose());
      captainActorRef.current = null;
      disposeObjectTree(innkeeperGroup);
      innkeeperActorRef.current?.textures.forEach((tx) => tx.dispose());
      innkeeperActorRef.current = null;
      disposeObjectTree(relationsGroup);
      relationsActorsRef.current?.textures.forEach((tx) => tx.dispose());
      relationsActorsRef.current = null;
      disposeObjectTree(charterZone);
      disposeObjectTree(worldZone);
      disposeObjectTree(watchZone);
      disposeObjectTree(golemGroup);
      golemTextures.forEach((tx) => tx.dispose());
      leader.dispose();
      builder.dispose();
      leaderTex.dispose();
      builderTex.dispose();
      grassTex.dispose();
      dirtTex.dispose();
      pathTex.dispose();
      stoneTex.dispose();
      skyTexRef.current?.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      sunDiscGeo.dispose();
      sunDiscMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      heartMat.dispose();
      envRT.dispose();
      renderer.dispose();
      lightRefsRef.current = null;
      skyDomeMatRef.current = null;
    };
  }, []);

  // Sync dark/light golden-hour mood live without recreating WebGL context
  useEffect(() => {
    if (!lightRefsRef.current) return;
    applyGoldenHourMood(lightRefsRef.current, darkMode);
    if (skyDomeMatRef.current) {
      const nextSky = createSkyGradientTexture(darkMode);
      const oldSky = skyTexRef.current;
      skyDomeMatRef.current.map = nextSky;
      skyDomeMatRef.current.needsUpdate = true;
      skyTexRef.current = nextSky;
      oldSky?.dispose();
    }
  }, [darkMode]);

  // Populate / refresh Male, Female, Boy Baby & Girl Baby Villager family cleanly
  useEffect(() => {
    let cancelled = false;
    const ref = villagerActorsRef.current;
    if (!ref) return;

    const srcUrl = customTextureUrl || FEMALE_BASE_TEXTURE_URL;
    Promise.all([
      loadImageFromUrl(srcUrl),
      loadNormalizedBabyAsset(resolveBabySourceUrl('male', { male: customBabyMaleUrl })),
      loadNormalizedBabyAsset(resolveBabySourceUrl('female', { female: customBabyFemaleUrl })),
    ])
      .then(([femaleImg, boyBabyAsset, girlBabyAsset]) => {
        if (cancelled || !villagerActorsRef.current) return;
        const target = villagerActorsRef.current;
        disposeObjectTree(target.group);
        target.group.clear();
        target.textures.forEach((tx) => tx.dispose());
        target.textures = [];

        const maleTex = makeNearestTexture(createMaleVillagerTextureCanvas());
        let femaleTex: THREE.Texture;
        if (renderStrategy === 'vanilla_converted') {
          const { rgba, width, height } = extractRgbaFromImage(femaleImg);
          femaleTex = makeNearestTexture(
            createConvertedVillagerDataUrl(rgba, width, height, skinPalette).canvas,
          );
        } else if (skinPalette?.enabled) {
          const { rgba, width, height } = extractRgbaFromImage(femaleImg);
          femaleTex = makeNearestTexture(
            createRecoloredSkinCanvas(rgba, width, height, skinPalette).canvas,
          );
        } else {
          femaleTex = makeNearestTexture(femaleImg);
        }
        const boyTex = makeNearestTexture(boyBabyAsset.canvas);
        const girlTex = makeNearestTexture(girlBabyAsset.canvas);
        target.textures.push(maleTex, femaleTex, boyTex, girlTex);

        const vScale = 0.062;
        const maleV = buildVillagerModel(maleTex, null, false);
        maleV.group.scale.setScalar(vScale);
        maleV.group.position.set(-5.85, 0, 2.25);
        maleV.group.rotation.y = 0.3;

        const femaleV =
          renderStrategy === 'humanoid'
            ? buildHumanoidFemaleModel(femaleTex, null, false)
            : buildVillagerModel(femaleTex, null, false);
        femaleV.group.scale.setScalar(vScale);
        femaleV.group.position.set(-3.75, 0, 2.25);
        femaleV.group.rotation.y = -0.3;

        const boyBabyV = buildBabyVillagerModel(boyTex, { isGirl: false });
        boyBabyV.group.scale.multiplyScalar(vScale);
        boyBabyV.group.position.set(-5.32, 0, 3.35);
        boyBabyV.group.rotation.y = 0.22;

        const girlBabyV = buildBabyVillagerModel(girlTex, { isGirl: true });
        girlBabyV.group.scale.multiplyScalar(vScale);
        girlBabyV.group.position.set(-4.28, 0, 3.35);
        girlBabyV.group.rotation.y = -0.22;

        target.group.add(maleV.group, femaleV.group, boyBabyV.group, girlBabyV.group);
      })
      .catch(() => {
        // Keep scene running gracefully
      });

    return () => {
      cancelled = true;
    };
  }, [renderStrategy, skinPalette, customTextureUrl, customBabyMaleUrl, customBabyFemaleUrl]);

  // Populate / refresh custom-skinned Town Herald (Charter) & Barnkeeper (World) villagers
  useEffect(() => {
    let cancelled = false;
    const hRef = heraldActorRef.current;
    const bRef = barnkeeperActorRef.current;
    if (!hRef || !bRef) return;

    loadImageFromUrl(customHeraldSkinUrl || HERALD_SKIN_URL)
      .then((img) => {
        if (cancelled || !heraldActorRef.current) return;
        const target = heraldActorRef.current;
        disposeObjectTree(target.group);
        target.group.clear();
        target.textures.forEach((tx) => tx.dispose());
        const tex = makeNearestTexture(img);
        target.textures = [tex];
        const model = buildVillagerModel(tex, tex, false);
        model.group.scale.setScalar(0.062);
        target.head = model.head;
        target.group.add(model.group);
      })
      .catch(() => {});

    loadImageFromUrl(customBarnkeeperSkinUrl || BARNKEEPER_SKIN_URL)
      .then((img) => {
        if (cancelled || !barnkeeperActorRef.current) return;
        const target = barnkeeperActorRef.current;
        disposeObjectTree(target.group);
        target.group.clear();
        target.textures.forEach((tx) => tx.dispose());
        const tex = makeNearestTexture(img);
        target.textures = [tex];
        const model = buildVillagerModel(tex, tex, true);
        model.group.scale.setScalar(0.062);
        target.head = model.head;
        target.group.add(model.group);
      })
      .catch(() => {});

    loadImageFromUrl(customCaptainSkinUrl || WATCH_CAPTAIN_SKIN_URL)
      .then((img) => {
        if (cancelled || !captainActorRef.current) return;
        const target = captainActorRef.current;
        disposeObjectTree(target.group);
        target.group.clear();
        target.textures.forEach((tx) => tx.dispose());
        const tex = makeNearestTexture(img);
        target.textures = [tex];
        const model = buildVillagerModel(tex, tex, false);
        model.group.scale.setScalar(0.062);
        target.head = model.head;
        target.group.add(model.group);
      })
      .catch(() => {});

    loadImageFromUrl(customInnkeeperSkinUrl || INNKEEPER_SKIN_URL)
      .then((img) => {
        if (cancelled || !innkeeperActorRef.current) return;
        const target = innkeeperActorRef.current;
        disposeObjectTree(target.group);
        target.group.clear();
        target.textures.forEach((tx) => tx.dispose());
        const tex = makeNearestTexture(img);
        target.textures = [tex];
        const model = buildVillagerModel(tex, tex, false);
        model.group.scale.setScalar(0.061);
        target.head = model.head;
        target.group.add(model.group);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [customHeraldSkinUrl, customBarnkeeperSkinUrl, customCaptainSkinUrl, customInnkeeperSkinUrl]);

  // Populate the 5 Villager Relations 3D characters (Officiant, Bride, Mayor, Elder, Child)
  useEffect(() => {
    let cancelled = false;
    const relRef = relationsActorsRef.current;
    if (!relRef) return;

    Promise.all([
      loadImageFromUrl('/assets/relations/textures/entity/villager/profession/officiant.png'),
      loadImageFromUrl('/assets/relations/textures/entity/villager/overlay/bride_flower_crown.png'),
      loadImageFromUrl('/assets/relations/textures/entity/villager/overlay/mayor_sash.png'),
      loadImageFromUrl('/assets/relations/textures/entity/villager/overlay/elder_overlay.png'),
      loadImageFromUrl('/assets/relations/textures/entity/villager/overlay/baby_boy_outfit.png'),
    ])
      .then(([officiantImg, brideImg, mayorImg, elderImg, babyImg]) => {
        if (cancelled || !relationsActorsRef.current) return;
        const target = relationsActorsRef.current;
        disposeObjectTree(target.group);
        target.group.clear();
        target.textures.forEach((tx) => tx.dispose());
        target.textures = [];
        target.heads = [];

        const maleBase = createMaleVillagerTextureCanvas();
        const makeCompositedTex = (img: HTMLImageElement) => {
          const canvas = document.createElement('canvas');
          canvas.width = 128;
          canvas.height = 128;
          const ctx = canvas.getContext('2d');
          if (ctx) drawCompositedVillagerOverlay(ctx, img, maleBase, 128);
          return makeNearestTexture(canvas);
        };

        const officCompTex = makeCompositedTex(officiantImg);
        const officOvTex = makeNearestTexture(officiantImg);
        const brideCompTex = makeCompositedTex(brideImg);
        const brideOvTex = makeNearestTexture(brideImg);
        const mayorCompTex = makeCompositedTex(mayorImg);
        const mayorOvTex = makeNearestTexture(mayorImg);
        const elderCompTex = makeCompositedTex(elderImg);
        const elderOvTex = makeNearestTexture(elderImg);
        const babyCompTex = makeCompositedTex(babyImg);

        target.textures.push(
          officCompTex,
          officOvTex,
          brideCompTex,
          brideOvTex,
          mayorCompTex,
          mayorOvTex,
          elderCompTex,
          elderOvTex,
          babyCompTex,
        );

        // Officiant standing tall behind the Altar Stand
        const officiant = buildVillagerModel(officCompTex, officOvTex, false);
        officiant.group.scale.setScalar(0.046);
        officiant.group.position.set(0, 0.2, -1.04);

        // Bride & Mayor wedding couple clearly spaced before the Altar (Mayor keeps full head & nose!)
        const bride = buildVillagerModel(brideCompTex, brideOvTex, false);
        bride.group.scale.setScalar(0.043);
        bride.group.position.set(-0.42, 0.2, 0.72);
        bride.group.rotation.y = 0.2;

        const mayor = buildVillagerModel(mayorCompTex, mayorOvTex, false);
        mayor.group.scale.setScalar(0.043);
        mayor.group.position.set(0.42, 0.2, 0.72);
        mayor.group.rotation.y = -0.2;

        // Village Elder on front-left beside Registry Board
        const elder = buildVillagerModel(elderCompTex, elderOvTex, false);
        elder.group.scale.setScalar(0.042);
        elder.group.position.set(-1.18, 0.2, 0.94);
        elder.group.rotation.y = 0.28;

        // Child villager (baby_boy_outfit.png uses 128x128 adult villager UV, so render upright at child scale)
        const child = buildVillagerModel(babyCompTex, null, false);
        child.group.scale.setScalar(0.031);
        child.group.position.set(1.14, 0.2, 0.94);
        child.group.rotation.y = -0.24;

        if (officiant.head) target.heads.push(officiant.head);
        if (bride.head) target.heads.push(bride.head);
        if (mayor.head) target.heads.push(mayor.head);
        if (elder.head) target.heads.push(elder.head);
        if (child.head) target.heads.push(child.head);
        target.group.add(officiant.group, bride.group, mayor.group, elder.group, child.group);
        renderNowRef.current?.();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      aria-label="Golden-hour Minecraft village showcase"
      className="relative w-full h-[380px] sm:h-[440px] lg:h-[490px] rounded-2xl overflow-hidden border border-morning-border dark:border-dusk-border bg-[#efe3cb] dark:bg-[#1b1a29]"
    >
      <div
        ref={mountRef}
        data-testid="hero-village-3d"
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      />

      {/* Quiet minimal brand kicker in top-left */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-4">
        <div className="bg-morning-surface/92 dark:bg-dusk-surface/92 border border-morning-border dark:border-dusk-border rounded-xl px-4 py-2.5 shadow-sm max-w-md">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-morning-ink dark:text-dusk-ink leading-tight">
            Eleven Standalone Fabric Mods
          </h1>
          <p className="text-xs text-morning-sub dark:text-dusk-sub mt-0.5">
            Villagers · Golems · Builders · Architect · Workforce · Relations · Charter · World · Watch · Field Kit · Trail Kit
          </p>
        </div>

        {onSelectMod && focus !== 'overview' && (
          <button
            type="button"
            onClick={() =>
              onSelectMod(
                focus === 'villagers'
                  ? 'studio'
                  : focus === 'golems'
                    ? 'golem'
                    : focus === 'builders'
                      ? 'builder'
                      : focus,
              )
            }
            className="pointer-events-auto px-3.5 py-2 text-xs font-semibold rounded-lg bg-pine-700 hover:bg-pine-800 text-white shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open{' '}
            {focus === 'villagers'
              ? 'Villager Gender'
              : focus === 'golems'
                ? 'Golem Family'
                : focus === 'builders'
                  ? 'Builder Villager'
                  : focus === 'charter'
                    ? 'Charter & Life'
                    : focus === 'world'
                      ? 'World & Weather'
                      : focus === 'workforce'
                        ? 'Village Workforce'
                        : focus === 'relations'
                          ? 'Villager Relations'
                          : 'Watch & Hearth'}
          </button>
        )}
      </div>

      {/* Collapsible bottom camera control dock (zero backdrop-blur over WebGL) */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="px-2.5 py-0.5 text-[11px] font-medium rounded-md border border-morning-border dark:border-dusk-border bg-morning-surface/95 dark:bg-dusk-surface/95 text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {dockCollapsed ? 'Show Views' : 'Hide Views'}
        </button>

        {!dockCollapsed && (
          <div className="flex items-center gap-1 rounded-xl border border-morning-border dark:border-dusk-border bg-morning-surface/95 dark:bg-dusk-surface/95 px-2 py-1.5 shadow-sm overflow-x-auto max-w-full">
            <Camera className="w-3.5 h-3.5 text-morning-sub dark:text-dusk-sub mx-1 shrink-0" aria-hidden="true" />
            {(
              [
                ['overview', 'Overview'],
                ['villagers', 'Villagers'],
                ['golems', 'Golems'],
                ['builders', 'Builders'],
                ['charter', 'Charter'],
                ['world', 'World'],
                ['watch', 'Watch'],
                ['workforce', 'Workforce'],
                ['relations', 'Relations'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectFocus(id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  focus === id
                    ? 'bg-pine-700 text-white'
                    : 'text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted'
                }`}
              >
                {label}
              </button>
            ))}
            <span className="h-4 w-px bg-morning-border dark:bg-dusk-border mx-1 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => handleSelectFocus('overview')}
              className="px-2 py-1 text-xs font-medium rounded-lg text-morning-sub dark:text-dusk-sub hover:bg-morning-muted dark:hover:bg-dusk-muted inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset View
            </button>
          </div>
        )}
      </div>

      {(webglError || contextLost) && (
        <div className="absolute inset-0 flex items-center justify-center bg-morning-canvas/95 dark:bg-dusk-canvas/95 p-6 text-center">
          <div className="max-w-sm space-y-1">
            <p className="text-sm font-semibold text-morning-ink dark:text-dusk-ink">
              {webglError ? '3D Village Preview Unavailable' : 'Graphics Context Restoring'}
            </p>
            <p className="text-xs text-morning-sub dark:text-dusk-sub">
              {webglError ?? 'WebGL context was lost and will resume automatically.'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
