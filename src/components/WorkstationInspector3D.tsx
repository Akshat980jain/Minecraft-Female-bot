import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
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
import { disposeObjectTree } from '../three/minecraftModels';
import {
  applyGoldenHourMood,
  createAfterDrawPacer,
  createGoldenHourLighting,
  detectSoftwareGl,
  getGoldenHourPalette,
  type GoldenHourLightRefs,
} from '../three/goldenHourRig';

export type ExpansionPropId =
  | 'charter_lectern'
  | 'oak_table'
  | 'festival_pole'
  | 'house_signpost'
  | 'feed_trough'
  | 'surveyors_post'
  | 'road_lantern'
  | 'directional_signpost'
  | 'umbrella'
  | 'guard_post'
  | 'training_dummy'
  | 'hearth_kettle'
  | 'notice_board';

interface PropSpec {
  id: ExpansionPropId;
  name: string;
  blockId: string;
  role: string;
  recipePattern: string[];
  recipeLegend: Array<{ sym: string; label: string }>;
  resultCount: number;
  scale?: number;
  targetY?: number;
  camDist?: number;
}

const CHARTER_PROPS: PropSpec[] = [
  {
    id: 'charter_lectern',
    name: 'Charter Lectern',
    blockId: 'villagecharter:charter_lectern',
    role: 'Town Hall centerpiece; right-click to inspect live tier, population, claimed beds, jobs, and territory radius.',
    recipePattern: ['GBG', ' L ', 'PPP'],
    recipeLegend: [
      { sym: 'G', label: 'Gold Ingot' },
      { sym: 'B', label: 'Book' },
      { sym: 'L', label: 'Lectern' },
      { sym: 'P', label: 'Dark Oak Planks' },
    ],
    resultCount: 1,
    targetY: 0.72,
    camDist: 3.1,
  },
  {
    id: 'oak_table',
    name: 'Oak Hall Table',
    blockId: 'villagecharter:oak_table',
    role: 'Decorative town hall table with embroidered linen runner, brass lantern, rolled scroll, and claim key.',
    recipePattern: ['PPP', 'S S', '   '],
    recipeLegend: [
      { sym: 'P', label: 'Oak Planks' },
      { sym: 'S', label: 'Stick' },
    ],
    resultCount: 1,
    targetY: 0.56,
    camDist: 3.2,
  },
  {
    id: 'festival_pole',
    name: 'Festival Pole',
    blockId: 'villagecharter:festival_pole',
    role: 'Centers scheduled Festival & Market Days with swaying bunting ribbons, sparkles, and dusk fireworks.',
    recipePattern: [' R ', ' F ', ' F '],
    recipeLegend: [
      { sym: 'R', label: 'Red Wool' },
      { sym: 'F', label: 'Oak Fence' },
    ],
    resultCount: 2,
    targetY: 1.15,
    camDist: 4.1,
  },
  {
    id: 'house_signpost',
    name: 'House Signpost',
    blockId: 'villagecharter:house_signpost',
    role: 'Marks claimed family doors with custom household nameplates paired with the Claim Key.',
    recipePattern: [' P ', ' S ', ' S '],
    recipeLegend: [
      { sym: 'P', label: 'Oak Sign' },
      { sym: 'S', label: 'Stick' },
    ],
    resultCount: 2,
    targetY: 0.85,
    camDist: 3.1,
  },
];

const WORLD_PROPS: PropSpec[] = [
  {
    id: 'feed_trough',
    name: 'Feed Trough',
    blockId: 'villageworld:feed_trough',
    role: 'Job-site workstation that turns an unemployed villager into a Barnkeeper who calms and herds farm animals.',
    recipePattern: ['PWP', 'PPP', '   '],
    recipeLegend: [
      { sym: 'P', label: 'Oak Planks' },
      { sym: 'W', label: 'Wheat' },
    ],
    resultCount: 1,
    targetY: 0.68,
    camDist: 4.15,
  },
  {
    id: 'surveyors_post',
    name: "Surveyor's Post",
    blockId: 'villageworld:surveyors_post',
    role: 'Right-click to upgrade nearby dirt paths to cobblestone roads, bridge shallow water, and place street lanterns.',
    recipePattern: [' C ', ' P ', ' S '],
    recipeLegend: [
      { sym: 'C', label: 'Compass' },
      { sym: 'P', label: 'Oak Planks' },
      { sym: 'S', label: 'Cobblestone' },
    ],
    resultCount: 1,
    targetY: 0.78,
    camDist: 3.1,
  },
  {
    id: 'road_lantern',
    name: 'Road Lantern',
    blockId: 'villageworld:road_lantern',
    role: 'Warm village street lamp (light level 15) placed automatically along upgraded roads or crafted by hand.',
    recipePattern: [' I ', ' L ', ' S '],
    recipeLegend: [
      { sym: 'I', label: 'Iron Nugget' },
      { sym: 'L', label: 'Lantern' },
      { sym: 'S', label: 'Oak Fence' },
    ],
    resultCount: 2,
    targetY: 1.05,
    camDist: 3.7,
  },
  {
    id: 'directional_signpost',
    name: 'Directional Signpost',
    blockId: 'villageworld:directional_signpost',
    role: 'Carved wooden trail signpost pointing travelers toward nearby villages, bridges, and pastures.',
    recipePattern: ['PS ', ' S ', ' S '],
    recipeLegend: [
      { sym: 'P', label: 'Oak Sign' },
      { sym: 'S', label: 'Stick' },
    ],
    resultCount: 2,
    targetY: 0.88,
    camDist: 3.2,
  },
  {
    id: 'umbrella',
    name: 'Storm Umbrella',
    blockId: 'villageworld:umbrella',
    role: 'Right-click during rain or thunderstorms for weather shelter, brisk movement, and raindrop deflection.',
    recipePattern: ['RRR', ' S ', ' S '],
    recipeLegend: [
      { sym: 'R', label: 'Red Wool' },
      { sym: 'S', label: 'Stick' },
    ],
    resultCount: 1,
    targetY: 0.72,
    camDist: 3.55,
  },
];

const WATCH_PROPS: PropSpec[] = [
  {
    id: 'guard_post',
    name: 'Guard Post',
    blockId: 'villagewatch:guard_post',
    role: 'Job-site workstation that turns an unemployed villager into a Watch Captain who patrols lanterns and rallies defenders.',
    recipePattern: ['ISI', 'PLP', 'CCC'],
    recipeLegend: [
      { sym: 'I', label: 'Iron Ingot' },
      { sym: 'S', label: 'Shield' },
      { sym: 'P', label: 'Oak Planks' },
      { sym: 'L', label: 'Lantern' },
      { sym: 'C', label: 'Cobblestone' },
    ],
    resultCount: 1,
    targetY: 0.92,
    camDist: 4.1,
  },
  {
    id: 'training_dummy',
    name: 'Training Dummy',
    blockId: 'villagewatch:training_dummy',
    role: 'Burlap sparring stand with iron practice helm where Watch Captains drill at morning shift.',
    recipePattern: [' H ', 'SHS', ' P '],
    recipeLegend: [
      { sym: 'H', label: 'Hay Block' },
      { sym: 'S', label: 'Stick' },
      { sym: 'P', label: 'Oak Planks' },
    ],
    resultCount: 1,
    targetY: 0.88,
    camDist: 3.9,
  },
  {
    id: 'hearth_kettle',
    name: 'Hearth Kettle',
    blockId: 'villagewatch:hearth_kettle',
    role: 'Job-site workstation turning a villager into a Tavern Innkeeper who gathers neighbors and shares warm stew buffs.',
    recipePattern: ['I I', 'ICI', ' F '],
    recipeLegend: [
      { sym: 'I', label: 'Iron Ingot' },
      { sym: 'C', label: 'Cauldron' },
      { sym: 'F', label: 'Campfire' },
    ],
    resultCount: 1,
    targetY: 0.96,
    camDist: 4.35,
  },
  {
    id: 'notice_board',
    name: 'Notice Board',
    blockId: 'villagewatch:notice_board',
    role: 'Covered village bulletin board displaying active guard shift times, bounty notices, and Hearth Stew specials.',
    recipePattern: ['PPP', 'S S', ' S '],
    recipeLegend: [
      { sym: 'P', label: 'Paper' },
      { sym: 'S', label: 'Oak Planks' },
    ],
    resultCount: 1,
    targetY: 0.84,
    camDist: 3.8,
  },
];

function buildProp(
  id: ExpansionPropId,
  isDark: boolean,
): { group: THREE.Group; ribbons: THREE.Group[]; steamPuffs: THREE.Mesh[]; lanternMat?: THREE.MeshStandardMaterial } {
  switch (id) {
    case 'charter_lectern':
      return { group: createCharterLectern(), ribbons: [], steamPuffs: [] };
    case 'oak_table': {
      const r = createOakHallTable(isDark);
      return { group: r.group, ribbons: [], steamPuffs: [], lanternMat: r.lanternMat };
    }
    case 'festival_pole': {
      const r = createFestivalPole();
      return { group: r.group, ribbons: r.ribbons, steamPuffs: [] };
    }
    case 'house_signpost':
      return { group: createHouseSignpost(), ribbons: [], steamPuffs: [] };
    case 'feed_trough':
      return { group: createFeedTrough(), ribbons: [], steamPuffs: [] };
    case 'surveyors_post': {
      const r = createSurveyorsPost(isDark);
      return { group: r.group, ribbons: [], steamPuffs: [], lanternMat: r.lanternMat };
    }
    case 'road_lantern': {
      const r = createRoadLantern(isDark);
      return { group: r.group, ribbons: [], steamPuffs: [], lanternMat: r.lanternMat };
    }
    case 'directional_signpost':
      return { group: createDirectionalSignpost(), ribbons: [], steamPuffs: [] };
    case 'umbrella':
      return { group: createStormUmbrella(), ribbons: [], steamPuffs: [] };
    case 'guard_post': {
      const r = createGuardPost(isDark);
      return { group: r.group, ribbons: [], steamPuffs: [], lanternMat: r.lanternMat };
    }
    case 'training_dummy':
      return { group: createTrainingDummy(), ribbons: [], steamPuffs: [] };
    case 'hearth_kettle': {
      const r = createHearthKettle(isDark);
      return { group: r.group, ribbons: [], steamPuffs: r.steamPuffs, lanternMat: r.emberMat };
    }
    case 'notice_board':
      return { group: createNoticeBoard(), ribbons: [], steamPuffs: [] };
  }
}

export function WorkstationInspector3D({
  mod,
  modId,
  accentHex,
  darkMode = false,
}: {
  mod: 'charter' | 'world' | 'watch';
  modId: string;
  accentHex: string;
  darkMode?: boolean;
}) {
  const props = mod === 'charter' ? CHARTER_PROPS : mod === 'world' ? WORLD_PROPS : WATCH_PROPS;
  const [activeId, setActiveId] = useState<ExpansionPropId>(props[0].id);
  const spec = props.find((p) => p.id === activeId) ?? props[0];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lightRefsRef = useRef<GoldenHourLightRefs | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const darkRef = useRef(darkMode);
  darkRef.current = darkMode;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const width = el.clientWidth || 520;
    const height = el.clientHeight || 360;
    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pInit = getGoldenHourPalette(darkRef.current);
    scene.background = new THREE.Color(pInit.skyHex);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const lightRefs = createGoldenHourLighting(scene, renderer, {
      darkMode: darkRef.current,
      isSoftwareGl,
      shadowBounds: 4,
      keyPosition: [5, 8, 6],
      rimPosition: [-5, 4, -5],
      fogNear: 12,
      fogFar: 28,
    });
    lightRefsRef.current = lightRefs;

    const targetY = spec.targetY ?? 0.65;
    const camDist = spec.camDist ?? 3.2;
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
    camera.position.set(camDist * 0.68, targetY + camDist * 0.36, camDist * 0.85);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, targetY, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 1.8;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.1;
    controls.update();
    controlsRef.current = controls;

    // Ground turntable disc
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.55, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0x8e938a, roughness: 0.92 }),
    );
    base.position.y = -0.07;
    base.receiveShadow = true;
    scene.add(base);

    const { group: propGroup, ribbons, steamPuffs, lanternMat } = buildProp(spec.id, darkRef.current);
    if (spec.scale) propGroup.scale.setScalar(spec.scale);
    scene.add(propGroup);
    if (lanternMat) {
      lightRefs.lanternMats = [lanternMat];
    }

    const ro = new ResizeObserver(() => {
      const nw = el.clientWidth || 520;
      const nh = el.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(el);

    let disposed = false;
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
      ribbons.forEach((rib, idx) => {
        rib.rotation.y = Math.sin(t * 2.2 + idx * 0.65) * 0.22;
      });
      if (lanternMat) {
        const baseGlow = darkRef.current ? 1.55 : 0.78;
        lanternMat.emissiveIntensity = baseGlow + Math.sin(t * 3.6) * 0.14;
      }
      steamPuffs.forEach((puff, idx) => {
        const phase = (t * 0.55 + idx * 0.34) % 1;
        puff.position.y = 1.06 + phase * 0.78;
        puff.scale.setScalar(0.75 + phase * 0.55);
      });
      controls.update();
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
      controls.dispose();
      disposeObjectTree(propGroup);
      disposeObjectTree(base);
      envRT.dispose();
      renderer.dispose();
      lightRefsRef.current = null;
      controlsRef.current = null;
      cameraRef.current = null;
    };
  }, [spec.id, spec.scale, spec.targetY, spec.camDist]);

  useEffect(() => {
    if (lightRefsRef.current) {
      applyGoldenHourMood(lightRefsRef.current, darkMode);
    }
  }, [darkMode]);

  const handleResetView = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    const targetY = spec.targetY ?? 0.65;
    const camDist = spec.camDist ?? 3.2;
    cameraRef.current.position.set(camDist * 0.68, targetY + camDist * 0.36, camDist * 0.85);
    controlsRef.current.target.set(0, targetY, 0);
    controlsRef.current.update();
  };

  const legendMap = new Map(spec.recipeLegend.map((item) => [item.sym, item.label]));

  return (
    <section className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 space-y-5">
      <div className="flex flex-wrap gap-2">
        {props.map((item) => {
          const active = item.id === spec.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'text-white border-transparent'
                  : 'border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted'
              }`}
              style={active ? { backgroundColor: accentHex } : undefined}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-morning-border dark:border-dusk-border min-h-[340px] bg-[#ece3cf] dark:bg-[#191f28]">
          <div ref={containerRef} className="w-full h-[360px]" aria-label={`3D preview of ${spec.name}`} />
          <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-morning-surface/85 dark:bg-dusk-surface/85 border border-morning-border/70 dark:border-dusk-border/70 font-mono text-[10.5px] text-morning-ink dark:text-dusk-ink">
            Drag to rotate · Scroll to zoom
          </div>
          <button
            type="button"
            onClick={handleResetView}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-morning-surface/90 dark:bg-dusk-surface/90 border border-morning-border dark:border-dusk-border text-[11px] font-semibold text-morning-ink dark:text-dusk-ink hover:bg-morning-muted dark:hover:bg-dusk-muted cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset View
          </button>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="font-mono text-[11px] text-morning-sub dark:text-dusk-sub">
              {spec.blockId.replace(/^(villagecharter|villageworld|villagewatch):/, `${modId}:`)}
            </div>
            <h3 className="text-lg font-bold text-morning-ink dark:text-dusk-ink">{spec.name}</h3>
            <p className="text-sm leading-relaxed text-morning-sub dark:text-dusk-sub">{spec.role}</p>
          </div>

          <div className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-canvas dark:bg-dusk-canvas p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-morning-ink dark:text-dusk-ink">Crafting Recipe</span>
              <span className="font-mono text-[11px] text-morning-sub dark:text-dusk-sub">
                Output ×{spec.resultCount}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 max-w-[196px]">
              {spec.recipePattern.flatMap((row, rIdx) =>
                row.padEnd(3, ' ').slice(0, 3).split('').map((cell, cIdx) => {
                  const trimmed = cell.trim();
                  const label = trimmed ? legendMap.get(trimmed) ?? trimmed : '';
                  return (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      title={label || 'Empty slot'}
                      className={`h-14 rounded-lg border flex items-center justify-center text-center px-1 font-mono text-[11px] ${
                        trimmed
                          ? 'border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface font-bold text-morning-ink dark:text-dusk-ink'
                          : 'border-dashed border-morning-border/70 dark:border-dusk-border/70 bg-transparent text-morning-sub/40'
                      }`}
                    >
                      {trimmed || '·'}
                    </div>
                  );
                }),
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {spec.recipeLegend.map((item) => (
                <span
                  key={item.sym}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface text-[11px]"
                >
                  <span className="font-mono font-bold" style={{ color: accentHex }}>
                    {item.sym}
                  </span>
                  <span className="text-morning-sub dark:text-dusk-sub">{item.label}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
