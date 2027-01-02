import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Camera, ChevronDown, ChevronUp, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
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
import { GOLEM_TEXTURE_URLS } from '../utils/golemConfigDefaults';
import {
  buildConvertedBabyGolemCanvas,
  buildConvertedFemaleGolemCanvas,
} from '../utils/golemUvConverter';
import { GOLEM_ORES, createRecoloredGolemCanvas } from '../utils/golemVariants';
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
import {
  buildAlloyFoundryZone,
  buildArchitectBeaconTower,
  buildBeeApiaryShrine,
  buildBuilderScaffolding,
  buildDoubleBedArbor,
  buildEastCanalAndSkiff,
  buildMarketStall,
  buildMosaicFountain,
  buildPumpkinPatchAndCart,
  buildWindmillLandmark,
  buildWorkerGolemYardProps,
} from '../three/heroExpansions';
import {
  buildArchitectActorsAndStations,
  buildBiomeVillagerGallery,
  buildModSignatureDetails,
  buildWorkforceGuildHallShrine,
  buildWorkforceGuildPromenade,
  type HitMetadata,
} from '../three/heroWorkforceAndDetails';
import { OVERVIEW_CAMERA, VILLAGE_ISLAND, VILLAGE_PLOTS } from '../three/villageLayout';

export type HeroFocus =
  | 'overview'
  | 'villagers'
  | 'golems'
  | 'alloys'
  | 'workers'
  | 'builders'
  | 'architect'
  | 'charter'
  | 'world'
  | 'watch'
  | 'workforce'
  | 'relations'
  | 'builderkit'
  | 'trailkit';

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
  onSelectMod?: (
    mod:
      | 'studio'
      | 'golem'
      | 'builder'
      | 'architect'
      | 'charter'
      | 'world'
      | 'watch'
      | 'workforce'
      | 'relations'
      | 'builderkit'
      | 'trailkit',
  ) => void;
  onExpandedChange?: (expanded: boolean) => void;
}

const plotById = (id: string) => {
  const found = VILLAGE_PLOTS.find((p) => p.id === id);
  if (!found) throw new Error(`Missing village plot "${id}"`);
  return found;
};

const presetFromPlot = (id: string) => {
  const p = plotById(id);
  return { pos: p.cameraPos, target: p.cameraTarget };
};

const CAMERA_PRESETS: Record<HeroFocus, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: OVERVIEW_CAMERA.pos, target: OVERVIEW_CAMERA.target },
  villagers: presetFromPlot('villager_lawn'),
  golems: presetFromPlot('golem_plaza'),
  alloys: presetFromPlot('alloy_foundry'),
  workers: presetFromPlot('worker_golems_yard'),
  builders: presetFromPlot('builder_courtyard'),
  architect: presetFromPlot('architect_keep'),
  charter: presetFromPlot('charter_wing'),
  world: presetFromPlot('world_wing'),
  watch: presetFromPlot('watch_hearth'),
  workforce: { pos: [-1.2, 14.2, 47.5], target: [-0.8, 1.4, 27.4] },
  relations: presetFromPlot('relations_altar'),
  builderkit: presetFromPlot('builder_kit'),
  trailkit: presetFromPlot('trail_kit'),
};

const WORKFORCE_SUB_CAMERAS: ReadonlyArray<{
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}> = [
  { id: 'all', label: 'All 4 Guilds (18)', pos: [-1.2, 14.2, 47.5], target: [-0.8, 1.4, 27.4] },
  { id: 'engineering', label: 'Engineering (5)', ...presetFromPlot('workforce_engineering') },
  { id: 'logistics', label: 'Logistics (5)', ...presetFromPlot('workforce_logistics') },
  { id: 'nature', label: 'Nature (4)', ...presetFromPlot('workforce_nature') },
  { id: 'defense', label: 'Defense & Lore (4)', ...presetFromPlot('workforce_defense') },
  { id: 'codex', label: 'Guild Hall Codex', ...presetFromPlot('workforce_main') },
];

const VILLAGER_SUB_CAMERAS: ReadonlyArray<{
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}> = [
  { id: 'family', label: 'Family Trio (4)', ...presetFromPlot('villager_lawn') },
  { id: 'biomes', label: 'Biome Robes (6)', ...presetFromPlot('biome_villagers') },
];

const DISTRICT_META: Record<Exclude<HeroFocus, 'overview'>, { title: string; subtitle: string; details: string }> = {
  villagers: {
    title: 'Villager Gender District',
    subtitle: 'Male, Female, Boy & Girl Baby + 7 Biome Villager robes',
    details: 'Includes 50/50 persistent NBT, gendered names & voice pitch, 64×64 female & baby rigs, plus Plains, Desert, Jungle, Savanna, Snow, Swamp & Taiga biome uniforms.',
  },
  golems: {
    title: 'Golem Family Terraces',
    subtitle: '14 ore & alloy golem lines · Spawn Eggs, Poppy Bed & Male/Female/Baby Trio',
    details: 'Iron, Coal, Copper, Gold, Redstone, Lapis, Quartz, Amethyst, Emerald, Diamond, Netherite, Bronze, Rose Gold & Starforge lines with 5 Spawn Egg tiers & elemental powers.',
  },
  alloys: {
    title: 'Alloy Foundry Pavilion',
    subtitle: 'Bronze, Rose Gold & Starforge ingots + Golem Command Baton',
    details: 'Craft Bronze (Copper+Iron+Coal), Rose Gold (Gold+Copper+Redstone), and Starforge (Netherite+Diamond+Gold+Lapis) blocks, ingots & Command Baton.',
  },
  workers: {
    title: 'Worker Golems Yard',
    subtitle: 'Hauler (Double Chest), Crater Mason & Village Leveler',
    details: 'Hauler relocates single or double chests via Baton/haul; Mason lays cobble roads & fills Creeper craters; Leveler grades terrain safely around homes.',
  },
  builders: {
    title: 'Builder Villager District',
    subtitle: 'Foreman Aldric, Bob Builder, Oak Cottage, Blueprints & Scaffolding Crane',
    details: "Foreman's Desk & Builder's Workbench, up to 8 permanent crew builders, 6 rotatable blueprints & live zone-splitting crane scaffolding.",
  },
  architect: {
    title: 'Grand Architect Skyline',
    subtitle: 'Stone Keep, Windmill, Cyan Beacon, Grand Architect & Mason in Uniform',
    details: 'Grand Architect & Architect Mason wearing 64×64 uniforms beside textured Drafting Table, Supply Depot, Blueprint Scroll & Architect Codex.',
  },
  workforce: {
    title: 'Village Workforce Guild (18 Jobs)',
    subtitle: 'All 18 Specialist Villagers in Job Uniforms + 18 Textured Workstations',
    details: 'Engineering (Miner, Road Engineer, Terraformer, Machinist, Lumberjack), Logistics (Quartermaster, Shipwright, Baker, Banker, Carrier), Nature (Beekeeper, Fisherman, Herbalist, Gardener), Defense & Lore (Siege Tinker, Scout, Archivist, Alchemist).',
  },
  relations: {
    title: 'Villager Relations Plaza',
    subtitle: 'Officiant, Bride, Mayor, Elder, Child, Altar Stand, Registry & 16 Double Beds',
    details: 'Adds Officiant profession, 4 civic overlays, Wedding Altar, Nursery Cradle, Registry Board & 16 dyed Double Beds with 6 soft companion mod hooks.',
  },
  charter: {
    title: 'Village Charter & Life',
    subtitle: 'Charter Lectern, Border Banner, Claim Key, Festival Pole & Town Herald',
    details: 'Town progression from Hamlet to City, territory Border Banners, Claim Keys & House Signposts, Oak Hall Table, Charter Book & Festival fireworks.',
  },
  world: {
    title: 'Village World & Brook',
    subtitle: 'Surveyor Post, Feed Trough, Storm Umbrella, Pumpkin Cart, Canal & Barnkeeper',
    details: 'Barnkeeper custom villager tending sheep at Feed Trough, Surveyor Post path/bridge upgrades, Road Lanterns, Directional Signposts & Storm Umbrellas.',
  },
  watch: {
    title: 'Watch, Hearth & Market',
    subtitle: 'Watch Captain & Innkeeper in Uniform, Guard Post, Hearth Kettle, Stew & Fountain',
    details: 'Watch Captain patrols from Guard Post with Training Dummy & Brass Watch Horn; Tavern Innkeeper serves Hearth Stew beside Notice Board & Market Stalls.',
  },
  builderkit: {
    title: "Builder's Field Kit",
    subtitle: 'Symmetry Wand, Tape Measure, Chalk Sticks, Moss Brush, Torch Launcher & Lamps',
    details: '7 crafting tools & blocks: X/Z/XZ/Circle Symmetry Holoring, Tape Measure, glowing cave Chalk, Moss/Copper weathering brush, Torch Launcher & stackable Lantern Poles.',
  },
  trailkit: {
    title: 'Trail & Camp Kit',
    subtitle: 'Toolbelt, Timber Saw, Leaf Rake, Pocket Satchel, Deposit Lectern & Picnic',
    details: '8 exploration items: Durability-guard Toolbelt, auto-replant Timber Saw, Leaf Rake, magnet Pocket Satchel, Deposit Lectern & Campfire Picnic Blanket/Thermos.',
  },
};

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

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
  onExpandedChange,
}: HeroVillage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [focus, setFocus] = useState<HeroFocus>('overview');
  const [workforceSubId, setWorkforceSubId] = useState<string>('all');
  const [villagerSubId, setVillagerSubId] = useState<string>('family');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoveredDistrict, setHoveredDistrict] = useState<{
    focus: Exclude<HeroFocus, 'overview'>;
    title: string;
    subtitle: string;
  } | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const focusTriggerRef = useRef<{
    focus: HeroFocus;
    pos: [number, number, number];
    target: [number, number, number];
    seq: number;
  }>({
    focus: 'overview',
    pos: OVERVIEW_CAMERA.pos,
    target: OVERVIEW_CAMERA.target,
    seq: 0,
  });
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

  const handleSelectFocus = (
    next: HeroFocus,
    customCamera?: { pos: [number, number, number]; target: [number, number, number] },
    subId?: string,
  ) => {
    setFocus(next);
    if (next === 'workforce') {
      setWorkforceSubId(subId ?? 'all');
    } else if (next === 'villagers') {
      setVillagerSubId(subId ?? 'family');
    }
    const cam = customCamera ?? CAMERA_PRESETS[next];
    focusTriggerRef.current = {
      focus: next,
      pos: cam.pos,
      target: cam.target,
      seq: focusTriggerRef.current.seq + 1,
    };
    renderNowRef.current?.();
  };

  // Lock body scroll in fullscreen overlay & wire Escape / F / H keyboard shortcuts
  useEffect(() => {
    onExpandedChange?.(isExpanded);
    if (!isExpanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isExpanded, onExpandedChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape' && isExpanded) {
        setIsExpanded(false);
      } else if (e.key === 'f' || e.key === 'F') {
        if (!e.metaKey && !e.ctrlKey && !e.altKey) {
          setIsExpanded((prev) => !prev);
        }
      } else if (e.key === 'h' || e.key === 'H') {
        if (!e.metaKey && !e.ctrlKey && !e.altKey) {
          setDockCollapsed((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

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
      shadowBounds: 52,
      keyPosition: [38, 42, 36],
      rimPosition: [-38, 24, -34],
      fogNear: 88,
      fogFar: 195,
    });
    lightRefsRef.current = lightRefs;

    // Sky gradient dome
    const skyTex = createSkyGradientTexture(darkModeRef.current);
    skyTexRef.current = skyTex;
    const skyGeo = new THREE.SphereGeometry(145, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    skyDomeMatRef.current = skyMat;
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Low golden sun / lantern moon disc
    const pInit = getGoldenHourPalette(darkModeRef.current);
    const sunDiscGeo = new THREE.BoxGeometry(10.0, 10.0, 0.45);
    const sunDiscMat = new THREE.MeshBasicMaterial({
      color: pInit.sunHex,
      transparent: true,
      opacity: pInit.sunOpacity,
      fog: false,
    });
    const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
    sunDisc.position.set(20.0, 17.5, -82);
    sunDisc.lookAt(0, 0, VILLAGE_ISLAND.centerZ);
    scene.add(sunDisc);
    lightRefs.sunDisc = sunDisc;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.25, 280);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 5;
    controls.maxDistance = 122;
    controls.update();

    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    controls.addEventListener('start', () => {
      camTransition = null;
    });

    // Floating voxel diorama island base (spacious 88 × 62 estate housing all 11 mods, 18 specialists, biome robes & galleries)
    const grassTex = createPixelTileTexture(['#68953f', '#5d8a37', '#74a047', '#568031'], 16, 30, 30);
    const dirtTex = createPixelTileTexture(['#78563a', '#6c4b32', '#825e40', '#63432c'], 16, 22, 62);
    const pathTex = createPixelTileTexture(['#c4a678', '#b8986b', '#cfaf82', '#aa8c5f'], 16, 8, 92);
    const stoneTex = mcStoneBrickTex(77, 4, 4);

    const islandDirt = new THREE.Mesh(
      new THREE.BoxGeometry(VILLAGE_ISLAND.dirtWidth, 2.8, VILLAGE_ISLAND.dirtDepth),
      new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.96 }),
    );
    islandDirt.position.set(0, -1.62, VILLAGE_ISLAND.centerZ);
    islandDirt.receiveShadow = true;
    scene.add(islandDirt);

    const islandGrass = new THREE.Mesh(
      new THREE.BoxGeometry(VILLAGE_ISLAND.width, 0.4, VILLAGE_ISLAND.depth),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 }),
    );
    islandGrass.position.set(0, -0.2, VILLAGE_ISLAND.centerZ);
    islandGrass.receiveShadow = true;
    scene.add(islandGrass);

    // Spacious East-West park avenues BETWEEN the 6 rows + North-South boulevards (kept below pad Y)
    const pathMat = new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.94 });
    const avenues: Array<[number, number, number, number]> = [
      [0, -13.0, 48.0, 1.6], // North Ridge Avenue
      [0, -2.5, 48.0, 1.6], // North-Mid Civic Avenue
      [0, 6.0, 48.0, 1.5], // South-Mid Park Avenue
      [0, 14.4, 48.0, 1.75], // Waterfront Promenade Avenue
      [0, 23.0, 56.0, 1.75], // Workforce Guild Promenade Avenue
      [0, 3.0, 2.1, 41.0], // Central Grand Boulevard
      [-13.2, 3.0, 1.5, 40.0], // West District Spine
      [13.2, 3.0, 1.5, 40.0], // East District Spine
    ];
    for (const [ax, az, aw, ad] of avenues) {
      const road = new THREE.Mesh(new THREE.BoxGeometry(aw, 0.05, ad), pathMat);
      road.position.set(ax, 0.025, az);
      road.receiveShadow = true;
      scene.add(road);
    }

    // Warm cobblestone pads for Golem Family trio & Villager Family (generous grass margin around each)
    const plazaMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 });
    const golemPad = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.07, 4.6), plazaMat);
    golemPad.position.set(7.4, 0.035, 2.0);
    golemPad.receiveShadow = true;
    scene.add(golemPad);

    // Subtle iron trim strip on the main Iron Golem pad to match the outer ore gallery terraces
    const ironTrim = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.03, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xd8d3cb, roughness: 0.6, metalness: 0.25 }),
    );
    ironTrim.position.set(7.4, 0.08, 4.18);
    ironTrim.receiveShadow = true;
    scene.add(ironTrim);

    const villagerPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.07, 4.4), plazaMat);
    villagerPad.position.set(-7.4, 0.035, 2.0);
    villagerPad.receiveShadow = true;
    scene.add(villagerPad);

    // Central village well
    const well = buildVillageWell(darkModeRef.current);
    well.position.set(0, 0, 2.0);
    scene.add(well);

    // Oak trees planted cleanly in horizon pockets & outer meadow corners (unobstructed front sightlines)
    const treePositions: Array<[number, number, number]> = [
      [-11.8, -18.8, 0.88],
      [11.8, -18.8, 0.88],
      [-23.6, -23.4, 0.9],
      [23.6, -23.4, 0.9],
      [-40.5, -18.5, 0.9],
      [40.5, -18.5, 0.9],
      [-40.5, 23.5, 0.88],
      [40.5, 23.5, 0.88],
    ];
    for (const [tx, tz, sc] of treePositions) {
      const tree = createVoxelOakTree(sc);
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    }

    // Glowing Minecraft brass lanterns along avenues & crossroads
    const lanternMats: THREE.MeshStandardMaterial[] = [];
    const lanternSpots: Array<[number, number, number]> = [
      [-2.2, 3.8, 0],
      [2.2, 3.8, Math.PI],
      [-11.8, -2.5, Math.PI * 0.25],
      [11.8, -2.5, Math.PI * 0.75],
      [-11.8, 6.0, Math.PI * 0.25],
      [11.8, 6.0, Math.PI * 0.75],
      [-10.2, 14.4, 0.15],
      [10.2, 14.4, -0.15],
      [-21.8, 14.4, 0.3],
      [21.8, 14.4, -0.3],
    ];
    for (const [lx, lz, rot] of lanternSpots) {
      const l = createVoxelLantern(darkModeRef.current, 0.95);
      l.group.position.set(lx, 0, lz);
      l.group.rotation.y = rot;
      lanternMats.push(l.glassMat);
      scene.add(l.group);
    }

    // Flowers scattered around open grass strips & park borders
    const flowers: Array<[number, number, 'poppy' | 'dandelion']> = [
      [-10.4, 4.4, 'poppy'],
      [-11.0, 3.6, 'dandelion'],
      [10.4, 4.4, 'poppy'],
      [11.0, 3.6, 'dandelion'],
      [-4.1, 4.2, 'dandelion'],
      [4.1, 4.2, 'poppy'],
      [-11.4, -6.5, 'poppy'],
      [11.4, -6.5, 'dandelion'],
      [-23.2, -7.2, 'poppy'],
      [23.2, -13.6, 'dandelion'],
      [-8.5, 16.5, 'poppy'],
      [8.5, 16.5, 'dandelion'],
    ];
    for (const [fx, fz, kind] of flowers) {
      const fl = kind === 'poppy' ? createVoxelPoppy(0.85) : createVoxelDandelion(0.85);
      fl.position.set(fx, 0, fz);
      scene.add(fl);
    }

    // Mini Oak Cottage (Builder Villager showcase centerpiece inside Row 2 Courtyard)
    const { group: cottage, windowMat } = buildMiniOakCottage(darkModeRef.current);
    cottage.position.set(-1.2, 0, -8.3);
    lanternMats.push(windowMat);
    scene.add(cottage);
    lightRefs.lanternMats = lanternMats;

    // --- EXPANSION LANDMARKS & DISTRICTS ---
    // North Skyline Horizon Ridge (Row 1, z = -18.5): Pumpkin Patch, Windmill, Keep, Beacon, Bee Shrine
    const pumpkinPatch = buildPumpkinPatchAndCart();
    pumpkinPatch.position.set(-28.5, 0, -19.2);
    pumpkinPatch.rotation.y = 0.14;
    scene.add(pumpkinPatch);

    const {
      group: beeShrineGroup,
      lanternMat: beeShrineLanternMat,
      bees: shrineBees,
    } = buildBeeApiaryShrine(darkModeRef.current);
    beeShrineGroup.position.set(28.5, 0, -19.2);
    beeShrineGroup.rotation.y = -0.14;
    lanternMats.push(beeShrineLanternMat);
    scene.add(beeShrineGroup);

    const { group: windmillGroup, blades: windmillBlades, windowMat: windmillWindowMat } =
      buildWindmillLandmark(darkModeRef.current);
    windmillGroup.position.set(-18.5, 0, -18.5);
    windmillGroup.rotation.y = 0.22;
    lanternMats.push(windmillWindowMat);
    scene.add(windmillGroup);

    const { group: beaconGroup, beaconMat, crystal: beaconCrystal } =
      buildArchitectBeaconTower(darkModeRef.current);
    beaconGroup.position.set(18.5, 0, -18.5);
    beaconGroup.rotation.y = -0.18;
    lanternMats.push(beaconMat);
    scene.add(beaconGroup);

    // Live Builder Scaffolding & Crane Hoist beside Oak Cottage
    const { group: scaffoldingGroup, hoistBlock } = buildBuilderScaffolding();
    scaffoldingGroup.position.set(3.0, 0, -8.3);
    scene.add(scaffoldingGroup);

    // Foreman's Desk & Builder's Workbench in front of cottage
    const desk = createForemansDesk(null);
    desk.position.set(-3.4, 0, -5.6);
    desk.scale.setScalar(0.88);
    desk.rotation.y = 0.25;
    scene.add(desk);

    const bench = createBuildersWorkbench(null);
    bench.position.set(2.0, 0, -5.6);
    bench.scale.setScalar(0.88);
    bench.rotation.y = -0.25;
    scene.add(bench);

    // --- DISTRICT 4: Village Charter & Life (Row 2 west wing) ---
    const charterZone = new THREE.Group();
    charterZone.position.set(-18.0, 0, -7.5);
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

    // --- DISTRICT 5: Village World & Weather (Row 2 east wing) ---
    const worldZone = new THREE.Group();
    worldZone.position.set(17.6, 0, -7.5);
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

    // East Canal Extension, Stone Footbridge, Floating Skiff & 2nd Meadow Sheep
    const { group: canalGroup, skiff: eastSkiff } = buildEastCanalAndSkiff(darkModeRef.current);
    canalGroup.position.set(27.6, 0, 0.6);
    scene.add(canalGroup);

    const meadowSheep = new THREE.Group();
    const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.88), woolMat);
    mBody.position.y = 0.56;
    mBody.castShadow = true;
    const mHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.34, 0.4),
      makeMcMat(mcFabricTex('#d9bfa4', '#b89d81', '#ebd6be', 725), { roughness: 0.92 }),
    );
    mHead.position.set(0, 0.72, 0.52);
    meadowSheep.add(mBody, mHead);
    const mLegMat = makeMcMat(mcFabricTex('#ccb49a', '#ab9277', '#e0cbb2', 727), { roughness: 0.92 });
    for (const [lx, lz] of [[-0.2, -0.26], [0.2, -0.26], [-0.2, 0.26], [0.2, 0.26]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), mLegMat);
      leg.position.set(lx, 0.17, lz);
      meadowSheep.add(leg);
    }
    meadowSheep.position.set(22.6, 0, -4.2);
    meadowSheep.rotation.y = 0.68;
    scene.add(meadowSheep);

    // Mount actor groups for Herald (Charter) & Barnkeeper (World)
    const heraldGroup = new THREE.Group();
    heraldGroup.position.set(-18.45, 0.2, -6.35);
    heraldGroup.rotation.y = 0.45;
    scene.add(heraldGroup);
    heraldActorRef.current = { group: heraldGroup, textures: [], head: null };

    const barnkeeperGroup = new THREE.Group();
    barnkeeperGroup.position.set(18.3, 0, -6.95);
    barnkeeperGroup.rotation.y = -0.5;
    scene.add(barnkeeperGroup);
    barnkeeperActorRef.current = { group: barnkeeperGroup, textures: [], head: null };

    // --- DISTRICT 6: Village Watch & Hearth (Row 4 center) ---
    const watchZone = new THREE.Group();
    watchZone.position.set(0, 0, 10.2);

    const watchPlaza = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.16, 3.6), plazaMat);
    watchPlaza.position.set(0, 0.08, 0);
    watchPlaza.receiveShadow = true;
    watchZone.add(watchPlaza);

    const { group: heroGuardPost, lanternMat: heroGuardGlow } = createGuardPost(darkModeRef.current);
    heroGuardPost.position.set(-1.72, 0.16, -0.82);
    heroGuardPost.scale.setScalar(0.84);
    heroGuardPost.rotation.y = 0.25;
    watchZone.add(heroGuardPost);
    lanternMats.push(heroGuardGlow);

    const heroDummy = createTrainingDummy();
    heroDummy.position.set(-1.76, 0.16, 0.88);
    heroDummy.scale.setScalar(0.76);
    heroDummy.rotation.y = 0.35;
    watchZone.add(heroDummy);

    const { group: heroKettle, emberMat: heroEmberMat, steamPuffs: heroSteamPuffs } = createHearthKettle(darkModeRef.current);
    heroKettle.position.set(1.56, 0.16, 0.74);
    heroKettle.scale.setScalar(0.82);
    watchZone.add(heroKettle);
    lanternMats.push(heroEmberMat);

    const heroBoard = createNoticeBoard();
    heroBoard.position.set(1.6, 0.16, -0.84);
    heroBoard.scale.setScalar(0.82);
    heroBoard.rotation.y = -0.25;
    watchZone.add(heroBoard);

    scene.add(watchZone);

    const captainGroup = new THREE.Group();
    captainGroup.position.set(-0.55, 0.16, 10.25);
    captainGroup.rotation.y = 0.25;
    scene.add(captainGroup);
    captainActorRef.current = { group: captainGroup, textures: [], head: null };

    const innkeeperGroup = new THREE.Group();
    innkeeperGroup.position.set(0.58, 0.16, 10.15);
    innkeeperGroup.rotation.y = -0.28;
    scene.add(innkeeperGroup);
    innkeeperActorRef.current = { group: innkeeperGroup, textures: [], head: null };

    const wfCobbleMat = makeMcMat(mcCobbleTex(83), { roughness: 0.92 });
    const wfStoneMat = makeMcMat(mcStoneBrickTex(87), { roughness: 0.9 });
    const wfDarkOakMat = makeMcMat(mcDarkOakTex(89), { roughness: 0.88 });
    const wfBrassMat = makeMcMat(mcBrassTex(91), { roughness: 0.3, metalness: 0.78 });
    const wfOakMat = makeMcMat(mcOakPlankTex(93), { roughness: 0.86 });
    const wfCreamMat = makeMcMat(mcWoolTex(97), { roughness: 0.9 });

    // --- DISTRICT 7: Workforce Guild Hall & Codex Plaza (Row 3 east wing) ---
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const sharedMaleBaseCanvas = createMaleVillagerTextureCanvas();

    const wfHall = buildWorkforceGuildHallShrine(darkModeRef.current, maxAnisotropy);
    wfHall.group.position.set(17.6, 0, 2.0);
    lanternMats.push(wfHall.lanternMat);
    scene.add(wfHall.group);

    // --- DISTRICT 7B: Grand Workforce Guild Promenade (Row 6, z = 27.4) — ALL 18 Specialist Uniforms & Workstations ---
    const wfPromenade = buildWorkforceGuildPromenade(
      darkModeRef.current,
      maxAnisotropy,
      sharedMaleBaseCanvas,
    );
    lanternMats.push(...wfPromenade.lanternMats);
    scene.add(wfPromenade.group);

    // --- DISTRICT 8: Villager Relations Wedding Altar (Row 3 west wing) ---
    const relZone = new THREE.Group();
    relZone.position.set(-18.0, 0, 2.0);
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

    // --- DISTRICT 9: Grand Architect Stone Keep Ridge (Row 1 north horizon) ---
    const architectZone = new THREE.Group();
    architectZone.position.set(0, 0, -18.5);
    const archCobbleMat = makeMcMat(mcCobbleTex(301, 2, 2), { roughness: 0.92 });
    const archStoneMat = makeMcMat(mcStoneBrickTex(307, 3, 2), { roughness: 0.88 });
    const archOakMat = makeMcMat(mcOakPlankTex(311), { roughness: 0.86 });
    const archBrassMat = makeMcMat(mcBrassTex(313), { metalness: 0.72, roughness: 0.3 });
    const archBlueprintMat = new THREE.MeshStandardMaterial({ color: 0x1f3f5b, roughness: 0.65 });
    const archBannerMat = makeMcMat(mcFabricTex('#1e4f7a', '#163a5c', '#2c679c', 317), { roughness: 0.8 });
    const archWindowMat = new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: pInit.lanternEmissiveHex,
      emissiveIntensity: darkModeRef.current ? 1.15 : 0.45,
      roughness: 0.25,
    });
    lanternMats.push(archWindowMat);

    // Wide stepped bastion terrace so flanking towers frame the cottage cleanly
    const archOuter = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.24, 5.4), archCobbleMat);
    archOuter.position.set(0, 0.12, 0);
    archOuter.receiveShadow = true;
    archOuter.castShadow = true;
    const archInner = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.22, 4.6), archStoneMat);
    archInner.position.set(0, 0.35, 0);
    archInner.receiveShadow = true;
    archInner.castShadow = true;
    architectZone.add(archOuter, archInner);

    // Monumental Stone Keep rising proudly above the oak cottage skyline
    const keepGroup = new THREE.Group();
    keepGroup.position.set(0, 0.46, -0.35);
    const keepBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.85, 2.6), archStoneMat);
    keepBody.position.set(0, 1.925, 0);
    keepBody.castShadow = true;
    keepBody.receiveShadow = true;
    keepGroup.add(keepBody);

    // Curtain wing walls linking the central keep to the wide outer bastion towers
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.75, 1.65), archStoneMat);
      wing.position.set(side * 2.55, 1.375, 0.05);
      wing.castShadow = true;
      wing.receiveShadow = true;
      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 1.85), archCobbleMat);
      wingCap.position.set(side * 2.55, 2.86, 0.05);
      keepGroup.add(wing, wingCap);
    }

    // Upper central keep spire / watchhouse rising high above the cottage ridge
    const upperKeep = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.75, 2.0), archStoneMat);
    upperKeep.position.set(0, 4.65, -0.1);
    upperKeep.castShadow = true;
    keepGroup.add(upperKeep);

    const upperParapet = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.24, 2.3), archCobbleMat);
    upperParapet.position.set(0, 5.58, -0.1);
    upperParapet.castShadow = true;
    keepGroup.add(upperParapet);

    // Glowing lancet windows on both front and back faces of the keep & upper spire
    for (const wx of [-1.25, 0, 1.25]) {
      const winF = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.12), archWindowMat);
      winF.position.set(wx, 2.95, 1.29);
      keepGroup.add(winF);
    }
    for (const wx of [-0.72, 0.72]) {
      const spireWin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 0.12), archWindowMat);
      spireWin.position.set(wx, 4.68, 0.89);
      keepGroup.add(spireWin);
    }

    // Front cobalt portal arch & brass keystone
    const archPortal = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.55, 0.18), archBlueprintMat);
    archPortal.position.set(0, 0.775, 1.28);
    const archKeystone = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.18, 0.26), archBrassMat);
    archKeystone.position.set(0, 1.62, 1.3);
    keepGroup.add(archPortal, archKeystone);

    // Main lower parapet collar & battlements
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(4.72, 0.24, 2.92), archCobbleMat);
    parapet.position.set(0, 3.85, 0);
    parapet.castShadow = true;
    keepGroup.add(parapet);

    for (const mx of [-1.75, -0.6, 0.6, 1.75]) {
      const merlonF = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.28), archStoneMat);
      merlonF.position.set(mx, 4.14, 1.32);
      keepGroup.add(merlonF);
    }

    // Four wide corner bastion towers (outside the cottage silhouette!) with brass trim, crenellations & banners
    const keepCorners: Array<[number, number, boolean]> = [
      [-3.35, -0.75, false],
      [3.35, -0.75, false],
      [-3.35, 0.9, true],
      [3.35, 0.9, true],
    ];
    for (const [cx, cz, hasBanner] of keepCorners) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.18, 4.55, 1.18), archCobbleMat);
      tower.position.set(cx, 2.275, cz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 1.32), archBrassMat);
      trim.position.set(cx, 4.35, cz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.28, 1.34), archStoneMat);
      cap.position.set(cx, 4.62, cz);
      cap.castShadow = true;
      const topWin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.12), archWindowMat);
      topWin.position.set(cx, 3.4, cz + 0.58);
      keepGroup.add(tower, trim, cap, topWin);
      for (const [mx, mz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), archCobbleMat);
        merlon.position.set(cx + mx, 4.92, cz + mz);
        keepGroup.add(merlon);
      }
      if (hasBanner) {
        const bannerPole = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.12), archBrassMat);
        bannerPole.position.set(cx, 2.65, cz + 0.64);
        const bannerCloth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.35, 0.08), archBannerMat);
        bannerCloth.position.set(cx, 1.95, cz + 0.66);
        const bannerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.1), archBrassMat);
        bannerStripe.position.set(cx, 1.95, cz + 0.67);
        keepGroup.add(bannerPole, bannerCloth, bannerStripe);
      }
    }

    // Glowing iron-caged crown lantern atop the central spire
    const keepLantern = createLanternHead(darkModeRef.current, 1.35);
    keepLantern.group.position.set(0, 5.7, -0.1);
    lanternMats.push(keepLantern.glassMat);
    keepGroup.add(keepLantern.group);
    architectZone.add(keepGroup);

    // Textured Drafting Table, Supply Depot, Grand Architect & Architect Mason Avatars + Blueprint Scroll & Codex
    const archActors = buildArchitectActorsAndStations(maxAnisotropy, sharedMaleBaseCanvas);
    architectZone.add(archActors.group);

    scene.add(architectZone);

    // --- DISTRICT 10: Builder's Field Kit Workshop (Row 4 southwest) ---
    const builderKitZone = new THREE.Group();
    builderKitZone.position.set(-9.2, 0, 10.2);

    const bkPadOuter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 3.2), wfCobbleMat);
    bkPadOuter.position.set(0, 0.06, 0);
    bkPadOuter.receiveShadow = true;
    const bkPadInner = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 2.8), wfStoneMat);
    bkPadInner.position.set(0, 0.16, 0);
    bkPadInner.receiveShadow = true;
    builderKitZone.add(bkPadOuter, bkPadInner);

    const heroSym = createSymmetryStation();
    heroSym.group.position.set(-1.18, 0.2, -0.24);
    heroSym.group.scale.setScalar(0.84);
    heroSym.group.rotation.y = 0.28;
    const heroHoloRing = heroSym.ring;
    builderKitZone.add(heroSym.group);

    const heroMarker = createMarkerPost();
    heroMarker.position.set(0.24, 0.2, -0.78);
    heroMarker.scale.setScalar(0.84);
    heroMarker.rotation.y = -0.14;
    builderKitZone.add(heroMarker);

    const heroBrush = createMossBrushBlock();
    heroBrush.position.set(-0.08, 0.2, 0.78);
    heroBrush.scale.setScalar(0.84);
    heroBrush.rotation.y = 0.4;
    builderKitZone.add(heroBrush);

    const heroPole = createLanternPole(darkModeRef.current);
    heroPole.group.position.set(1.42, 0.2, 0.2);
    heroPole.group.scale.setScalar(0.88);
    lanternMats.push(heroPole.glowMat);
    builderKitZone.add(heroPole.group);

    scene.add(builderKitZone);

    // --- DISTRICT 11: Trail & Camp Kit Clearing (Row 4 southeast) ---
    const trailKitZone = new THREE.Group();
    trailKitZone.position.set(9.2, 0, 10.2);

    const tkPadOuter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 3.2), wfCobbleMat);
    tkPadOuter.position.set(0, 0.06, 0);
    tkPadOuter.receiveShadow = true;
    const tkPadMoss = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.08, 2.8),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 }),
    );
    tkPadMoss.position.set(0, 0.16, 0);
    tkPadMoss.receiveShadow = true;
    trailKitZone.add(tkPadOuter, tkPadMoss);

    const heroRack = createToolbeltRack();
    heroRack.position.set(-1.32, 0.2, -0.45);
    heroRack.scale.setScalar(0.82);
    heroRack.rotation.y = 0.26;
    trailKitZone.add(heroRack);

    const heroSaw = createTimberSawHorse();
    heroSaw.position.set(0.32, 0.2, -0.78);
    heroSaw.scale.setScalar(0.82);
    heroSaw.rotation.y = -0.18;
    trailKitZone.add(heroSaw);

    const heroLectern = createDepositLectern();
    heroLectern.position.set(1.36, 0.2, 0.56);
    heroLectern.scale.setScalar(0.82);
    heroLectern.rotation.y = -0.28;
    trailKitZone.add(heroLectern);

    const heroPicnic = createPicnicCamp(darkModeRef.current);
    heroPicnic.group.position.set(-0.68, 0.2, 0.68);
    heroPicnic.group.scale.setScalar(0.84);
    heroPicnic.group.rotation.y = 0.2;
    lanternMats.push(heroPicnic.emberMat);
    trailKitZone.add(heroPicnic.group);

    scene.add(trailKitZone);

    // --- EXTRA DISTRICTS & GRAND SOUTH WATERFRONT PROMENADE (Row 4 wings & Row 5) ---
    // Villager Relations Crimson Double Bed Wedding Arbor
    const { group: doubleBedArbor, lanternMat: arborLanternMat } = buildDoubleBedArbor(darkModeRef.current);
    doubleBedArbor.position.set(-18.0, 0, 10.2);
    doubleBedArbor.rotation.y = 0.12;
    lanternMats.push(arborLanternMat);
    scene.add(doubleBedArbor);

    // Biome Villager Robe Gallery (Row 4 east wing, x = 19.6, z = 10.2)
    const biomeGallery = buildBiomeVillagerGallery(maxAnisotropy, sharedMaleBaseCanvas);
    biomeGallery.group.position.set(19.6, 0, 10.2);
    scene.add(biomeGallery.group);

    // Mod Signature Details across existing districts (Spawn Eggs, Border Banner, Claim Key, Double Bed Swatches, Stew & Horn, Kit tools)
    const modDetails = buildModSignatureDetails(maxAnisotropy);
    modDetails.golemExtras.position.set(7.4, 0, 2.0);
    scene.add(modDetails.golemExtras);
    charterZone.add(modDetails.charterExtras);
    doubleBedArbor.add(modDetails.relationsExtras);
    watchZone.add(modDetails.watchExtras);
    builderKitZone.add(modDetails.builderKitExtras);
    trailKitZone.add(modDetails.trailKitExtras);
    modDetails.builderCourtyardExtras.position.set(0, 0, -7.5);
    scene.add(modDetails.builderCourtyardExtras);

    // Twin Village Market Stalls flanking the Mosaic Water Fountain on Row 5 Plaza
    const southMarketPad = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.12, 4.6), plazaMat);
    southMarketPad.position.set(0, 0.06, 18.6);
    southMarketPad.receiveShadow = true;
    scene.add(southMarketPad);

    const { group: marketStallWest, lanternMat: marketLanternW } = buildMarketStall(
      darkModeRef.current,
      '#b91c1c',
      '#fef3c7',
      491,
    );
    marketStallWest.position.set(-4.2, 0.12, 18.6);
    marketStallWest.rotation.y = 0.14;
    lanternMats.push(marketLanternW);
    scene.add(marketStallWest);

    const {
      group: mosaicFountainGroup,
      lanternMat: fountainLanternMat,
      dropletRing: fountainDroplets,
    } = buildMosaicFountain(darkModeRef.current);
    mosaicFountainGroup.position.set(0, 0.12, 18.6);
    lanternMats.push(fountainLanternMat);
    scene.add(mosaicFountainGroup);

    const { group: marketStallEast, lanternMat: marketLanternE } = buildMarketStall(
      darkModeRef.current,
      '#0f766e',
      '#fef3c7',
      495,
    );
    marketStallEast.position.set(4.2, 0.12, 18.6);
    marketStallEast.rotation.y = -0.14;
    lanternMats.push(marketLanternE);
    scene.add(marketStallEast);

    // Mixed Alloys Foundry Pavilion (Bronze, Rose Gold, Starforge + Command Baton)
    const {
      group: alloyFoundryGroup,
      spinningIngots: alloyIngots,
      batonGroup: alloyBatonGroup,
      emberMat: foundryEmberMat,
    } = buildAlloyFoundryZone(darkModeRef.current);
    alloyFoundryGroup.position.set(16.5, 0, 18.6);
    lanternMats.push(foundryEmberMat);
    scene.add(alloyFoundryGroup);

    // Worker Golems Showcase Yard Props (Hauler pads + Double Chest, Mason Crater, Leveler Stakes)
    const { group: workerYardGroup, carriedDoubleChest } = buildWorkerGolemYardProps();
    workerYardGroup.position.set(-16.5, 0, 18.6);
    scene.add(workerYardGroup);

    // Invisible layer-1 hit boxes for 3D hover & click inspection (including individual specialist & biome bays)
    const hitGroup = new THREE.Group();
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const fineGrainedIds = new Set([
      'workforce_engineering',
      'workforce_logistics',
      'workforce_nature',
      'workforce_defense',
      'biome_villagers',
    ]);
    for (const p of VILLAGE_PLOTS) {
      if (fineGrainedIds.has(p.id)) continue;
      const boxHeight = p.focus === 'architect' ? 6.8 : 4.2;
      const box = new THREE.Mesh(new THREE.BoxGeometry(p.width, boxHeight, p.depth), hitMat);
      box.position.set(p.x, boxHeight * 0.5, p.z);
      box.layers.set(1);
      const hitMeta: HitMetadata = {
        focus: p.focus,
        title: p.title,
        subtitle: p.subtitle,
        cameraPos: p.cameraPos,
        cameraTarget: p.cameraTarget,
      };
      box.userData.meta = hitMeta;
      hitGroup.add(box);
    }
    for (const specHit of [...wfPromenade.hitSpecs, ...biomeGallery.hitSpecs]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(specHit.w, specHit.h, specHit.d), hitMat);
      box.position.set(specHit.x, specHit.y, specHit.z);
      box.layers.set(1);
      box.userData.meta = specHit.meta;
      hitGroup.add(box);
    }
    scene.add(hitGroup);

    // Floating golden dust motes spanning the spacious 74x50 estate
    const moteCount = isSoftwareGl ? 32 : 84;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3 + 0] = (Math.random() - 0.5) * 68;
      motePositions[i * 3 + 1] = 1.0 + Math.random() * 7.6;
      motePositions[i * 3 + 2] = VILLAGE_ISLAND.centerZ + (Math.random() - 0.5) * 44;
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

    // Floating crimson heart cube above Villager Gender family lawn
    const heartMat = makeMcMat(mcHeartTex(), {
      emissive: 0xa61f38,
      emissiveIntensity: 0.35,
      roughness: 0.38,
    });
    const heartMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), heartMat);
    heartMesh.position.set(-7.4, 2.75, 2.0);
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
    leader.group.position.set(-2.3, 0, -5.2);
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
    builder.group.position.set(0.9, 0, -5.2);
    builder.group.rotation.y = -0.35;
    scene.add(builder.group);

    // Golem Family trio + stepped West & East Ore/Alloy Parade Terraces (all 13 non-iron ores)
    const nonIronOres = GOLEM_ORES.filter((o) => o.id !== 'iron');
    const westOres = nonIronOres.slice(0, 6); // coal, copper, gold, redstone, lapis, bronze
    const eastOres = nonIronOres.slice(6); // quartz, amethyst, emerald, diamond, netherite, rose_gold, starforge
    const terraceCobbleMat = makeMcMat(mcCobbleTex(91, 2, 2), { roughness: 0.92 });
    const terraceBorderMat = makeMcMat(mcStoneBrickTex(107, 2, 1), { roughness: 0.9 });

    const getRowLayout = (total: number, idx: number) => {
      const span = 22.8;
      const rz = -0.5 + (total <= 1 ? 0 : -span * 0.5 + (idx / (total - 1)) * span);
      const stepDepth = Math.min(3.15, (span + 2.8) / Math.max(1, total) - 0.22);
      const rh = 0.16 + ((total - 1 - idx) / Math.max(1, total - 1)) * 2.15;
      return { rz, stepDepth, rh };
    };

    const buildOreTerrace = (
      sideX: number,
      ores: typeof nonIronOres,
    ): THREE.Group => {
      const grp = new THREE.Group();
      const baseApron = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 26.2), plazaMat);
      baseApron.position.set(sideX, 0.04, -0.5);
      baseApron.receiveShadow = true;
      grp.add(baseApron);

      ores.forEach((ore, idx) => {
        const { rz, stepDepth, rh } = getRowLayout(ores.length, idx);
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(4.65, rh, stepDepth),
          idx % 2 === 0 ? terraceBorderMat : terraceCobbleMat,
        );
        step.position.set(sideX, rh * 0.5, rz);
        step.castShadow = true;
        step.receiveShadow = true;
        grp.add(step);

        // Ore-colored accent trim strip on the front rim of each pair's plinth
        const trimMat = new THREE.MeshStandardMaterial({
          color: ore.swatchHex,
          roughness: ore.roughness,
          metalness: Math.min(0.65, ore.metalness + 0.1),
          emissive: new THREE.Color(ore.emissiveHex),
          emissiveIntensity: ore.emissiveIntensity * 0.9,
        });
        const trim = new THREE.Mesh(new THREE.BoxGeometry(4.72, 0.11, 0.22), trimMat);
        trim.position.set(sideX, rh - 0.02, rz + stepDepth * 0.5 - 0.06);
        grp.add(trim);

        // Subtle matching ore carpet pad directly under Male + Female pair
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(3.9, 0.03, Math.min(2.05, stepDepth - 0.55)),
          trimMat,
        );
        cap.position.set(sideX, rh + 0.015, rz + 0.04);
        cap.receiveShadow = true;
        grp.add(cap);
      });
      return grp;
    };

    const westGolemTerrace = buildOreTerrace(-36.5, westOres);
    const eastGolemTerrace = buildOreTerrace(36.5, eastOres);
    scene.add(westGolemTerrace, eastGolemTerrace);

    const golemGroup = new THREE.Group();
    scene.add(golemGroup);
    const golemTextures: THREE.Texture[] = [];
    let babyGolemMesh: THREE.Group | null = null;
    const oreBabyGolems: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
    let haulerRig: THREE.Group | null = null;
    let masonRightArm: THREE.Mesh | null = null;
    let levelerRightArm: THREE.Mesh | null = null;
    let levelerLeftArm: THREE.Mesh | null = null;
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

        // Center cobblestone pad: classic Iron Golem trio (Male, Female, hopping Baby)
        const gScale = 0.06;
        const maleG = buildIronGolemModel(mTex, { isFemale: false });
        maleG.group.scale.setScalar(gScale);
        maleG.group.position.set(6.05, 0, 1.35);
        maleG.group.rotation.y = 0.14;

        const femaleG = buildIronGolemModel(fTex, { isFemale: true });
        femaleG.group.scale.setScalar(gScale);
        femaleG.group.position.set(8.75, 0, 1.35);
        femaleG.group.rotation.y = -0.18;

        const babyG = buildIronGolemModel(bTex, { isBaby: true });
        babyG.group.scale.setScalar(gScale * 0.58);
        babyG.group.position.set(7.4, 0, 2.55);
        babyG.group.rotation.y = 0.04;
        babyGolemMesh = babyG.group;

        golemGroup.add(maleG.group, femaleG.group, babyG.group);

        // Outer West & East stepped terraces: all 13 non-iron ores with Male, Female & hopping Baby!
        const placeOreTerraceGolems = (
          sideX: number,
          ores: typeof nonIronOres,
          facingYaw: number,
          phaseOffset: number,
        ) => {
          const maleScale = 0.046;
          const femaleScale = 0.043;
          const babyScale = 0.0255;
          ores.forEach((ore, idx) => {
            const { rz, rh } = getRowLayout(ores.length, idx);
            const footY = rh + 0.03;
            const mRecolored = makeNearestTexture(createRecoloredGolemCanvas(maleImg, ore.id));
            const fRecolored = makeNearestTexture(createRecoloredGolemCanvas(femaleImg, ore.id));
            const bRecolored = makeNearestTexture(createRecoloredGolemCanvas(babyImg, ore.id));
            golemTextures.push(mRecolored, fRecolored, bRecolored);

            const oreMatOpts = {
              metalness: ore.metalness,
              roughness: ore.roughness,
              emissiveHex: ore.emissiveHex,
              emissiveIntensity: ore.emissiveIntensity,
            };
            const oreMale = buildIronGolemModel(mRecolored, { isFemale: false, ...oreMatOpts });
            oreMale.group.scale.setScalar(maleScale);
            oreMale.group.position.set(sideX - 1.15, footY, rz - 0.14);
            oreMale.group.rotation.y = facingYaw + 0.1;

            const oreFemale = buildIronGolemModel(fRecolored, { isFemale: true, ...oreMatOpts });
            oreFemale.group.scale.setScalar(femaleScale);
            oreFemale.group.position.set(sideX + 1.15, footY, rz - 0.14);
            oreFemale.group.rotation.y = facingYaw - 0.1;

            const oreBaby = buildIronGolemModel(bRecolored, { isBaby: true, ...oreMatOpts });
            oreBaby.group.scale.setScalar(babyScale);
            oreBaby.group.position.set(sideX, footY, rz + 0.56);
            oreBaby.group.rotation.y = facingYaw;
            oreBabyGolems.push({ mesh: oreBaby.group, baseY: footY, phase: phaseOffset + idx * 0.72 });

            golemGroup.add(oreMale.group, oreFemale.group, oreBaby.group);
          });
        };

        placeOreTerraceGolems(-36.5, westOres, 0.3, 0.4);
        placeOreTerraceGolems(36.5, eastOres, -0.3, 1.9);

        // --- Worker Golems Showcase Yard (Hauler carrying Double Chest, Crater Mason, Village Leveler) ---
        const bronzeTex = makeNearestTexture(createRecoloredGolemCanvas(maleImg, 'bronze'));
        const copperTex = makeNearestTexture(createRecoloredGolemCanvas(maleImg, 'copper'));
        golemTextures.push(bronzeTex, copperTex);

        // 1. Bronze Hauler Golem shuttling a Double Chest between pads
        const haulerG = buildIronGolemModel(bronzeTex, {
          isFemale: false,
          metalness: 0.58,
          roughness: 0.36,
        });
        haulerG.group.scale.setScalar(0.052);
        if (haulerG.rightArm) {
          haulerG.rightArm.position.set(-11, 27, 11);
          haulerG.rightArm.rotation.x = -Math.PI * 0.46;
        }
        if (haulerG.leftArm) {
          haulerG.leftArm.position.set(11, 27, 11);
          haulerG.leftArm.rotation.x = -Math.PI * 0.46;
        }
        const rig = new THREE.Group();
        rig.position.set(-19.0, 0.14, 18.6);
        carriedDoubleChest.scale.setScalar(0.88);
        carriedDoubleChest.position.set(0, 1.68, 0.88);
        rig.add(haulerG.group, carriedDoubleChest);
        haulerRig = rig;

        // 2. Iron/Stone Mason Golem repairing Creeper crater & laying cobble road
        const masonG = buildIronGolemModel(mTex, {
          isFemale: false,
          roughness: 0.72,
        });
        masonG.group.scale.setScalar(0.052);
        masonG.group.position.set(-16.5, 0.14, 18.05);
        masonG.group.rotation.y = 0.08;
        if (masonG.rightArm) {
          masonG.rightArm.position.set(-11, 21, 4);
          masonRightArm = masonG.rightArm;
        }

        // 3. Copper Leveler Golem flattening earth terrace inside boundary stakes
        const levelerG = buildIronGolemModel(copperTex, {
          isFemale: false,
          metalness: 0.48,
          roughness: 0.4,
        });
        levelerG.group.scale.setScalar(0.052);
        levelerG.group.position.set(-14.05, 0.14, 18.65);
        levelerG.group.rotation.y = -0.22;
        if (levelerG.rightArm) {
          levelerG.rightArm.position.set(-11, 20, 2);
          levelerRightArm = levelerG.rightArm;
        }
        if (levelerG.leftArm) {
          levelerG.leftArm.position.set(11, 20, 2);
          levelerLeftArm = levelerG.leftArm;
        }

        golemGroup.add(rig, masonG.group, levelerG.group);
        renderNowRef.current?.();
      })
      .catch(() => {
        // Keep diorama graceful if textures fail to decode
      });

    // District hover & click-to-focus raycasting (layer 1 invisible hit proxies)
    _raycaster.layers.set(1);
    let hoverRaf = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;

    const getHitMeta = (clientX: number, clientY: number): HitMetadata | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(hitGroup.children, false);
      const meta = hits[0]?.object?.userData?.meta as HitMetadata | undefined;
      return meta ?? null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (hoverRaf) return;
      const cx = e.clientX;
      const cy = e.clientY;
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0;
        if (disposed) return;
        const found = getHitMeta(cx, cy);
        if (found) {
          setHoveredDistrict((prev) =>
            prev?.focus === found.focus && prev?.title === found.title
              ? prev
              : { focus: found.focus, title: found.title, subtitle: found.subtitle },
          );
          renderer.domElement.style.cursor = 'pointer';
        } else {
          setHoveredDistrict((prev) => (prev === null ? null : null));
          renderer.domElement.style.cursor = 'grab';
        }
      });
    };

    const onPointerLeave = () => {
      setHoveredDistrict(null);
      renderer.domElement.style.cursor = 'grab';
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (dx * dx + dy * dy > 25) return;
      const found = getHitMeta(e.clientX, e.clientY);
      if (found) {
        const subId =
          found.focus === 'workforce' && found.title.includes('Engineering')
            ? 'engineering'
            : found.focus === 'workforce' && found.title.includes('Logistics')
              ? 'logistics'
              : found.focus === 'workforce' && found.title.includes('Nature')
                ? 'nature'
                : found.focus === 'workforce' && found.title.includes('Defense')
                  ? 'defense'
                  : undefined;
        handleSelectFocus(
          found.focus,
          found.cameraPos && found.cameraTarget
            ? { pos: found.cameraPos, target: found.cameraTarget }
            : undefined,
          subId,
        );
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      renderer.render(scene, camera);
    });
    ro.observe(container);

    let frameId = 0;
    let isHeroVisible = true;
    let tickScheduled = false;
    let lastSeq = focusTriggerRef.current.seq;
    const startMs = performance.now();
    let prevMs = startMs;
    const paceAfterDraw = createAfterDrawPacer(
      renderer,
      () => disposed,
      (id) => {
        frameId = id;
      },
      isSoftwareGl ? 850 : 95,
    );

    const scheduleNext = (fast = false) => {
      if (disposed || tickScheduled) return;
      if (isSoftwareGl && !isHeroVisible && !fast) return;
      tickScheduled = true;
      if (isSoftwareGl) {
        if (fast) {
          frameId = window.setTimeout(() => {
            tickScheduled = false;
            tick();
          }, 70);
        } else {
          paceAfterDraw(() => {
            tickScheduled = false;
            tick();
          });
        }
      } else {
        frameId = requestAnimationFrame(() => {
          tickScheduled = false;
          tick();
        });
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - prevMs) / 1000, 0.08);
      prevMs = now;
      const t = (now - startMs) / 1000;

      // Camera glide triggered by bottom dock buttons or 3D district click
      if (focusTriggerRef.current.seq !== lastSeq) {
        lastSeq = focusTriggerRef.current.seq;
        camTransition = {
          pos: new THREE.Vector3(...focusTriggerRef.current.pos),
          target: new THREE.Vector3(...focusTriggerRef.current.target),
        };
      }
      if (camTransition) {
        const k = isSoftwareGl ? 0.55 : 1 - Math.exp(-9.5 * dt);
        camera.position.lerp(_goalPos.copy(camTransition.pos), k);
        controls.target.lerp(_goalTarget.copy(camTransition.target), k);
        if (camera.position.distanceTo(camTransition.pos) < 0.08) {
          camera.position.copy(camTransition.pos);
          controls.target.copy(camTransition.target);
          camTransition = null;
        }
      }

      // Gentle living animations
      heartMesh.position.y = 2.65 + Math.sin(t * 2.2) * 0.18;
      heartMesh.rotation.y = t * 1.4;

      if (babyGolemMesh) {
        babyGolemMesh.position.y = Math.abs(Math.sin(t * 3.1)) * 0.28;
      }
      for (const b of oreBabyGolems) {
        b.mesh.position.y = b.baseY + Math.abs(Math.sin(t * 2.85 + b.phase)) * 0.16;
      }

      // Worker Golems Yard animations
      if (haulerRig) {
        haulerRig.position.z = 18.6 + Math.sin(t * 0.95) * 0.52;
        haulerRig.position.y = 0.14 + Math.abs(Math.sin(t * 1.9)) * 0.04;
      }
      if (masonRightArm) {
        masonRightArm.rotation.x = -0.65 + Math.sin(t * 4.2) * 0.42;
      }
      if (levelerRightArm && levelerLeftArm) {
        levelerRightArm.rotation.x = -0.25 + Math.sin(t * 2.1) * 0.22;
        levelerLeftArm.rotation.x = -0.25 - Math.sin(t * 2.1) * 0.22;
      }

      // Landmarks, Foundry, Canal, Fountain, Apiary Bees & Scaffolding animations
      windmillBlades.rotation.z = t * 0.48;
      beaconCrystal.rotation.y = t * 1.1;
      beaconCrystal.position.y = 0.68 + Math.sin(t * 2.0) * 0.09;
      hoistBlock.position.y = 2.32 + Math.sin(t * 1.4) * 0.16;
      eastSkiff.position.y = 0.12 + Math.sin(t * 1.6) * 0.045;
      eastSkiff.rotation.z = Math.sin(t * 1.3) * 0.04;
      meadowSheep.position.y = Math.abs(Math.sin(t * 1.65 + 0.9)) * 0.06;
      fountainDroplets.position.y = 0.85 + ((t * 1.15) % 0.65) * 0.55;
      fountainDroplets.rotation.y = t * 0.6;
      shrineBees.forEach((bee, idx) => {
        bee.position.y = 1.46 + Math.sin(t * 3.4 + idx * 1.6) * 0.14;
        bee.rotation.y = Math.sin(t * 1.2 + idx * 2.1) * 0.45;
      });

      alloyIngots.forEach((ingot, idx) => {
        ingot.rotation.y = t * 1.35 + idx * 0.85;
        ingot.position.y = 1.56 + Math.sin(t * 2.2 + idx * 0.9) * 0.08;
      });
      alloyBatonGroup.rotation.y = t * 1.15;
      alloyBatonGroup.position.y = 1.28 + Math.sin(t * 2.0) * 0.07;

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
      wfPromenade.heads.forEach((h, idx) => {
        h.rotation.y = Math.sin(t * 0.65 + idx * 0.7) * 0.14;
      });
      archActors.heads.forEach((h, idx) => {
        h.rotation.y = Math.sin(t * 0.72 + idx * 1.2) * 0.16;
      });
      biomeGallery.heads.forEach((h, idx) => {
        h.rotation.y = Math.sin(t * 0.68 + idx * 0.85) * 0.15;
      });
      wfHall.codexMesh.rotation.y = t * 0.9;
      wfHall.codexMesh.position.y = 1.36 + Math.sin(t * 2.1) * 0.06;
      archActors.spinningItems.forEach((item, idx) => {
        item.rotation.y = t * 1.0 + idx * 1.4;
      });
      modDetails.spawnEggSprites.forEach((sp, idx) => {
        sp.rotation.y = Math.sin(t * 0.9 + idx * 0.6) * 0.35;
        sp.position.y = 0.62 + Math.sin(t * 2.2 + idx * 0.8) * 0.04;
      });
      modDetails.claimKeyGroup.rotation.y = t * 1.15;
      heroSteamPuffs.forEach((puff, idx) => {
        const phase = (t * 0.52 + idx * 0.34) % 1;
        puff.position.y = 1.06 + phase * 0.82;
        puff.scale.setScalar(0.76 + phase * 0.54);
      });
      heroHoloRing.rotation.y = t * 0.85;
      heroHoloRing.position.y = 1.48 + Math.sin(t * 2.1) * 0.08;

      // Subtle floating dust drift
      motes.rotation.y = t * 0.03;

      controls.update();
      renderer.render(scene, camera);

      scheduleNext(Boolean(camTransition));
    };

    const io = new IntersectionObserver(
      (entries) => {
        isHeroVisible = Boolean(entries[0]?.isIntersecting);
        if (isHeroVisible) {
          scheduleNext(false);
        }
      },
      { rootMargin: '60px', threshold: 0.01 },
    );
    io.observe(container);

    renderNowRef.current = () => {
      if (disposed) return;
      if (isSoftwareGl && focusTriggerRef.current.seq !== lastSeq) {
        scheduleNext(true);
      } else {
        renderer.render(scene, camera);
      }
    };

    tick();

    return () => {
      disposed = true;
      renderNowRef.current = null;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(hoverRaf);
      window.clearTimeout(frameId);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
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
      disposeObjectTree(architectZone);
      disposeObjectTree(builderKitZone);
      disposeObjectTree(trailKitZone);
      disposeObjectTree(windmillGroup);
      disposeObjectTree(beaconGroup);
      disposeObjectTree(scaffoldingGroup);
      disposeObjectTree(canalGroup);
      disposeObjectTree(meadowSheep);
      disposeObjectTree(doubleBedArbor);
      disposeObjectTree(wfHall.group);
      disposeObjectTree(wfPromenade.group);
      disposeObjectTree(biomeGallery.group);
      disposeObjectTree(modDetails.golemExtras);
      disposeObjectTree(modDetails.builderCourtyardExtras);
      disposeObjectTree(marketStallWest);
      disposeObjectTree(marketStallEast);
      disposeObjectTree(mosaicFountainGroup);
      disposeObjectTree(pumpkinPatch);
      disposeObjectTree(beeShrineGroup);
      disposeObjectTree(alloyFoundryGroup);
      disposeObjectTree(workerYardGroup);
      disposeObjectTree(hitGroup);
      disposeObjectTree(westGolemTerrace);
      disposeObjectTree(eastGolemTerrace);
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
      hitMat.dispose();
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
        maleV.group.position.set(-8.45, 0, 1.85);
        maleV.group.rotation.y = 0.3;

        const femaleV =
          renderStrategy === 'humanoid'
            ? buildHumanoidFemaleModel(femaleTex, null, false)
            : buildVillagerModel(femaleTex, null, false);
        femaleV.group.scale.setScalar(vScale);
        femaleV.group.position.set(-6.35, 0, 1.85);
        femaleV.group.rotation.y = -0.3;

        const boyBabyV = buildBabyVillagerModel(boyTex, { isGirl: false });
        boyBabyV.group.scale.multiplyScalar(vScale);
        boyBabyV.group.position.set(-7.92, 0, 2.95);
        boyBabyV.group.rotation.y = 0.22;

        const girlBabyV = buildBabyVillagerModel(girlTex, { isGirl: true });
        girlBabyV.group.scale.multiplyScalar(vScale);
        girlBabyV.group.position.set(-6.88, 0, 2.95);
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
      className={
        isExpanded
          ? 'fixed inset-0 z-50 w-screen h-screen rounded-none border-0 overflow-hidden bg-[#efe3cb] dark:bg-[#1b1a29]'
          : 'relative w-full h-[620px] sm:h-[740px] lg:h-[860px] rounded-2xl overflow-hidden border border-morning-border dark:border-dusk-border bg-[#efe3cb] dark:bg-[#1b1a29]'
      }
    >
      <div
        ref={mountRef}
        data-testid="hero-village-3d"
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      />

      {/* Quiet minimal brand kicker in top-left + actions in top-right */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex items-start justify-between gap-2 sm:gap-3">
        <div className="bg-morning-surface/94 dark:bg-dusk-surface/94 border border-morning-border dark:border-dusk-border rounded-xl px-3 py-2 sm:px-4 sm:py-2.5 shadow-sm max-w-[260px] sm:max-w-xl">
          <h1 className="text-sm sm:text-xl font-bold tracking-tight text-morning-ink dark:text-dusk-ink leading-tight">
            {focus === 'overview' ? 'Eleven Standalone Fabric Mods' : DISTRICT_META[focus].title}
          </h1>
          <p className="hidden sm:block text-xs text-morning-sub dark:text-dusk-sub mt-0.5 leading-snug">
            {focus === 'overview'
              ? '27+ Uniformed Villagers · 18 Workforce Jobs & Workstations · 14 Ore/Alloy Golems & 3 Workers · Keep, Windmill, Beacon & Kits'
              : DISTRICT_META[focus].details}
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onSelectMod && focus !== 'overview' && (
            <button
              type="button"
              onClick={() => {
                setIsExpanded(false);
                onSelectMod(
                  focus === 'villagers'
                    ? 'studio'
                    : focus === 'golems' || focus === 'alloys' || focus === 'workers'
                      ? 'golem'
                      : focus === 'builders'
                        ? 'builder'
                        : focus,
                );
              }}
              className="pointer-events-auto px-3.5 py-2 text-xs font-semibold rounded-lg bg-pine-700 hover:bg-pine-800 text-white shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open{' '}
              {focus === 'villagers'
                ? 'Villager Gender'
                : focus === 'golems' || focus === 'alloys' || focus === 'workers'
                  ? 'Golem Family'
                  : focus === 'builders'
                    ? 'Builder Villager'
                    : focus === 'architect'
                      ? 'Grand Architect'
                      : focus === 'charter'
                        ? 'Charter & Life'
                        : focus === 'world'
                          ? 'World & Weather'
                          : focus === 'workforce'
                            ? 'Village Workforce'
                            : focus === 'relations'
                              ? 'Villager Relations'
                              : focus === 'builderkit'
                                ? 'Field Kit'
                                : focus === 'trailkit'
                                  ? 'Trail Kit'
                                  : 'Watch & Hearth'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? 'Exit fullscreen view' : 'Expand canvas to fullscreen'}
            title={isExpanded ? 'Exit Fullscreen (Esc / F)' : 'Fullscreen (F)'}
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface/95 dark:bg-dusk-surface/95 text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted shadow-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" /> : <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{isExpanded ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible bottom camera control dock + quiet district hover inspector (zero backdrop-blur over WebGL) */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[96%]">
        {hoveredDistrict && (
          <div className="pointer-events-none px-3 py-1 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface/95 dark:bg-dusk-surface/95 shadow-sm text-center">
            <span className="text-xs font-semibold text-morning-ink dark:text-dusk-ink">
              {hoveredDistrict.title}
            </span>
            <span className="hidden sm:inline text-xs text-morning-sub dark:text-dusk-sub ml-2">
              {hoveredDistrict.subtitle}
            </span>
          </div>
        )}
        {!dockCollapsed && focus === 'workforce' && (
          <div className="flex items-center gap-1 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface/95 dark:bg-dusk-surface/95 px-2 py-1 shadow-sm overflow-x-auto max-w-full">
            <span className="text-[11px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub px-1.5 shrink-0">
              Guild Zoom:
            </span>
            {WORKFORCE_SUB_CAMERAS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => handleSelectFocus('workforce', { pos: g.pos, target: g.target }, g.id)}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  workforceSubId === g.id
                    ? 'bg-amber-700 text-white'
                    : 'text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        )}
        {!dockCollapsed && focus === 'villagers' && (
          <div className="flex items-center gap-1 rounded-lg border border-morning-border dark:border-dusk-border bg-morning-surface/95 dark:bg-dusk-surface/95 px-2 py-1 shadow-sm overflow-x-auto max-w-full">
            <span className="text-[11px] font-mono uppercase tracking-wider text-morning-sub dark:text-dusk-sub px-1.5 shrink-0">
              Villager Zoom:
            </span>
            {VILLAGER_SUB_CAMERAS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => handleSelectFocus('villagers', { pos: v.pos, target: v.target }, v.id)}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  villagerSubId === v.id
                    ? 'bg-pine-700 text-white'
                    : 'text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          title="Toggle View Controls (H)"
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
                ['alloys', 'Alloys'],
                ['workers', 'Workers'],
                ['builders', 'Builders'],
                ['architect', 'Architect'],
                ['workforce', 'Workforce'],
                ['relations', 'Relations'],
                ['charter', 'Charter'],
                ['world', 'World'],
                ['watch', 'Watch'],
                ['builderkit', 'Field Kit'],
                ['trailkit', 'Trail Kit'],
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
