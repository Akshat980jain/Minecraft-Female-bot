import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowRight } from 'lucide-react';
import type { FemaleSkinPalette, RenderStrategy } from '../types/mod';
import { buildIronGolemModel } from '../three/golemModels';
import {
  buildBabyVillagerModel,
  buildHumanoidFemaleModel,
  buildVillagerModel,
  disposeObjectTree,
} from '../three/minecraftModels';
import {
  applyGoldenHourMood,
  createAfterDrawPacer,
  createGoldenHourLighting,
  createLanternHead,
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
  createDepositLectern,
  createLanternPole,
  createMarkerPost,
  createMossBrushBlock,
  createPicnicCamp,
  createSymmetryStation,
  createTimberSawHorse,
  createToolbeltRack,
} from '../three/toolkitProps';
import {
  makeMcMat,
  mcBrassTex,
  mcCobbleTex,
  mcDarkOakTex,
  mcFabricTex,
  mcGrassSideTex,
  mcHeartTex,
  mcOakPlankTex,
  mcStoneBrickTex,
  mcWaterTex,
  mcWoolTex,
} from '../three/mcPixelTextures';
import { SpecialtyEmblem } from './ModSpaceHeader';

export type DioramaKind =
  | 'villager'
  | 'golem'
  | 'builder'
  | 'architect'
  | 'workforce'
  | 'relations'
  | 'charter'
  | 'world'
  | 'watch'
  | 'builderkit'
  | 'trailkit';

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
  customBabyMaleUrl?: string | null;
  customBabyFemaleUrl?: string | null;
  customSkinUrl?: string | null;
  customSecondarySkinUrl?: string | null;
  paused?: boolean;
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
  customBabyMaleUrl,
  customBabyFemaleUrl,
  customSkinUrl,
  customSecondarySkinUrl,
  paused = false,
  onOpen,
}: ModDioramaCard3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const lightRefsRef = useRef<GoldenHourLightRefs | null>(null);
  const darkRef = useRef(darkMode);
  darkRef.current = darkMode;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const resumeTickRef = useRef<(() => void) | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const activeOverlay = hovered || focused;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || nearViewport) return;
    const preObs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearViewport(true);
          preObs.disconnect();
        }
      },
      { rootMargin: '260px', threshold: 0.01 },
    );
    preObs.observe(container);
    return () => preObs.disconnect();
  }, [nearViewport]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !nearViewport) return;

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
    } else if (kind === 'relations') {
      camera.position.set(0.35, 2.75, 7.65);
      camera.lookAt(0, 0.92, 0.05);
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
    const pedSideMat =
      kind === 'golem'
        ? makeMcMat(mcCobbleTex(19, 5, 1), { roughness: 0.96 })
        : makeMcMat(mcGrassSideTex(21, 5, 1), { roughness: 0.96 });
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
    const festivalRibbons: THREE.Group[] = [];
    const flickerLanterns: THREE.MeshStandardMaterial[] = [];
    const steamPuffs: THREE.Mesh[] = [];
    let sheepRef: THREE.Group | null = null;
    let npcHeadRef: THREE.Object3D | null = null;
    let npcHead2Ref: THREE.Object3D | null = null;
    let rainRef: THREE.Points | null = null;
    let holoRingRef: THREE.Group | null = null;

    if (kind === 'villager') {
      const poppy = createVoxelPoppy(0.75);
      poppy.position.set(1.65, 0, 1.05);
      stage.add(poppy);

      const hTex = mcHeartTex();
      const hMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        makeMcMat(hTex, {
          emissive: 0xa61f38,
          emissiveIntensity: 0.35,
          roughness: 0.35,
        }),
      );
      hMesh.position.set(0, 2.55, 0.1);
      hMesh.rotation.set(0.45, 0.6, 0.4);
      heartRef = hMesh;
      stage.add(hMesh);

      const femaleSrc = customTextureUrl || FEMALE_BASE_TEXTURE_URL;
      Promise.all([
        loadImageFromUrl(femaleSrc),
        loadNormalizedBabyAsset(resolveBabySourceUrl('male', { male: customBabyMaleUrl })),
        loadNormalizedBabyAsset(resolveBabySourceUrl('female', { female: customBabyFemaleUrl })),
      ])
        .then(([femaleImg, boyBabyAsset, girlBabyAsset]) => {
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
          const boyTex = makeNearestTex(boyBabyAsset.canvas);
          const girlTex = makeNearestTex(girlBabyAsset.canvas);
          disposables.push(maleTex, femaleTex, boyTex, girlTex);

          const vScale = 0.062;
          const male = buildVillagerModel(maleTex, null, false);
          male.group.scale.setScalar(vScale);
          male.group.position.set(-1.12, 0, -0.35);
          male.group.rotation.y = 0.28;

          const female =
            renderStrategy === 'humanoid'
              ? buildHumanoidFemaleModel(femaleTex, null, false)
              : buildVillagerModel(femaleTex, null, false);
          female.group.scale.setScalar(vScale);
          female.group.position.set(1.12, 0, -0.35);
          female.group.rotation.y = -0.28;

          const boyBaby = buildBabyVillagerModel(boyTex, { isGirl: false });
          boyBaby.group.scale.multiplyScalar(vScale);
          boyBaby.group.position.set(-0.52, 0, 0.92);
          boyBaby.group.rotation.y = 0.16;

          const girlBaby = buildBabyVillagerModel(girlTex, { isGirl: true });
          girlBaby.group.scale.multiplyScalar(vScale);
          girlBaby.group.position.set(0.52, 0, 0.92);
          girlBaby.group.rotation.y = -0.16;

          stage.add(male.group, female.group, boyBaby.group, girlBaby.group);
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
    } else if (kind === 'builder') {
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
      const plankMat = makeMcMat(mcOakPlankTex(601), { roughness: 0.88 });
      const cobbleMat = makeMcMat(mcCobbleTex(603), { roughness: 0.92 });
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
    } else if (kind === 'charter') {
      // Town Hall Charter Lectern + Festival Banner Pole + Oak Table + House Signpost
      const darkOak = makeMcMat(mcDarkOakTex(611), { roughness: 0.88 });
      const gold = makeMcMat(mcBrassTex(613), { metalness: 0.65, roughness: 0.32 });

      // Stone Town Hall dais
      const dais = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.24, 2.0),
        makeMcMat(mcStoneBrickTex(615, 3, 2), { roughness: 0.92 }),
      );
      dais.position.set(0, 0.12, -0.2);
      dais.receiveShadow = true;
      stage.add(dais);

      // Redesigned multi-part Charter Lectern (center)
      const charterLectern = createCharterLectern();
      charterLectern.position.set(0.06, 0.24, -0.06);
      charterLectern.scale.setScalar(0.88);
      charterLectern.rotation.y = 0.16;
      stage.add(charterLectern);

      // Upgraded multi-part Festival Pole (left) with swaying bunting ribbons
      const { group: festPole, ribbons } = createFestivalPole();
      festPole.position.set(-1.12, 0.24, -0.58);
      festPole.scale.setScalar(0.92);
      festPole.rotation.y = 0.2;
      stage.add(festPole);
      festivalRibbons.push(...ribbons);

      // Redesigned multi-part Oak Hall Table + brass lantern + scroll + key (right)
      const { group: oakHallTable, lanternMat: tableLanternMat } = createOakHallTable(darkRef.current);
      oakHallTable.position.set(1.04, 0.24, 0.46);
      oakHallTable.scale.setScalar(0.72);
      oakHallTable.rotation.y = -0.24;
      stage.add(oakHallTable);
      flickerLanterns.push(tableLanternMat);

      // Claimed door frame + nameplate plaque + hanging House Signpost (right-back)
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.34, 0.12), darkOak);
      frame.position.set(0.84, 0.9, -1.08);
      stage.add(frame);
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.06), gold);
      plaque.position.set(0.84, 1.68, -0.99);
      stage.add(plaque);
      const houseSign = createHouseSignpost();
      houseSign.position.set(1.24, 0.24, -0.58);
      houseSign.scale.setScalar(0.76);
      houseSign.rotation.y = -0.22;
      stage.add(houseSign);

      // Custom-skinned Town Herald villager standing clearly to the left of the Charter Lectern
      loadImageFromUrl(customSkinUrl || '/assets/skins/charter_herald.png')
        .then((img) => {
          if (disposed) return;
          const tex = makeNearestTex(img);
          disposables.push(tex);
          const herald = buildVillagerModel(tex, tex, false);
          herald.group.scale.setScalar(0.056);
          herald.group.position.set(-0.84, 0.24, 0.52);
          herald.group.rotation.y = 0.48;
          npcHeadRef = herald.head;
          stage.add(herald.group);
        })
        .catch(() => {});
    } else if (kind === 'world') {
      // Cobble road, timber bridge over sparkling stream, Road Lantern, Directional Signpost, Feed Trough, Surveyor's Post, Sheep & Storm Umbrella
      const cobble = makeMcMat(mcCobbleTex(621, 1, 1), { roughness: 0.92 });
      const plank = makeMcMat(mcOakPlankTex(623), { roughness: 0.86 });
      const darkOak = makeMcMat(mcDarkOakTex(625), { roughness: 0.88 });
      const water = makeMcMat(mcWaterTex(627, 3, 1), { roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.9 });
      const wool = makeMcMat(mcWoolTex(629), { roughness: 0.95 });

      // Sparkling brook strip
      const brook = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.78), water);
      brook.position.set(0, 0.05, 0.05);
      stage.add(brook);

      // Cobble road approaches + plank bridge over brook
      const roadBack = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 1.0), cobble);
      roadBack.position.set(0, 0.06, -0.84);
      stage.add(roadBack);
      const roadFront = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 0.9), cobble);
      roadFront.position.set(0, 0.06, 0.88);
      stage.add(roadFront);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.92), plank);
      bridge.position.set(0, 0.19, 0.05);
      bridge.castShadow = true;
      stage.add(bridge);
      for (const side of [-0.52, 0.52]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.94), darkOak);
        rail.position.set(side, 0.36, 0.05);
        stage.add(rail);
      }

      // Upgraded multi-part Road Lantern (far left-back)
      const { group: roadLantern, lanternMat: roadLanternMat } = createRoadLantern(darkRef.current);
      roadLantern.position.set(-1.32, 0, -0.62);
      roadLantern.scale.setScalar(0.9);
      stage.add(roadLantern);
      flickerLanterns.push(roadLanternMat);

      // Upgraded multi-part Directional Signpost (front-left shoulder, clear of umbrella canopy)
      const dirSign = createDirectionalSignpost();
      dirSign.position.set(-0.64, 0, 1.32);
      dirSign.scale.setScalar(0.7);
      dirSign.rotation.y = 0.28;
      stage.add(dirSign);

      // Redesigned multi-part Feed Trough (cleanly on right grass beside the road)
      const feedTrough = createFeedTrough();
      feedTrough.position.set(1.18, 0, 0.88);
      feedTrough.scale.setScalar(0.68);
      feedTrough.rotation.y = -0.22;
      stage.add(feedTrough);

      // Redesigned multi-part Surveyor's Post (clearly visible on left grass shoulder beside road)
      const { group: surveyorsPost, lanternMat: surveyorLanternMat } = createSurveyorsPost(darkRef.current);
      surveyorsPost.position.set(-0.68, 0, -0.92);
      surveyorsPost.scale.setScalar(0.76);
      surveyorsPost.rotation.y = 0.34;
      stage.add(surveyorsPost);
      flickerLanterns.push(surveyorLanternMat);

      // Cozy voxel sheep beside trough
      const sheepGroup = new THREE.Group();
      const sBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.72), wool);
      sBody.position.set(0, 0.48, 0);
      sBody.castShadow = true;
      sheepGroup.add(sBody);
      const sFaceMat = makeMcMat(mcFabricTex('#e3cbb0', '#c7ac8f', '#f2e0ca', 631), { roughness: 0.92 });
      const sHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.34), sFaceMat);
      sHead.position.set(0, 0.62, 0.44);
      sheepGroup.add(sHead);
      const sLegMat = makeMcMat(mcFabricTex('#ccb49a', '#ab9277', '#e0cbb2', 633), { roughness: 0.92 });
      for (const [lx, lz] of [[-0.16, -0.22], [0.16, -0.22], [-0.16, 0.22], [0.16, 0.22]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.12), sLegMat);
        leg.position.set(lx, 0.14, lz);
        sheepGroup.add(leg);
      }
      sheepGroup.position.set(1.18, 0, -0.82);
      sheepGroup.rotation.y = -0.6;
      sheepRef = sheepGroup;
      stage.add(sheepGroup);

      // Upgraded scalloped Storm Umbrella hovering over left bank
      const umbrella = createStormUmbrella();
      umbrella.position.set(-1.32, 0, 0.44);
      umbrella.scale.setScalar(0.84);
      umbrella.rotation.y = 0.2;
      stage.add(umbrella);

      // Gentle falling raindrops around Storm Umbrella
      const dropCount = isSoftwareGl ? 18 : 34;
      const dropPos = new Float32Array(dropCount * 3);
      for (let i = 0; i < dropCount; i++) {
        dropPos[i * 3 + 0] = -1.78 + Math.random() * 1.05;
        dropPos[i * 3 + 1] = Math.random() * 2.4;
        dropPos[i * 3 + 2] = -0.05 + Math.random() * 1.0;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
      const rainMat = new THREE.PointsMaterial({
        color: 0x8fd0ff,
        size: 0.08,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const rain = new THREE.Points(rainGeo, rainMat);
      rainRef = rain;
      stage.add(rain);

      // Custom-skinned Barnkeeper villager with woven straw hat beside the trough & sheep
      loadImageFromUrl(customSkinUrl || '/assets/skins/barnkeeper.png')
        .then((img) => {
          if (disposed) return;
          const tex = makeNearestTex(img);
          disposables.push(tex);
          const bk = buildVillagerModel(tex, tex, true);
          bk.group.scale.setScalar(0.056);
          bk.group.position.set(0.95, 0, -0.05);
          bk.group.rotation.y = -0.45;
          npcHeadRef = bk.head;
          stage.add(bk.group);
        })
        .catch(() => {});
    } else if (kind === 'watch') {
      const cobblePlaza = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.14, 3.0),
        makeMcMat(mcStoneBrickTex(641, 4, 3), { roughness: 0.92 }),
      );
      cobblePlaza.position.set(0, 0.07, 0);
      cobblePlaza.receiveShadow = true;
      stage.add(cobblePlaza);

      // Guard Post with flickering watch brazier, shield & halberd (left-back)
      const { group: guardPost, lanternMat: gpGlow } = createGuardPost(darkRef.current);
      guardPost.position.set(-1.12, 0.14, -0.68);
      guardPost.scale.setScalar(0.76);
      guardPost.rotation.y = 0.25;
      stage.add(guardPost);
      flickerLanterns.push(gpGlow);

      // Training Dummy (front-left)
      const dummy = createTrainingDummy();
      dummy.position.set(-1.26, 0.14, 0.9);
      dummy.scale.setScalar(0.68);
      dummy.rotation.y = 0.38;
      stage.add(dummy);

      // Hearth Kettle with rising steam & glowing coals (right-front)
      const { group: kettle, emberMat, steamPuffs: puffs } = createHearthKettle(darkRef.current);
      kettle.position.set(1.06, 0.14, 0.72);
      kettle.scale.setScalar(0.74);
      stage.add(kettle);
      flickerLanterns.push(emberMat);
      steamPuffs.push(...puffs);

      // Notice Board (right-back)
      const board = createNoticeBoard();
      board.position.set(1.05, 0.14, -0.82);
      board.scale.setScalar(0.72);
      board.rotation.y = -0.28;
      stage.add(board);

      // Custom-skinned Watch Captain & Tavern Innkeeper standing in the square
      loadImageFromUrl(customSkinUrl || '/assets/skins/watch_captain.png')
        .then((img) => {
          if (disposed) return;
          const tex = makeNearestTex(img);
          disposables.push(tex);
          const cap = buildVillagerModel(tex, tex, false);
          cap.group.scale.setScalar(0.056);
          cap.group.position.set(-0.42, 0.14, 0.08);
          cap.group.rotation.y = 0.3;
          npcHeadRef = cap.head;
          stage.add(cap.group);
        })
        .catch(() => {});

      loadImageFromUrl(customSecondarySkinUrl || '/assets/skins/innkeeper.png')
        .then((img) => {
          if (disposed) return;
          const tex = makeNearestTex(img);
          disposables.push(tex);
          const inn = buildVillagerModel(tex, tex, false);
          inn.group.scale.setScalar(0.055);
          inn.group.position.set(0.42, 0.14, 0.02);
          inn.group.rotation.y = -0.3;
          npcHead2Ref = inn.head;
          stage.add(inn.group);
        })
        .catch(() => {});
    } else if (kind === 'builderkit') {
      const sym = createSymmetryStation();
      sym.group.position.set(-1.12, 0, -0.24);
      sym.group.scale.setScalar(0.84);
      sym.group.rotation.y = 0.26;
      holoRingRef = sym.ring;
      stage.add(sym.group);

      const post = createMarkerPost();
      post.position.set(0.24, 0, -0.92);
      post.scale.setScalar(0.86);
      post.rotation.y = -0.14;
      stage.add(post);

      const brush = createMossBrushBlock();
      brush.position.set(-0.18, 0, 0.94);
      brush.scale.setScalar(0.86);
      brush.rotation.y = 0.42;
      stage.add(brush);

      const pole = createLanternPole(darkRef.current);
      pole.group.position.set(1.36, 0, 0.24);
      pole.group.scale.setScalar(0.84);
      flickerLanterns.push(pole.glowMat);
      stage.add(pole.group);
    } else if (kind === 'trailkit') {
      const rack = createToolbeltRack();
      rack.position.set(-1.26, 0, -0.58);
      rack.scale.setScalar(0.84);
      rack.rotation.y = 0.28;
      stage.add(rack);

      const saw = createTimberSawHorse();
      saw.position.set(0.36, 0, -0.96);
      saw.scale.setScalar(0.84);
      saw.rotation.y = -0.18;
      stage.add(saw);

      const lectern = createDepositLectern();
      lectern.position.set(1.28, 0, 0.62);
      lectern.scale.setScalar(0.84);
      lectern.rotation.y = -0.3;
      stage.add(lectern);

      const picnic = createPicnicCamp(darkRef.current);
      picnic.group.position.set(-0.72, 0, 0.76);
      picnic.group.scale.setScalar(0.82);
      picnic.group.rotation.y = 0.18;
      flickerLanterns.push(picnic.emberMat);
      stage.add(picnic.group);
    } else if (kind === 'architect') {
      const stoneMat = makeMcMat(mcStoneBrickTex());
      const cobbleMat = makeMcMat(mcCobbleTex());
      const oakMat = makeMcMat(mcOakPlankTex());
      const brassMat = makeMcMat(mcBrassTex());
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x1f3f5b, roughness: 0.7 });

      // Miniature Stone Keep
      const keep = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.5), stoneMat);
      base.position.set(0, 0.5, -0.35);
      base.castShadow = true;
      base.receiveShadow = true;
      keep.add(base);

      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.12), blueMat);
      arch.position.set(0, 0.28, 0.37);
      keep.add(arch);

      const corners = [
        [-0.7, -1.05],
        [0.7, -1.05],
        [-0.7, 0.35],
        [0.7, 0.35],
      ];
      corners.forEach(([cx, cz]) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 0.42), cobbleMat);
        tower.position.set(cx, 0.775, cz);
        tower.castShadow = true;
        keep.add(tower);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.48), stoneMat);
        cap.position.set(cx, 1.6, cz);
        keep.add(cap);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), brassMat);
        trim.position.set(cx, 1.48, cz);
        keep.add(trim);
      });
      stage.add(keep);

      // Drafting table & Supply Depot side by side in foreground
      const table = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.56), oakMat);
      table.position.set(-0.62, 0.23, 0.92);
      table.castShadow = true;
      stage.add(table);
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.42), blueMat);
      sheet.position.set(-0.62, 0.48, 0.92);
      stage.add(sheet);

      const depot = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.52), cobbleMat);
      depot.position.set(0.68, 0.22, 0.92);
      depot.castShadow = true;
      stage.add(depot);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), brassMat);
      band.position.set(0.68, 0.32, 0.92);
      stage.add(band);

      const keepLantern = createLanternHead(darkRef.current, 0.85);
      keepLantern.group.position.set(0, 1.0, -0.35);
      flickerLanterns.push(keepLantern.glassMat);
      stage.add(keepLantern.group);
    } else if (kind === 'workforce') {
      const makeTex = (id: string) => {
        const tex = new THREE.CanvasTexture(renderWorkforceTextureCanvas(id));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        disposables.push(tex);
        return tex;
      };

      const stoneMat = makeMcMat(mcStoneBrickTex(41), { roughness: 0.9 });
      const cobbleMat = makeMcMat(mcCobbleTex(43), { roughness: 0.92 });
      const darkOakMat = makeMcMat(mcDarkOakTex(47), { roughness: 0.88 });
      const oakMat = makeMcMat(mcOakPlankTex(49), { roughness: 0.86 });
      const brassMat = makeMcMat(mcBrassTex(51), { roughness: 0.3, metalness: 0.78 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, roughness: 0.28, metalness: 0.8 });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.42, metalness: 0.65 });
      const creamMat = makeMcMat(mcWoolTex(61), { roughness: 0.9 });

      // Two-stepped stone guild plaza plinth sitting flush on y = 0
      const plinthOuter = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.12, 2.55), cobbleMat);
      plinthOuter.position.set(0, 0.06, 0.08);
      plinthOuter.receiveShadow = true;
      stage.add(plinthOuter);

      const plinthInner = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 2.25), stoneMat);
      plinthInner.position.set(0, 0.16, 0.08);
      plinthInner.receiveShadow = true;
      stage.add(plinthInner);

      // Subtle meadow poppies framing the stone plaza corners
      const flowerSpots: Array<[number, number]> = [
        [-1.48, 0.96],
        [1.46, 0.88],
        [-1.44, -0.78],
      ];
      flowerSpots.forEach(([fx, fz]) => {
        const poppy = createVoxelPoppy();
        poppy.position.set(fx, 0, fz);
        stage.add(poppy);
      });

      // Four real pixel-textured Village Workforce workstations (top + side from actual mod textures!)
      const stations: Array<{
        x: number;
        z: number;
        topId: string;
        sideId: string;
        metal: 'iron' | 'brass';
        prop: 'pick' | 'emerald' | 'honey' | 'codex';
      }> = [
        { x: -0.68, z: -0.52, topId: 'ws_quarry_bench_top', sideId: 'ws_quarry_bench_side', metal: 'iron', prop: 'pick' },
        { x: 0.68, z: -0.52, topId: 'ws_ledger_chest_top', sideId: 'ws_ledger_chest_side', metal: 'brass', prop: 'emerald' },
        { x: -0.68, z: 0.68, topId: 'ws_apiary_rack_top', sideId: 'ws_apiary_rack_side', metal: 'brass', prop: 'honey' },
        { x: 0.68, z: 0.68, topId: 'ws_arcane_lectern_top', sideId: 'ws_arcane_lectern_side', metal: 'brass', prop: 'codex' },
      ];

      stations.forEach(({ x, z, topId, sideId, metal, prop }) => {
        const wsGroup = new THREE.Group();
        wsGroup.position.set(x, 0.2, z);

        const sideMat = makeMcMat(makeTex(sideId), { roughness: 0.84 });
        const topMat = makeMcMat(makeTex(topId), { roughness: 0.72 });
        const bottomMat = darkOakMat;

        // Multi-face Minecraft block (right, left, top, bottom, front, back)
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.64, 0.68),
          [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat],
        );
        block.position.y = 0.32;
        block.castShadow = true;
        block.receiveShadow = true;
        wsGroup.add(block);

        // Dark-oak corner feet / plinth lip for silhouette depth
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.06, 0.71), darkOakMat);
        foot.position.y = 0.03;
        foot.castShadow = true;
        wsGroup.add(foot);

        // Sleek low-profile riveted corner studs matching each workstation's metal
        const capMat = metal === 'iron' ? ironMat : brassMat;
        const rivetCoords: Array<[number, number]> = [
          [-0.315, -0.315],
          [0.315, -0.315],
          [-0.315, 0.315],
          [0.315, 0.315],
        ];
        rivetCoords.forEach(([rx, rz]) => {
          const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.06), capMat);
          rivet.position.set(rx, 0.64, rz);
          wsGroup.add(rivet);
        });

        // Distinct multi-part miniature 3D prop on top of each workstation
        if (prop === 'pick') {
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.34), oakMat);
          handle.position.set(0.01, 0.663, 0.03);
          handle.rotation.y = 0.55;
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.065), steelMat);
          head.position.set(-0.075, 0.668, -0.1);
          head.rotation.y = 0.55;
          const ore = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.1), cobbleMat);
          ore.position.set(0.16, 0.68, 0.14);
          wsGroup.add(handle, head, ore);
        } else if (prop === 'emerald') {
          const emMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.22, metalness: 0.18 });
          const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.1), emMat);
          bar1.position.set(-0.1, 0.69, 0.05);
          const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.09), brassMat);
          bar2.position.set(0.1, 0.675, -0.05);
          const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.07), creamMat);
          scroll.position.set(0.02, 0.66, 0.15);
          scroll.rotation.y = -0.22;
          wsGroup.add(bar1, bar2, scroll);
        } else if (prop === 'honey') {
          const jarMat = new THREE.MeshStandardMaterial({ color: 0xd98a16, roughness: 0.2, metalness: 0.06 });
          const jar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.16), jarMat);
          jar.position.set(-0.04, 0.735, 0.01);
          const label = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.065, 0.168), creamMat);
          label.position.set(-0.04, 0.725, 0.01);
          const lid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.18), darkOakMat);
          lid.position.set(-0.04, 0.848, 0.01);
          const comb = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.07, 0.12),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }),
          );
          comb.position.set(0.14, 0.675, 0.11);
          comb.rotation.y = 0.35;
          wsGroup.add(jar, label, lid, comb);
        } else {
          const crystalMat = new THREE.MeshStandardMaterial({
            color: 0xa855f7,
            emissive: 0x6b21a8,
            emissiveIntensity: 0.52,
            roughness: 0.18,
          });
          const cover = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.24), darkOakMat);
          cover.position.set(0, 0.665, 0);
          cover.rotation.x = -0.14;
          const pages = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.035, 0.2), creamMat);
          pages.position.set(0, 0.688, 0);
          pages.rotation.x = -0.14;
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), crystalMat);
          gem.position.set(0, 0.83, -0.02);
          wsGroup.add(cover, pages, gem);
        }

        stage.add(wsGroup);
      });

      // Central Guild Monument: stone pedestal + timber post + textured navy/gold guild crest banner + flush lantern head
      const centerBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), stoneMat);
      centerBase.position.set(0, 0.3, 0.06);
      centerBase.castShadow = true;
      stage.add(centerBase);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.38, 0.2), darkOakMat);
      post.position.set(0, 1.09, 0.06);
      post.castShadow = true;
      stage.add(post);

      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.1), brassMat);
      crossbar.position.set(0, 1.54, 0.16);
      stage.add(crossbar);

      const bannerTex = makeTex('icon');
      const bannerCloth = makeMcMat(bannerTex, { roughness: 0.72 });
      const bannerBack = makeMcMat(mcFabricTex('#182a42', '#0f1c2e', '#243c5c', 77), { roughness: 0.84 });
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.6, 0.06),
        [bannerBack, bannerBack, bannerBack, bannerBack, bannerCloth, bannerBack],
      );
      banner.position.set(0, 1.21, 0.18);
      banner.castShadow = true;
      stage.add(banner);

      const capPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), stoneMat);
      capPlate.position.set(0, 1.82, 0.06);
      stage.add(capPlate);

      const guildLantern = createLanternHead(darkRef.current, 0.88);
      guildLantern.group.position.set(0, 1.86, 0.06);
      flickerLanterns.push(guildLantern.glassMat);
      stage.add(guildLantern.group);
    } else if (kind === 'relations') {
      const loadPngTex = (url: string, fallbackHex: string | null = '#8c6a43', size = 32) => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx && fallbackHex) {
          ctx.fillStyle = fallbackHex;
          ctx.fillRect(0, 0, size, size);
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        disposables.push(tex);
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (disposed || !ctx) return;
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, size, size);
          ctx.drawImage(img, 0, 0, size, size);
          tex.needsUpdate = true;
          renderer.render(scene, camera);
        };
        img.src = url;
        return tex;
      };

      const maleBaseCanvas = createMaleVillagerTextureCanvas();
      const loadCompSkinTex = (url: string) => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(maleBaseCanvas, 0, 0, size, size);
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        disposables.push(tex);
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (disposed || !ctx) return;
          drawCompositedVillagerOverlay(ctx, img, maleBaseCanvas, size);
          tex.needsUpdate = true;
          renderer.render(scene, camera);
        };
        img.src = url;
        return tex;
      };

      const stoneMat = makeMcMat(mcStoneBrickTex(101), { roughness: 0.9 });
      const cobbleMat = makeMcMat(mcCobbleTex(103), { roughness: 0.92 });
      const darkOakMat = makeMcMat(mcDarkOakTex(107), { roughness: 0.88 });
      const oakMat = makeMcMat(mcOakPlankTex(109), { roughness: 0.86 });
      const brassMat = makeMcMat(mcBrassTex(113), { roughness: 0.25, metalness: 0.82 });
      const creamMat = makeMcMat(mcWoolTex(127), { roughness: 0.92 });
      const roseMat = new THREE.MeshStandardMaterial({ color: 0xb93753, roughness: 0.72 });

      // Wide stepped stone courtyard plinth with generous breathing room
      const outer = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.12, 3.0), cobbleMat);
      outer.position.set(0, 0.06, 0.05);
      outer.receiveShadow = true;
      stage.add(outer);

      const inner = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 2.65), stoneMat);
      inner.position.set(0, 0.16, 0.05);
      inner.receiveShadow = true;
      stage.add(inner);

      // Altar Stand (center-back, fully unobstructed from the couple)
      const altarTop = makeMcMat(loadPngTex('/assets/relations/textures/block/altar_stand_top.png'), { roughness: 0.65 });
      const altarSide = makeMcMat(loadPngTex('/assets/relations/textures/block/altar_stand_side.png'), { roughness: 0.82 });
      const altar = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.72, 0.56),
        [altarSide, altarSide, altarTop, darkOakMat, altarSide, altarSide],
      );
      altar.position.set(0, 0.56, -0.34);
      altar.castShadow = true;
      altar.receiveShadow = true;
      stage.add(altar);

      // Compact floating gold wedding ring & ruby gem cleanly below Officiant's face
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.032, 8, 18), brassMat);
      ring.position.set(0, 1.07, -0.34);
      ring.rotation.y = 0.35;
      ring.castShadow = true;
      stage.add(ring);
      const heartGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.052, 0),
        new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.5, roughness: 0.2 }),
      );
      heartGem.position.set(0, 1.22, -0.34);
      stage.add(heartGem);

      // Framed real mod icon crest stand (back-left corner, symmetric to altar lantern)
      const crestPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 0.12), darkOakMat);
      crestPost.position.set(-1.22, 0.63, -0.92);
      const crestBack = makeMcMat(mcFabricTex('#4c1c28', '#33121b', '#692737', 131), { roughness: 0.82 });
      const crestFront = makeMcMat(loadPngTex('/assets/relations/icon.png', '#4c1c28', 128), { roughness: 0.65 });
      const crest = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.5, 0.06),
        [crestBack, crestBack, crestBack, crestBack, crestFront, crestBack],
      );
      crest.position.set(-1.22, 1.18, -0.84);
      crest.castShadow = true;
      stage.add(crestPost, crest);

      // Symmetric warm lantern post (back-right corner)
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.15, 0.15), oakMat);
      post.position.set(1.22, 0.77, -0.92);
      post.castShadow = true;
      const altarLantern = createLanternHead(darkRef.current, 0.82);
      altarLantern.group.position.set(1.22, 1.35, -0.92);
      flickerLanterns.push(altarLantern.glassMat);
      stage.add(post, altarLantern.group);

      // Registry Board (outer front-left edge, angled inward)
      const boardTop = makeMcMat(loadPngTex('/assets/relations/textures/block/registry_board_top.png'), { roughness: 0.72 });
      const boardSide = makeMcMat(loadPngTex('/assets/relations/textures/block/registry_board_side.png'), { roughness: 0.84 });
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.58, 0.52),
        [boardSide, boardSide, boardTop, darkOakMat, boardSide, boardSide],
      );
      board.position.set(-1.26, 0.49, 0.56);
      board.rotation.y = 0.22;
      board.castShadow = true;
      board.receiveShadow = true;
      stage.add(board);

      // Nursery Cradle (outer front-right edge, angled inward)
      const cradleMat = makeMcMat(loadPngTex('/assets/relations/textures/block/cradle_wood.png'), { roughness: 0.84 });
      const cradleGroup = new THREE.Group();
      cradleGroup.position.set(1.24, 0.34, 0.62);
      cradleGroup.rotation.y = -0.22;
      const cradleBase = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.28, 0.48), cradleMat);
      cradleBase.castShadow = true;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.36), roseMat);
      blanket.position.set(0.02, 0.16, 0);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.32), creamMat);
      pillow.position.set(-0.18, 0.17, 0);
      cradleGroup.add(cradleBase, blanket, pillow);
      stage.add(cradleGroup);

      // 3D Villager Relations characters with composited base skins (so Mayor keeps full head/eyes/nose!)
      const officiantUrl = '/assets/relations/textures/entity/villager/profession/officiant.png';
      const brideUrl = '/assets/relations/textures/entity/villager/overlay/bride_flower_crown.png';
      const mayorUrl = '/assets/relations/textures/entity/villager/overlay/mayor_sash.png';

      const officiant = buildVillagerModel(
        loadCompSkinTex(officiantUrl),
        loadPngTex(officiantUrl, null, 128),
        false,
      );
      officiant.group.scale.setScalar(0.044);
      officiant.group.position.set(0, 0.2, -0.96);

      const bride = buildVillagerModel(
        loadCompSkinTex(brideUrl),
        loadPngTex(brideUrl, null, 128),
        false,
      );
      bride.group.scale.setScalar(0.041);
      bride.group.position.set(-0.46, 0.2, 0.68);
      bride.group.rotation.y = 0.2;
      npcHeadRef = bride.head;

      const mayor = buildVillagerModel(
        loadCompSkinTex(mayorUrl),
        loadPngTex(mayorUrl, null, 128),
        false,
      );
      mayor.group.scale.setScalar(0.041);
      mayor.group.position.set(0.46, 0.2, 0.68);
      mayor.group.rotation.y = -0.2;
      npcHead2Ref = mayor.head;

      stage.add(officiant.group, bride.group, mayor.group);

      // Romantic meadow poppies cleanly outside the stone plinth
      ([
        [-2.08, 1.18],
        [2.08, 1.12],
        [-2.02, -0.98],
        [2.02, -0.92],
      ] as Array<[number, number]>).forEach(([fx, fz]) => {
        const poppy = createVoxelPoppy();
        poppy.position.set(fx, 0, fz);
        stage.add(poppy);
      });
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
    let isVisible = false;
    let tickScheduled = false;
    const startMs = performance.now();
    const paceAfterDraw = createAfterDrawPacer(
      renderer,
      () => disposed,
      (id) => {
        frameId = id;
      },
      isSoftwareGl ? 850 : 120,
    );

    const scheduleNext = () => {
      if (disposed || !isVisible || pausedRef.current || tickScheduled) return;
      tickScheduled = true;
      if (isSoftwareGl) {
        paceAfterDraw(() => {
          tickScheduled = false;
          tick();
        });
      } else {
        frameId = requestAnimationFrame(() => {
          tickScheduled = false;
          tick();
        });
      }
    };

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
      festivalRibbons.forEach((rib, idx) => {
        rib.rotation.y = Math.sin(t * 2.2 + idx * 0.7) * 0.2;
      });
      flickerLanterns.forEach((mat, idx) => {
        const base = darkRef.current ? 1.5 : 0.75;
        mat.emissiveIntensity = base + Math.sin(t * 3.8 + idx * 1.4) * 0.14;
      });
      if (sheepRef) {
        sheepRef.position.y = Math.abs(Math.sin(t * 1.8)) * 0.05;
      }
      if (npcHeadRef) {
        npcHeadRef.rotation.y = Math.sin(t * 0.85) * 0.18;
      }
      if (npcHead2Ref) {
        npcHead2Ref.rotation.y = Math.sin(t * 0.72 + 1.2) * 0.16;
      }
      if (holoRingRef) {
        holoRingRef.rotation.y = t * 0.9;
      }
      steamPuffs.forEach((puff, idx) => {
        const phase = (t * 0.55 + idx * 0.34) % 1;
        puff.position.y = 1.06 + phase * 0.76;
        puff.scale.setScalar(0.75 + phase * 0.52);
      });
      if (rainRef) {
        const attr = rainRef.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) - (isSoftwareGl ? 0.09 : 0.04);
          if (y < 0.08) y = 2.35;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
      scheduleNext();
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible && !pausedRef.current) {
          scheduleNext();
        }
      },
      { rootMargin: '80px', threshold: 0.01 },
    );
    io.observe(container);

    resumeTickRef.current = () => {
      if (isVisible && !pausedRef.current) {
        scheduleNext();
      }
    };
    renderOnceRef.current = () => {
      if (!disposed) renderer.render(scene, camera);
    };

    // Always render initial frame so cards are never blank even if initially below the fold
    tick();

    return () => {
      disposed = true;
      resumeTickRef.current = null;
      renderOnceRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      io.disconnect();
      ro.disconnect();
      leaderRef?.dispose();
      builderRef?.dispose();
      if (rainRef) {
        rainRef.geometry.dispose();
        (rainRef.material as THREE.Material).dispose();
      }
      disposeObjectTree(stage);
      disposables.forEach((tx) => tx.dispose());
      envRT.dispose();
      renderer.dispose();
      lightRefsRef.current = null;
    };
  }, [nearViewport, kind, renderStrategy, skinPalette, customTextureUrl, customBabyMaleUrl, customBabyFemaleUrl, customSkinUrl, customSecondarySkinUrl]);

  useEffect(() => {
    if (!paused) {
      resumeTickRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    if (lightRefsRef.current) {
      applyGoldenHourMood(lightRefsRef.current, darkMode);
      renderOnceRef.current?.();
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
