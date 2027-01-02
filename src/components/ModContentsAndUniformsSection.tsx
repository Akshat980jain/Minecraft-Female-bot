import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Hammer, Layers, Shield, Sparkles, Users } from 'lucide-react';
import type { BuilderSubTab, StudioTab } from '../types/mod';
import type { GuideChapterId } from '../types/modGuide';
import { SPECIALIST_SPECS, WORKFORCE_GUILDS, type WorkforceGuild } from '../types/workforceMod';
import { MOD_GUIDE_RECIPES } from '../data/modGuideRecipes';
import { renderWorkforceTextureCanvas } from '../utils/workforceTextures';
import { renderArchitectTextureCanvas } from '../utils/grandArchitectTextures';
import { renderExpansionTextureCanvas } from '../utils/expansionTextures';
import { renderToolkitTextureCanvas } from '../utils/toolkitTextures';
import { renderWorkstationTextureCanvas } from '../builder/modgen/workstationTextures';
import { BUILDER_SKIN_URL, LEADER_SKIN_URL } from '../builder/three/mcSkin';
import { BABY_FEMALE_TEXTURE_URL, BABY_MALE_TEXTURE_URL, FEMALE_BASE_TEXTURE_URL } from '../utils/planData';
import { createMaleVillagerTextureCanvas } from '../utils/proceduralTextures';
import { BIOME_VARIANT_SPECS, paintBiomeVillagerOverlay, type BiomeVariantSpec } from '../utils/biomeVariants';
import { GOLEM_ORES, type GolemOreSpec } from '../utils/golemVariants';
import { buildCommandBatonRgba, GOLEM_JOB_ROLES } from '../utils/golemAlloysAndJobs';
import { createGolemSpawnEggCanvas } from '../utils/golemSpawnEggs';

interface ModContentsAndUniformsSectionProps {
  onNavigate: (tab: StudioTab, focusFile?: string) => void;
  onOpenBuilder: (
    subTab?: BuilderSubTab,
    options?: { blueprintId?: string; openZip?: 'preview' | 'build' },
  ) => void;
  onOpenGuideBook?: (chapterId?: GuideChapterId) => void;
  customTextureUrl: string | null;
  customBabyMaleUrl: string | null;
  customBabyFemaleUrl: string | null;
  customHeraldSkinUrl: string | null;
  customBarnkeeperSkinUrl: string | null;
  customCaptainSkinUrl: string | null;
  customInnkeeperSkinUrl: string | null;
}

type RosterTabId = 'workforce' | 'civic' | 'biomes' | 'golems' | 'matrix';

let cachedMaleBase: HTMLCanvasElement | null = null;
function getMaleBase(): HTMLCanvasElement {
  if (!cachedMaleBase && typeof document !== 'undefined') {
    cachedMaleBase = createMaleVillagerTextureCanvas();
  }
  return cachedMaleBase!;
}

/**
 * Draws a crisp front-facing pixel portrait onto a 64x128 (16x32 @ 4x) canvas
 * from either a 64x64 Villager UV sheet or a 64x64 Player skin UV sheet.
 */
function renderFrontPortraitToCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    uvLayout: 'villager' | 'player';
    baseSource: CanvasImageSource | null;
    overlaySource?: CanvasImageSource | null;
    extraCoat?: { robeHex: string; trimHex: string; hatHex?: string };
    hatBrimColor?: string;
    specialistId?: string;
    biomeId?: string;
    isBaby?: boolean;
  },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const scale = 4; // 16x32 -> 64x128
  const sheet = document.createElement('canvas');
  sheet.width = 64;
  sheet.height = 64;
  const sCtx = sheet.getContext('2d');
  if (!sCtx) return;
  sCtx.imageSmoothingEnabled = false;

  if (opts.baseSource) {
    sCtx.drawImage(opts.baseSource, 0, 0, 64, 64);
  }
  if (opts.extraCoat) {
    sCtx.fillStyle = opts.extraCoat.robeHex;
    sCtx.fillRect(0, 38, 28, 21);
    sCtx.fillStyle = opts.extraCoat.trimHex;
    sCtx.fillRect(0, 50, 28, 2);
    sCtx.fillRect(8, 44, 6, 13);
    sCtx.fillStyle = opts.extraCoat.hatHex ?? opts.extraCoat.robeHex;
    sCtx.fillRect(32, 0, 32, 10);
    sCtx.fillStyle = opts.extraCoat.trimHex;
    sCtx.fillRect(32, 9, 32, 2);
  }
  if (opts.overlaySource) {
    sCtx.drawImage(opts.overlaySource, 0, 0, 64, 64);
  }

  const blit = (
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw = sw,
    dh = sh,
  ) => {
    ctx.drawImage(sheet, sx, sy, sw, sh, dx * scale, dy * scale, dw * scale, dh * scale);
  };

  if (opts.uvLayout === 'player') {
    const yOff = opts.isBaby ? 6 : 0;
    // Head + Hat
    blit(8, 8, 8, 8, 4, 2 + yOff);
    blit(40, 8, 8, 8, 4, 2 + yOff);
    // Torso + Jacket
    blit(20, 20, 8, 12, 4, 10 + yOff);
    blit(20, 36, 8, 12, 4, 10 + yOff);
    // Arms + Sleeves
    blit(44, 20, 4, 12, 0, 10 + yOff);
    blit(44, 36, 4, 12, 0, 10 + yOff);
    blit(36, 52, 4, 12, 12, 10 + yOff);
    blit(52, 52, 4, 12, 12, 10 + yOff);
    // Legs + Pants
    blit(4, 20, 4, 12, 4, 22 + yOff, 4, opts.isBaby ? 4 : 9);
    blit(4, 36, 4, 12, 4, 22 + yOff, 4, opts.isBaby ? 4 : 9);
    blit(20, 52, 4, 12, 8, 22 + yOff, 4, opts.isBaby ? 4 : 9);
    blit(4, 52, 4, 12, 8, 22 + yOff, 4, opts.isBaby ? 4 : 9);
    return;
  }

  // Standard 64x64 Villager UV layout
  const yOff = opts.isBaby ? 6 : 0;
  // Legs / Boots peek
  blit(4, 35, 8, 3, 4, opts.isBaby ? 27 : 29);
  // Inner body + outer robe front
  blit(22, 26, 8, 12, 4, 12 + yOff, 8, opts.isBaby ? 11 : 12);
  blit(6, 44, 8, 18, 4, 12 + yOff, 8, opts.isBaby ? 14 : 18);
  // Folded sleeves & clasped forearm bridge
  blit(44, 26, 4, 8, 1, 12 + yOff, 3, 7);
  blit(52, 26, 4, 8, 12, 12 + yOff, 3, 7);
  blit(44, 42, 8, 4, 4, 16 + yOff, 8, 4);
  // Head + Hat layer + protruding Nose
  blit(8, 8, 8, 10, 4, 2 + yOff);
  blit(40, 8, 8, 10, 4, 2 + yOff);
  if (opts.hatBrimColor) {
    ctx.fillStyle = opts.hatBrimColor;
    ctx.fillRect(2 * scale, (3 + yOff) * scale, 12 * scale, 1 * scale);
  }
  if (opts.specialistId) {
    const drawPx = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    };
    switch (opts.specialistId) {
      case 'master_miner':
        drawPx(4, 1, 8, 2, '#eab308');
        drawPx(3, 3, 10, 1, '#ca8a04');
        drawPx(7, 2, 2, 2, '#fef08a');
        break;
      case 'road_engineer':
        drawPx(4, 1, 8, 2, '#f97316');
        drawPx(3, 3, 10, 1, '#c2410c');
        drawPx(4, 2, 8, 1, '#38bdf8');
        break;
      case 'landscape_architect':
        drawPx(2, 3, 12, 1, '#4d7c0f');
        drawPx(4, 1, 8, 2, '#3f6212');
        drawPx(11, 2, 2, 1, '#84cc16');
        break;
      case 'redstone_machinist':
        drawPx(4, 2, 3, 2, '#38bdf8');
        drawPx(9, 2, 3, 2, '#38bdf8');
        drawPx(7, 2, 2, 1, '#d19b2e');
        drawPx(10, 0, 1, 2, '#ef4444');
        break;
      case 'lumberjack':
        drawPx(4, 1, 8, 2, '#b91c1c');
        drawPx(3, 3, 1, 4, '#b91c1c');
        drawPx(12, 3, 1, 4, '#b91c1c');
        drawPx(4, 3, 8, 1, '#d6b48a');
        break;
      case 'master_baker':
        drawPx(3, 0, 10, 3, '#f8fafc');
        drawPx(4, 3, 8, 1, '#e2e8f0');
        break;
      case 'town_banker':
        drawPx(5, 0, 6, 3, '#18181b');
        drawPx(5, 2, 6, 1, '#10b981');
        drawPx(3, 3, 10, 1, '#18181b');
        break;
      case 'herbalist':
        drawPx(2, 3, 12, 1, '#14532d');
        drawPx(5, 1, 6, 2, '#166534');
        drawPx(7, 0, 2, 1, '#14532d');
        break;
      case 'siege_tinker':
        drawPx(7, 0, 2, 3, '#ea580c');
        drawPx(4, 2, 8, 1, '#94a3b8');
        break;
      case 'alchemist':
        drawPx(2, 3, 12, 1, '#312e81');
        drawPx(5, 1, 6, 2, '#4c1d95');
        drawPx(6, 0, 3, 1, '#312e81');
        drawPx(5, 2, 6, 1, '#eab308');
        break;
    }
  }
  if (opts.biomeId) {
    const drawPx = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    };
    switch (opts.biomeId) {
      case 'desert':
        drawPx(2, 3, 12, 1, '#dfd2b5');
        drawPx(4, 1, 8, 2, '#f5eedc');
        drawPx(7, 2, 2, 1, '#06b6d4');
        break;
      case 'jungle':
        drawPx(4, 1, 8, 2, '#3f6212');
        drawPx(3, 0, 3, 2, '#84cc16');
        drawPx(10, 0, 3, 2, '#84cc16');
        break;
      case 'savanna':
        drawPx(4, 1, 8, 2, '#7c2d12');
        drawPx(4, 2, 8, 1, '#eab308');
        drawPx(5, 0, 2, 2, '#f97316');
        break;
      case 'snow':
        drawPx(4, 0, 8, 3, '#475569');
        drawPx(3, 2, 10, 1, '#f8fafc');
        drawPx(3, 3, 1, 5, '#f8fafc');
        drawPx(12, 3, 1, 5, '#f8fafc');
        break;
      case 'swamp':
        drawPx(2, 2, 12, 1, '#16a34a');
        drawPx(3, 3, 10, 1, '#14532d');
        drawPx(9, 0, 3, 2, '#f472b6');
        break;
      case 'taiga':
        drawPx(4, 1, 8, 2, '#991b1b');
        drawPx(6, 0, 4, 1, '#ede7d9');
        drawPx(3, 3, 10, 1, '#ede7d9');
        break;
    }
  }
  blit(26, 2, 2, 4, 7, 9 + yOff);
}

function buildBiomeRecoloredCanvas(biome: BiomeVariantSpec): HTMLCanvasElement {
  const base = getMaleBase();
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0, 64, 64);

  const hexToRgb = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [cr, cg, cb] = hexToRgb(biome.clothColor);
  const [sr, sg, sb] = hexToRgb(biome.skinColor);
  const [br, bg, bb] = hexToRgb(biome.bootColor);

  const img = ctx.getImageData(0, 0, 64, 64);
  const d = img.data;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const i = (y * 64 + x) * 4;
      if (d[i + 3] < 10) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      if (y >= 20 && r > g && g >= b && Math.abs(r - 110) < 42 && Math.abs(g - 78) < 34) {
        const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 100;
        d[i] = Math.min(255, Math.round(cr * lum));
        d[i + 1] = Math.min(255, Math.round(cg * lum));
        d[i + 2] = Math.min(255, Math.round(cb * lum));
      } else if (y >= 50 && y <= 54 && r < 75 && g < 55) {
        d[i] = br;
        d[i + 1] = bg;
        d[i + 2] = bb;
      } else if (y < 18 && x < 32 && r > 130 && g > 85 && g < 170 && b > 60 && b < 150) {
        const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 155;
        d[i] = Math.min(255, Math.round(sr * lum));
        d[i + 1] = Math.min(255, Math.round(sg * lum));
        d[i + 2] = Math.min(255, Math.round(sb * lum));
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const overlay = document.createElement('canvas');
  overlay.width = 64;
  overlay.height = 64;
  paintBiomeVillagerOverlay(overlay.getContext('2d')!, biome);
  ctx.drawImage(overlay, 0, 0, 64, 64);
  return c;
}

function PixelCanvasIcon({
  renderCanvas,
  imageUrl,
  alt,
  className = 'w-10 h-10',
}: {
  renderCanvas?: () => HTMLCanvasElement | null;
  imageUrl?: string;
  alt: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let cancelled = false;
    if (renderCanvas) {
      const src = renderCanvas();
      if (src) {
        ctx.clearRect(0, 0, el.width, el.height);
        ctx.drawImage(src, 0, 0, el.width, el.height);
      }
    }
    if (imageUrl) {
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, el.width, el.height);
        ctx.drawImage(img, 0, 0, el.width, el.height);
      };
      img.src = imageUrl;
    }
    return () => {
      cancelled = true;
    };
  }, [renderCanvas, imageUrl]);

  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      aria-label={alt}
      className={`${className} shrink-0 rounded-md border border-morning-border/70 dark:border-dusk-border/70 bg-morning-bg/70 dark:bg-dusk-bg/70`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

function VillagerPortraitCanvas({
  alt,
  uvLayout = 'villager',
  baseUrl,
  overlayUrl,
  getOverlayCanvas,
  getBaseCanvas,
  extraCoat,
  hatBrimColor,
  specialistId,
  biomeId,
  isBaby,
  className = 'w-14 h-28',
}: {
  alt: string;
  uvLayout?: 'villager' | 'player';
  baseUrl?: string | null;
  overlayUrl?: string | null;
  getOverlayCanvas?: () => HTMLCanvasElement | null;
  getBaseCanvas?: () => HTMLCanvasElement | null;
  extraCoat?: { robeHex: string; trimHex: string; hatHex?: string };
  hatBrimColor?: string;
  specialistId?: string;
  biomeId?: string;
  isBaby?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;

    const loadOptionalImage = (url: string | null | undefined): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!url) return resolve(null);
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

    async function draw() {
      const [loadedBase, loadedOverlay] = await Promise.all([
        loadOptionalImage(baseUrl),
        loadOptionalImage(overlayUrl),
      ]);
      if (cancelled || !ref.current) return;

      const baseSource: CanvasImageSource | null =
        loadedBase ?? (getBaseCanvas ? getBaseCanvas() : uvLayout === 'villager' ? getMaleBase() : null);
      const overlaySource: CanvasImageSource | null =
        loadedOverlay ?? (getOverlayCanvas ? getOverlayCanvas() : null);

      renderFrontPortraitToCanvas(ref.current, {
        uvLayout,
        baseSource,
        overlaySource,
        extraCoat,
        hatBrimColor,
        specialistId,
        biomeId,
        isBaby,
      });
    }

    // Immediate procedural paint first so cards never flash blank while images load
    const immediateBase = getBaseCanvas ? getBaseCanvas() : uvLayout === 'villager' ? getMaleBase() : null;
    const immediateOverlay = getOverlayCanvas ? getOverlayCanvas() : null;
    if (immediateBase || immediateOverlay) {
      renderFrontPortraitToCanvas(el, {
        uvLayout,
        baseSource: immediateBase,
        overlaySource: immediateOverlay,
        extraCoat,
        hatBrimColor,
        specialistId,
        biomeId,
        isBaby,
      });
    }

    void draw();
    return () => {
      cancelled = true;
    };
  }, [uvLayout, baseUrl, overlayUrl, getOverlayCanvas, getBaseCanvas, extraCoat, hatBrimColor, specialistId, biomeId, isBaby]);

  return (
    <canvas
      ref={ref}
      width={64}
      height={128}
      aria-label={alt}
      className={`${className} shrink-0`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

interface CivicVillagerCardSpec {
  id: string;
  name: string;
  modName: string;
  role: string;
  uniformNote: string;
  workstationLabel: string;
  uvLayout: 'villager' | 'player';
  baseUrl?: string | null;
  overlayUrl?: string | null;
  getOverlayCanvas?: () => HTMLCanvasElement | null;
  extraCoat?: { robeHex: string; trimHex: string; hatHex?: string };
  renderStationCanvas?: () => HTMLCanvasElement | null;
  stationUrl?: string;
  isBaby?: boolean;
  onOpenMod: () => void;
  guideChapter: GuideChapterId;
}

interface ModMatrixRow {
  modId: string;
  name: string;
  actors: string;
  blocks: string;
  items: string;
  commandsAndUi: string;
  onOpen: () => void;
  guideChapter: GuideChapterId;
  sprites: Array<{ alt: string; renderCanvas?: () => HTMLCanvasElement | null; imageUrl?: string }>;
}

export function ModContentsAndUniformsSection({
  onNavigate,
  onOpenBuilder,
  onOpenGuideBook,
  customTextureUrl,
  customBabyMaleUrl,
  customBabyFemaleUrl,
  customHeraldSkinUrl,
  customBarnkeeperSkinUrl,
  customCaptainSkinUrl,
  customInnkeeperSkinUrl,
}: ModContentsAndUniformsSectionProps) {
  const [activeTab, setActiveTab] = useState<RosterTabId>('workforce');
  const [guildFilter, setGuildFilter] = useState<WorkforceGuild | 'all'>('all');

  const filteredSpecialists = useMemo(
    () =>
      guildFilter === 'all'
        ? SPECIALIST_SPECS
        : SPECIALIST_SPECS.filter((s) => s.guild === guildFilter),
    [guildFilter],
  );

  const civicActors: CivicVillagerCardSpec[] = useMemo(
    () => [
      {
        id: 'grand_architect',
        name: 'Grand Architect',
        modName: 'Grand Architect',
        role: 'Monument & Megabuild Lead',
        uniformNote: 'Royal navy-slate blueprint coat, gold drafting sash & dark cap.',
        workstationLabel: 'Drafting Table',
        uvLayout: 'villager',
        getOverlayCanvas: () => renderArchitectTextureCanvas('grand_architect_skin'),
        extraCoat: { robeHex: '#1F3F5B', trimHex: '#DFB252', hatHex: '#152A3D' },
        renderStationCanvas: () => renderArchitectTextureCanvas('drafting_table_top'),
        onOpenMod: () => onNavigate('architect'),
        guideChapter: 'grandarchitect',
      },
      {
        id: 'architect_mason',
        name: 'Architect Mason',
        modName: 'Grand Architect',
        role: 'Auto-Drafted Megabuild Crew',
        uniformNote: 'Stone-grey leather mason apron, gold tool buckle & brown visor cap.',
        workstationLabel: 'Supply Depot',
        uvLayout: 'villager',
        getOverlayCanvas: () => renderArchitectTextureCanvas('architect_mason_skin'),
        extraCoat: { robeHex: '#5A6168', trimHex: '#DFB252', hatHex: '#6E4A2A' },
        renderStationCanvas: () => renderArchitectTextureCanvas('supply_depot_top'),
        onOpenMod: () => onNavigate('architect'),
        guideChapter: 'grandarchitect',
      },
      {
        id: 'foreman_aldric',
        name: 'Foreman Aldric',
        modName: 'Builder Villager',
        role: 'Site Crew Coordinator',
        uniformNote: '64×64 articulated foreman skin with blueprint vest & hard cap.',
        workstationLabel: "Foreman's Desk",
        uvLayout: 'player',
        baseUrl: LEADER_SKIN_URL,
        renderStationCanvas: () => renderWorkstationTextureCanvas('desk_front'),
        onOpenMod: () => onOpenBuilder('overview'),
        guideChapter: 'builder_villager',
      },
      {
        id: 'bob_builder',
        name: 'Bob Builder',
        modName: 'Builder Villager',
        role: 'Linked Block Placer',
        uniformNote: '64×64 high-vis construction overalls & hard hat.',
        workstationLabel: "Builder's Workbench",
        uvLayout: 'player',
        baseUrl: BUILDER_SKIN_URL,
        renderStationCanvas: () => renderWorkstationTextureCanvas('wb_front'),
        onOpenMod: () => onOpenBuilder('overview'),
        guideChapter: 'builder_villager',
      },
      {
        id: 'officiant',
        name: 'Wedding Officiant',
        modName: 'Villager Relations',
        role: 'Ceremony & Registry Cleric',
        uniformNote: 'Emerald & ivory ceremonial stole layered over plains villager robe.',
        workstationLabel: 'Altar Stand',
        uvLayout: 'villager',
        overlayUrl: '/assets/relations/textures/entity/villager/profession/officiant.png',
        stationUrl: '/assets/relations/textures/block/altar_stand_side.png',
        onOpenMod: () => onNavigate('relations'),
        guideChapter: 'villagerrelations',
      },
      {
        id: 'mayor_civic',
        name: 'Elected Mayor & Elder',
        modName: 'Villager Relations',
        role: 'Civic Governance & Decrees',
        uniformNote: 'Gold-trimmed crimson Mayor sash & Elder wisdom trim overlays.',
        workstationLabel: 'Registry Board',
        uvLayout: 'villager',
        overlayUrl: '/assets/relations/textures/entity/villager/overlay/mayor_sash.png',
        stationUrl: '/assets/relations/textures/block/registry_board_side.png',
        onOpenMod: () => onNavigate('relations'),
        guideChapter: 'villagerrelations',
      },
      {
        id: 'bride_ceremony',
        name: 'Ceremony Bride / Groom',
        modName: 'Villager Relations',
        role: 'Married Household Couple',
        uniformNote: 'Blossom flower crown & Double Bed home-claiming partners.',
        workstationLabel: '16× Double Beds',
        uvLayout: 'villager',
        overlayUrl: '/assets/relations/textures/entity/villager/overlay/bride_flower_crown.png',
        stationUrl: '/assets/relations/red_double_bed_preview.png',
        onOpenMod: () => onNavigate('relations'),
        guideChapter: 'villagerrelations',
      },
      {
        id: 'town_herald',
        name: 'Town Herald',
        modName: 'Village Charter & Life',
        role: 'Town Tier & Festival Crier',
        uniformNote: 'Royal crimson-and-gold town herald livery with plumed cap.',
        workstationLabel: 'Charter Lectern',
        uvLayout: 'villager',
        overlayUrl: customHeraldSkinUrl ?? undefined,
        getOverlayCanvas: () => renderExpansionTextureCanvas('charter_herald'),
        renderStationCanvas: () => renderExpansionTextureCanvas('charter_lectern_front'),
        onOpenMod: () => onNavigate('charter'),
        guideChapter: 'villagecharter',
      },
      {
        id: 'barnkeeper',
        name: 'Barnkeeper',
        modName: 'Village World & Weather',
        role: 'Livestock & Pet Caretaker',
        uniformNote: 'Earthy stablehand vest, straw belt & pasture apron.',
        workstationLabel: 'Feed Trough',
        uvLayout: 'villager',
        overlayUrl: customBarnkeeperSkinUrl ?? undefined,
        getOverlayCanvas: () => renderExpansionTextureCanvas('barnkeeper'),
        renderStationCanvas: () => renderExpansionTextureCanvas('feed_trough_side'),
        onOpenMod: () => onNavigate('world'),
        guideChapter: 'villageworld',
      },
      {
        id: 'watch_captain',
        name: 'Watch Captain',
        modName: 'Village Watch & Hearth',
        role: 'Wall Patrol & Horn Sentinel',
        uniformNote: 'Steel-plated guard tabard, shoulder pauldrons & crimson crest.',
        workstationLabel: 'Guard Post',
        uvLayout: 'villager',
        overlayUrl: customCaptainSkinUrl ?? undefined,
        getOverlayCanvas: () => renderExpansionTextureCanvas('watch_captain'),
        renderStationCanvas: () => renderExpansionTextureCanvas('guard_post_side'),
        onOpenMod: () => onNavigate('watch'),
        guideChapter: 'villagewatch',
      },
      {
        id: 'innkeeper',
        name: 'Tavern Innkeeper',
        modName: 'Village Watch & Hearth',
        role: 'Hearth Stew & Evening Rest',
        uniformNote: 'Warm amber tavern vest, cream linen apron & burgundy sash.',
        workstationLabel: 'Hearth Kettle',
        uvLayout: 'villager',
        overlayUrl: customInnkeeperSkinUrl ?? undefined,
        getOverlayCanvas: () => renderExpansionTextureCanvas('innkeeper'),
        renderStationCanvas: () => renderExpansionTextureCanvas('hearth_kettle_side'),
        onOpenMod: () => onNavigate('watch'),
        guideChapter: 'villagewatch',
      },
      {
        id: 'gender_family_woman',
        name: 'Female Villager',
        modName: 'Villager Gender',
        role: 'Adult Woman (50/50 Split)',
        uniformNote: 'Custom 64×64 female skin, voice pitch scaling & family surname.',
        workstationLabel: 'Villager Inspector',
        uvLayout: 'player',
        baseUrl: customTextureUrl ?? FEMALE_BASE_TEXTURE_URL,
        onOpenMod: () => onNavigate('inspector'),
        guideChapter: 'villagergender',
      },
      {
        id: 'gender_baby_boy',
        name: 'Boy Baby Villager',
        modName: 'Villager Gender',
        role: 'Child Stage & Twin Births',
        uniformNote: 'Tiny Takeover boy baby tunic + Baby Boy overlay support.',
        workstationLabel: 'Nursery Cradle',
        uvLayout: 'villager',
        overlayUrl: customBabyMaleUrl ?? BABY_MALE_TEXTURE_URL,
        stationUrl: '/assets/relations/textures/block/cradle_wood.png',
        isBaby: true,
        onOpenMod: () => onNavigate('inspector'),
        guideChapter: 'villagergender',
      },
      {
        id: 'gender_baby_girl',
        name: 'Girl Baby Villager',
        modName: 'Villager Gender',
        role: 'Child Stage & Twin Births',
        uniformNote: 'Tiny Takeover girl baby ribbon tunic + Baby Girl overlay support.',
        workstationLabel: 'Nursery Cradle',
        uvLayout: 'villager',
        overlayUrl: customBabyFemaleUrl ?? BABY_FEMALE_TEXTURE_URL,
        stationUrl: '/assets/relations/textures/block/cradle_wood.png',
        isBaby: true,
        onOpenMod: () => onNavigate('inspector'),
        guideChapter: 'villagergender',
      },
    ],
    [
      customTextureUrl,
      customBabyMaleUrl,
      customBabyFemaleUrl,
      customHeraldSkinUrl,
      customBarnkeeperSkinUrl,
      customCaptainSkinUrl,
      customInnkeeperSkinUrl,
      onNavigate,
      onOpenBuilder,
    ],
  );

  const modMatrix: ModMatrixRow[] = useMemo(
    () => [
      {
        modId: 'villagergender',
        name: 'Villager Gender',
        actors: 'Male, Female (64×64), Boy Baby, Girl Baby + 7 Biome Robes',
        blocks: 'Uses any vanilla or modded POI workstation (50/50 claim parity)',
        items: 'Gender Inspector data, Marriage Scroll/Ring hooks, Villager Gender Field Guide',
        commandsAndUi: '/villagergender info · spawn · set · breed · list · guide',
        onOpen: () => onNavigate('inspector'),
        guideChapter: 'villagergender',
        sprites: [
          {
            alt: 'Villager Face Badge',
            renderCanvas: () => {
              const c = document.createElement('canvas');
              c.width = 16;
              c.height = 16;
              const ctx = c.getContext('2d')!;
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(getMaleBase(), 8, 8, 8, 10, 2, 1, 12, 14);
              ctx.drawImage(getMaleBase(), 26, 2, 2, 4, 6, 8, 4, 7);
              return c;
            },
          },
        ],
      },
      {
        modId: 'golemfamily',
        name: 'Golem Family',
        actors: '14 Ore/Alloy Golems (11 vanilla + Bronze, Rose Gold, Starforge) × 5 sizes × Male/Female/Baby + Hauler/Mason/Leveler roles',
        blocks: 'Blocks of Bronze, Rose Gold & Starforge (creatable into Golems)',
        items: '210 Spawn Eggs (70 Core + 70 Male + 70 Female), Alloy Ingots, Golem Command Baton, Guide Book',
        commandsAndUi: '/golemfamily spawn · job · haul · mason · leveler · guide',
        onOpen: () => onNavigate('golem'),
        guideChapter: 'golemfamily',
        sprites: [
          {
            alt: 'Golem Command Baton',
            renderCanvas: () => {
              const c = document.createElement('canvas');
              c.width = 16;
              c.height = 16;
              c.getContext('2d')!.putImageData(
                new ImageData(new Uint8ClampedArray(buildCommandBatonRgba()), 16, 16),
                0,
                0,
              );
              return c;
            },
          },
          {
            alt: 'Starforge Golem Spawn Egg',
            renderCanvas: () => createGolemSpawnEggCanvas('starforge', 'large', 'random'),
          },
        ],
      },
      {
        modId: 'builder_villager',
        name: 'Builder Villager',
        actors: 'Foreman Aldric (Leader) & Bob Builder (up to 8 linked crew)',
        blocks: "Foreman's Desk, Builder's Workbench, 6 rotatable town blueprints",
        items: 'Blueprint plans, zone split markers, Builder Manual',
        commandsAndUi: 'Right-click Desk/Workbench GUI · multi-builder zone scheduling',
        onOpen: () => onOpenBuilder('overview'),
        guideChapter: 'builder_villager',
        sprites: [
          {
            alt: "Foreman's Desk",
            renderCanvas: () => renderWorkstationTextureCanvas('desk_front'),
          },
          {
            alt: "Builder's Workbench",
            renderCanvas: () => renderWorkstationTextureCanvas('wb_front'),
          },
        ],
      },
      {
        modId: 'grandarchitect',
        name: 'Grand Architect',
        actors: 'Grand Architect (Slate Coat) & Auto-Drafted Architect Mason Crew',
        blocks: 'Drafting Table, Supply Depot Chest, 11 monumental megabuilds',
        items: "Grand Architect's Codex (BEWLR), Blueprint Scroll, Custom JSON Blueprints",
        commandsAndUi: '/architect build · status · crew + 11-landmark Drafting GUI',
        onOpen: () => onNavigate('architect'),
        guideChapter: 'grandarchitect',
        sprites: [
          {
            alt: 'Drafting Table Top',
            renderCanvas: () => renderArchitectTextureCanvas('drafting_table_top'),
          },
          {
            alt: 'Blueprint Scroll',
            renderCanvas: () => renderArchitectTextureCanvas('blueprint_scroll'),
          },
        ],
      },
      {
        modId: 'villageworkforce',
        name: 'Village Workforce',
        actors: '18 Guild Specialist Villagers across Engineering, Logistics, Nature & Defense',
        blocks: '18 custom textured workstations (Quarry Bench → Arcane Lectern)',
        items: 'Workforce Codex (13-page illustrated book + 3×3 recipe grids)',
        commandsAndUi: '/workforce roster · assign · guide + 18 individual worker GUIs',
        onOpen: () => onNavigate('workforce'),
        guideChapter: 'villageworkforce',
        sprites: [
          {
            alt: 'Workforce Codex',
            renderCanvas: () => renderWorkforceTextureCanvas('workforce_codex'),
          },
          {
            alt: 'Quarry Bench',
            renderCanvas: () => renderWorkforceTextureCanvas('ws_quarry_bench_top'),
          },
        ],
      },
      {
        modId: 'villagerrelations',
        name: 'Villager Relations',
        actors: 'Wedding Officiant + Mayor, Elder, Bride, Baby Boy/Girl overlays',
        blocks: 'Altar Stand, Registry Board, Nursery Cradle, 16-color Double Beds',
        items: 'Iron/Gold/Diamond Wedding Rings, Divorce Scroll, Relations Guide Book',
        commandsAndUi: '/vrelations status · propose · marry · elect + 5-tab Registry & Recipe GUIs',
        onOpen: () => onNavigate('relations'),
        guideChapter: 'villagerrelations',
        sprites: [
          {
            alt: 'Altar Stand',
            imageUrl: '/assets/relations/textures/block/altar_stand_side.png',
          },
          {
            alt: 'Diamond Wedding Ring',
            imageUrl: '/assets/relations/textures/item/wedding_ring_diamond.png',
          },
        ],
      },
      {
        modId: 'villagecharter',
        name: 'Village Charter & Life',
        actors: 'Town Herald (64×64 livery)',
        blocks: 'Charter Lectern, House Signpost, Festival Pole, Oak Hall Table',
        items: 'Village Charter Book, Border Banner, House Claim Key',
        commandsAndUi: '/villagecharter info · tier · festival + Hamlet→City Border overlay',
        onOpen: () => onNavigate('charter'),
        guideChapter: 'villagecharter',
        sprites: [
          {
            alt: 'Charter Book',
            renderCanvas: () => renderExpansionTextureCanvas('charter_book'),
          },
          {
            alt: 'Claim Key',
            renderCanvas: () => renderExpansionTextureCanvas('claim_key'),
          },
        ],
      },
      {
        modId: 'villageworld',
        name: 'Village World & Weather',
        actors: 'Barnkeeper (64×64 pasture vest)',
        blocks: "Surveyor's Post, Feed Trough, Road Lantern, Directional Signpost",
        items: 'Storm Umbrella, Road & Animal Ledger + Guide Screen',
        commandsAndUi: '/villageworld road · weather · guide + Auto-Bridge & Dusk Lanterns',
        onOpen: () => onNavigate('world'),
        guideChapter: 'villageworld',
        sprites: [
          {
            alt: "Surveyor's Post",
            renderCanvas: () => renderExpansionTextureCanvas('surveyors_post_top'),
          },
          {
            alt: 'Storm Umbrella',
            renderCanvas: () => renderExpansionTextureCanvas('umbrella'),
          },
        ],
      },
      {
        modId: 'villagewatch',
        name: 'Village Watch & Hearth',
        actors: 'Watch Captain & Tavern Innkeeper (64×64 skins)',
        blocks: 'Guard Post, Training Dummy, Hearth Kettle, Notice Board',
        items: 'Brass Watch Horn, Hearth Stew + Visual Bounty/Recipe Guide Screen',
        commandsAndUi: '/villagewatch patrol · horn · guide + Tavern Buffs & Bounty Board',
        onOpen: () => onNavigate('watch'),
        guideChapter: 'villagewatch',
        sprites: [
          {
            alt: 'Brass Watch Horn',
            renderCanvas: () => renderExpansionTextureCanvas('watch_horn'),
          },
          {
            alt: 'Hearth Stew',
            renderCanvas: () => renderExpansionTextureCanvas('hearth_stew'),
          },
        ],
      },
      {
        modId: 'builderkit',
        name: "Builder's Field Kit",
        actors: 'Player building utility suite (no villager replacement)',
        blocks: 'Chalk Marker Post, Stackable Lantern Pole',
        items: 'Symmetry Wand, Tape Measure, Chalk Stick, Moss Brush, Torch Launcher',
        commandsAndUi: '/builderkit mode · undo · guide + Symmetry X/Z/XZ/Circle Holograms',
        onOpen: () => onNavigate('builderkit'),
        guideChapter: 'builderkit',
        sprites: [
          {
            alt: 'Symmetry Wand',
            renderCanvas: () => renderToolkitTextureCanvas('symmetry_wand'),
          },
          {
            alt: 'Torch Launcher',
            renderCanvas: () => renderToolkitTextureCanvas('torch_launcher'),
          },
        ],
      },
      {
        modId: 'trailkit',
        name: 'Trail & Camp Kit',
        actors: 'Player gathering & campfire survival suite',
        blocks: 'Deposit Lectern, Plaid Picnic Blanket',
        items: 'Toolbelt Pouch, Timber Saw, Leaf Rake, Pocket Satchel, Roasting Stick, Thermos Flask',
        commandsAndUi: '/trailkit deposit · camp · guide + Low-Durability Pickaxe Guard',
        onOpen: () => onNavigate('trailkit'),
        guideChapter: 'trailkit',
        sprites: [
          {
            alt: 'Timber Saw',
            renderCanvas: () => renderToolkitTextureCanvas('timber_saw'),
          },
          {
            alt: 'Pocket Satchel',
            renderCanvas: () => renderToolkitTextureCanvas('pocket_satchel'),
          },
        ],
      },
    ],
    [onNavigate, onOpenBuilder],
  );

  const tabs: Array<{ id: RosterTabId; label: string; countLabel: string }> = [
    { id: 'workforce', label: 'Workforce Uniforms', countLabel: '18' },
    { id: 'civic', label: 'Architect, Civic & Family', countLabel: '14' },
    { id: 'biomes', label: 'Biome Robes', countLabel: '7' },
    { id: 'golems', label: 'Ores, Alloys & Golem Roles', countLabel: '18' },
    { id: 'matrix', label: 'All 11 Mod Contents', countLabel: '11' },
  ];

  return (
    <section
      aria-label="Complete Mod Contents and Villager Uniforms"
      className="scroll-mt-20 rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-5 sm:p-7 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-morning-sub dark:text-dusk-sub tabular-nums">
            30+ custom villagers &amp; golems · 28 job blocks · 302 Survival recipes · 11 standalone Fabric mods
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-morning-ink dark:text-dusk-ink flex items-center gap-2.5">
            <Users className="w-5 h-5 text-pine-700 dark:text-amber-gold shrink-0" aria-hidden="true" />
            <span>Every Villager Uniform, Golem Variant &amp; Mod Contents</span>
          </h2>
          <p className="text-sm text-morning-sub dark:text-dusk-sub max-w-3xl">
            Inspect every villager avatar wearing their actual 64×64 Minecraft job uniform alongside their paired workstation, biome variant, ore/alloy golem egg, and full item/command inventory.
          </p>
        </div>

        {onOpenGuideBook && (
          <button
            type="button"
            onClick={() => onOpenGuideBook('intro')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-morning-border dark:border-dusk-border bg-morning-bg dark:bg-dusk-bg text-morning-ink dark:text-dusk-ink hover:border-pine-700/60 dark:hover:border-amber-gold/60 transition-colors cursor-pointer self-start lg:self-end whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-pine-700 dark:text-amber-gold" aria-hidden="true" />
            <span>Browse All 302 Recipes</span>
          </button>
        )}
      </div>

      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label="Mod roster categories"
        className="flex flex-wrap gap-1.5 border-b border-morning-border dark:border-dusk-border pb-3"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
                active
                  ? 'bg-[#1e3a5f] text-white dark:bg-amber-gold dark:text-[#111923]'
                  : 'bg-morning-bg/70 dark:bg-dusk-bg/70 text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink border border-morning-border/70 dark:border-dusk-border/70'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active ? 'opacity-90' : 'opacity-70'
                }`}
              >
                {tab.countLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 18 Workforce Specialist Villagers + Workstations */}
      {activeTab === 'workforce' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGuildFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                  guildFilter === 'all'
                    ? 'border-pine-700 bg-pine-700/10 text-pine-700 dark:border-amber-gold dark:bg-amber-gold/15 dark:text-amber-gold'
                    : 'border-morning-border dark:border-dusk-border text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
                }`}
              >
                All Guilds (18)
              </button>
              {WORKFORCE_GUILDS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGuildFilter(g.id)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer border transition-colors inline-flex items-center gap-1.5 ${
                    guildFilter === g.id
                      ? 'border-pine-700 bg-pine-700/10 text-pine-700 dark:border-amber-gold dark:bg-amber-gold/15 dark:text-amber-gold'
                      : 'border-morning-border dark:border-dusk-border text-morning-sub dark:text-dusk-sub hover:text-morning-ink dark:hover:text-dusk-ink'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{ backgroundColor: g.accentHex }}
                    aria-hidden="true"
                  />
                  <span>{g.shortLabel}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('workforce')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-pine-700 dark:text-amber-gold hover:underline cursor-pointer"
            >
              <span>Open Village Workforce Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSpecialists.map((spec) => {
              const guild = WORKFORCE_GUILDS.find((g) => g.id === spec.guild)!;
              const hatBrim =
                spec.id === 'beekeeper' || spec.id === 'master_gardener' ? '#d8b76a' : undefined;
              return (
                <article
                  key={spec.id}
                  className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-bg/55 dark:bg-dusk-bg/55 p-4 flex gap-3.5 items-start"
                >
                  <div className="flex flex-col items-center gap-1.5 shrink-0">
                    <div className="rounded-lg bg-[#e2eaf1] dark:bg-[#1a2430] border border-morning-border/70 dark:border-dusk-border/70 px-2 py-1.5 flex items-center justify-center">
                      <VillagerPortraitCanvas
                        alt={`${spec.name} Minecraft villager uniform`}
                        getOverlayCanvas={() => renderWorkforceTextureCanvas(`villager_${spec.id}`)}
                        hatBrimColor={hatBrim}
                        specialistId={spec.id}
                        className="w-12 h-24"
                      />
                    </div>
                    <div className="flex items-center gap-1" title={`Robe ${spec.robeHex} · Trim ${spec.trimHex}`}>
                      <span
                        className="w-3 h-3 rounded-xs border border-black/20"
                        style={{ backgroundColor: spec.robeHex }}
                      />
                      <span
                        className="w-3 h-3 rounded-xs border border-black/20"
                        style={{ backgroundColor: spec.trimHex }}
                      />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wide text-morning-sub dark:text-dusk-sub">
                          {guild.shortLabel} Guild
                        </div>
                        <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink leading-tight">
                          {spec.name}
                        </h3>
                        <div className="text-xs text-morning-sub dark:text-dusk-sub">
                          {spec.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <PixelCanvasIcon
                          alt={`${spec.workstationName} side texture`}
                          renderCanvas={() => renderWorkforceTextureCanvas(`ws_${spec.workstationId}_side`)}
                          className="w-9 h-9"
                        />
                        <PixelCanvasIcon
                          alt={`${spec.workstationName} top texture`}
                          renderCanvas={() => renderWorkforceTextureCanvas(`ws_${spec.workstationId}_top`)}
                          className="w-9 h-9"
                        />
                      </div>
                    </div>

                    <p className="text-xs text-morning-sub dark:text-dusk-sub leading-relaxed">
                      {spec.summary}
                    </p>

                    <div className="pt-1 border-t border-morning-border/60 dark:border-dusk-border/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-morning-ink dark:text-dusk-ink truncate">
                        Station: <strong>{spec.workstationName}</strong>
                      </span>
                      <div className="flex items-center gap-2.5">
                        {onOpenGuideBook && (
                          <button
                            type="button"
                            onClick={() => onOpenGuideBook('villageworkforce')}
                            className="font-semibold text-morning-sub dark:text-dusk-sub hover:text-pine-700 dark:hover:text-amber-gold cursor-pointer"
                          >
                            Recipe
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigate('workforce')}
                          className="font-semibold text-pine-700 dark:text-amber-gold hover:underline cursor-pointer"
                        >
                          Configure
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Architect, Civic, Tavern, Guard & Family Actors */}
      {activeTab === 'civic' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {civicActors.map((actor) => (
            <article
              key={actor.id}
              className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-bg/55 dark:bg-dusk-bg/55 p-4 flex gap-3.5 items-start"
            >
              <div className="rounded-lg bg-[#e2eaf1] dark:bg-[#1a2430] border border-morning-border/70 dark:border-dusk-border/70 px-2 py-1.5 shrink-0 flex items-center justify-center">
                <VillagerPortraitCanvas
                  alt={`${actor.name} avatar`}
                  uvLayout={actor.uvLayout}
                  baseUrl={actor.baseUrl}
                  overlayUrl={actor.overlayUrl}
                  getOverlayCanvas={actor.getOverlayCanvas}
                  extraCoat={actor.extraCoat}
                  isBaby={actor.isBaby}
                  className="w-12 h-24"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wide text-pine-700 dark:text-amber-gold">
                      {actor.modName}
                    </div>
                    <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink leading-tight">
                      {actor.name}
                    </h3>
                    <div className="text-xs text-morning-sub dark:text-dusk-sub">{actor.role}</div>
                  </div>
                  {(actor.renderStationCanvas || actor.stationUrl) && (
                    <PixelCanvasIcon
                      alt={actor.workstationLabel}
                      renderCanvas={actor.renderStationCanvas}
                      imageUrl={actor.stationUrl}
                      className="w-10 h-10"
                    />
                  )}
                </div>

                <p className="text-xs text-morning-sub dark:text-dusk-sub leading-relaxed">
                  {actor.uniformNote}
                </p>

                <div className="pt-1 border-t border-morning-border/60 dark:border-dusk-border/60 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-morning-ink dark:text-dusk-ink truncate">
                    {actor.workstationLabel}
                  </span>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {onOpenGuideBook && (
                      <button
                        type="button"
                        onClick={() => onOpenGuideBook(actor.guideChapter)}
                        className="font-semibold text-morning-sub dark:text-dusk-sub hover:text-pine-700 dark:hover:text-amber-gold cursor-pointer"
                      >
                        Guide
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={actor.onOpenMod}
                      className="font-semibold text-pine-700 dark:text-amber-gold hover:underline cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: 7 Biome Villager Robes */}
      {activeTab === 'biomes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-morning-sub dark:text-dusk-sub">
              Every villager across all 7 Minecraft biomes inherits matching robe cloth, boots, hats, and gendered texture support from <strong>Villager Gender</strong>.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('inspector')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-pine-700 dark:text-amber-gold hover:underline cursor-pointer"
            >
              <span>Inspect Biome Palettes</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BIOME_VARIANT_SPECS.map((biome) => (
              <article
                key={biome.id}
                className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-bg/55 dark:bg-dusk-bg/55 p-4 flex gap-3.5 items-center"
              >
                <div className="rounded-lg bg-morning-surface dark:bg-dusk-surface border border-morning-border/70 dark:border-dusk-border/70 px-2 py-1.5 shrink-0">
                  <VillagerPortraitCanvas
                    alt={`${biome.label} villager robe`}
                    getBaseCanvas={() => buildBiomeRecoloredCanvas(biome)}
                    biomeId={biome.id}
                    className="w-12 h-24"
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink">
                    {biome.label} Villager
                  </h3>
                  <p className="text-xs text-morning-sub dark:text-dusk-sub leading-relaxed">
                    {biome.summary}
                  </p>
                  <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-morning-sub dark:text-dusk-sub">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-xs border border-black/20"
                        style={{ backgroundColor: biome.clothColor }}
                      />
                      Robe
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-xs border border-black/20"
                        style={{ backgroundColor: biome.bootColor }}
                      />
                      Boots
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: 14 Golem Ore & Mixed Alloy Variants + 4 Golem Job Roles */}
      {activeTab === 'golems' && (
        <div className="space-y-6">
          {/* Worker Roles + Command Baton */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink flex items-center gap-2">
                <Hammer className="w-4 h-4 text-pine-700 dark:text-amber-gold" aria-hidden="true" />
                <span>4 Golem Worker Roles &amp; Command Baton</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('golem')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-pine-700 dark:text-amber-gold hover:underline cursor-pointer"
              >
                <span>Open Golem Family Studio</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {GOLEM_JOB_ROLES.map((role) => (
                <article
                  key={role.id}
                  className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-bg/55 dark:bg-dusk-bg/55 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-bold uppercase tracking-wide"
                      style={{ color: role.badgeColor }}
                    >
                      {role.label}
                    </span>
                    <PixelCanvasIcon
                      alt="Golem Command Baton"
                      renderCanvas={() => {
                        const c = document.createElement('canvas');
                        c.width = 16;
                        c.height = 16;
                        const ctx = c.getContext('2d')!;
                        ctx.putImageData(new ImageData(new Uint8ClampedArray(buildCommandBatonRgba()), 16, 16), 0, 0);
                        return c;
                      }}
                      className="w-8 h-8"
                    />
                  </div>
                  <p className="text-xs text-morning-sub dark:text-dusk-sub leading-relaxed">
                    {role.summary}
                  </p>
                  <div className="text-[11px] font-mono text-morning-ink dark:text-dusk-ink bg-morning-surface dark:bg-dusk-surface px-2 py-1 rounded border border-morning-border/60 dark:border-dusk-border/60 truncate">
                    {role.command}
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* 14 Ore & Alloy Spawn Eggs */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-pine-700 dark:text-amber-gold" aria-hidden="true" />
              <span>11 Ore + 3 Mixed-Alloy Golem Families (210 Spawn Eggs Across 5 Sizes &amp; M/F)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {GOLEM_ORES.map((ore: GolemOreSpec) => (
                <article
                  key={ore.id}
                  className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-bg/55 dark:bg-dusk-bg/55 p-3.5 flex gap-3 items-start"
                >
                  <PixelCanvasIcon
                    alt={`${ore.label} Golem Spawn Egg`}
                    renderCanvas={() => createGolemSpawnEggCanvas(ore.id, 'regular', 'random')}
                    className="w-11 h-11"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-morning-ink dark:text-dusk-ink">
                        {ore.label} Golem
                      </h4>
                      <span
                        className="w-3 h-3 rounded-xs border border-black/25 shrink-0"
                        style={{ backgroundColor: ore.swatchHex }}
                      />
                    </div>
                    <div className="text-[11px] font-semibold text-pine-700 dark:text-amber-gold">
                      {ore.role}
                    </div>
                    <p className="text-[11px] text-morning-sub dark:text-dusk-sub leading-relaxed">
                      {ore.ability}
                    </p>
                    {ore.mixSummary && (
                      <div className="text-[10px] font-mono text-morning-ink dark:text-dusk-ink pt-0.5">
                        Mix: {ore.mixSummary}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: All 11 Standalone Mod Contents Matrix */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {modMatrix.map((row) => {
              const recipeCount = (MOD_GUIDE_RECIPES[row.modId] ?? []).length;
              return (
                <article
                  key={row.modId}
                  className="rounded-xl border border-morning-border dark:border-dusk-border bg-morning-bg/55 dark:bg-dusk-bg/55 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {row.sprites.length > 0 && (
                        <div className="flex items-center gap-1 shrink-0">
                          {row.sprites.map((sp) => (
                            <PixelCanvasIcon
                              key={sp.alt}
                              alt={sp.alt}
                              renderCanvas={sp.renderCanvas}
                              imageUrl={sp.imageUrl}
                              className="w-8 h-8"
                            />
                          ))}
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono text-morning-sub dark:text-dusk-sub">
                          {row.modId} · {recipeCount} recipes
                        </span>
                        <h3 className="text-sm font-bold text-morning-ink dark:text-dusk-ink flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-pine-700 dark:text-amber-gold shrink-0" aria-hidden="true" />
                          <span className="truncate">{row.name}</span>
                        </h3>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {onOpenGuideBook && (
                        <button
                          type="button"
                          onClick={() => onOpenGuideBook(row.guideChapter)}
                          className="px-2.5 py-1 rounded border border-morning-border dark:border-dusk-border text-[11px] font-semibold text-morning-ink dark:text-dusk-ink hover:border-pine-700/60 dark:hover:border-amber-gold/60 cursor-pointer"
                        >
                          Guide
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={row.onOpen}
                        className="px-2.5 py-1 rounded bg-[#1e3a5f] text-white dark:bg-amber-gold dark:text-[#111923] text-[11px] font-semibold cursor-pointer"
                      >
                        Workspace
                      </button>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 gap-1.5 text-xs">
                    <div>
                      <dt className="inline font-semibold text-morning-ink dark:text-dusk-ink">
                        Villagers / Entities:{' '}
                      </dt>
                      <dd className="inline text-morning-sub dark:text-dusk-sub">{row.actors}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-morning-ink dark:text-dusk-ink">
                        Blocks &amp; Workstations:{' '}
                      </dt>
                      <dd className="inline text-morning-sub dark:text-dusk-sub">{row.blocks}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-morning-ink dark:text-dusk-ink">
                        Items &amp; Books:{' '}
                      </dt>
                      <dd className="inline text-morning-sub dark:text-dusk-sub">{row.items}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-morning-ink dark:text-dusk-ink">
                        Commands &amp; UI:{' '}
                      </dt>
                      <dd className="inline font-mono text-[11px] text-pine-700 dark:text-amber-gold">
                        {row.commandsAndUi}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 text-xs text-morning-sub dark:text-dusk-sub">
            <span className="inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-pine-700 dark:text-amber-gold" aria-hidden="true" />
              All 11 Fabric 26.2 mods are standalone, save-safe, and include matching in-game Guide Books.
            </span>
            <button
              type="button"
              onClick={() => onNavigate('builderkit')}
              className="font-semibold text-pine-700 dark:text-amber-gold hover:underline cursor-pointer"
            >
              Inspect Toolkit &amp; Bundles →
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
