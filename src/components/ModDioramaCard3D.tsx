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
  }, [kind, renderStrategy, skinPalette, customTextureUrl, customBabyMaleUrl, customBabyFemaleUrl, customSkinUrl, customSecondarySkinUrl]);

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
