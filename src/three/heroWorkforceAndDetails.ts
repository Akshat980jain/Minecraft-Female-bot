import * as THREE from 'three';
import {
  SPECIALIST_SPECS,
  WORKFORCE_GUILDS,
  type SpecialistSpec,
  type WorkforceGuild,
} from '../types/workforceMod';
import { renderWorkforceTextureCanvas } from '../utils/workforceTextures';
import { renderArchitectTextureCanvas } from '../utils/grandArchitectTextures';
import { createMaleVillagerTextureCanvas } from '../utils/proceduralTextures';
import { BIOME_VARIANT_SPECS, paintBiomeVillagerOverlay, type BiomeVariantSpec, type VillagerBiomeId } from '../utils/biomeVariants';
import { createGolemSpawnEggCanvas, type GolemEggTier } from '../utils/golemSpawnEggs';
import { buildVillagerModel } from './minecraftModels';
import { createLanternHead, createVoxelPoppy } from './goldenHourRig';
import {
  makeMcMat,
  mcBrassTex,
  mcCobbleTex,
  mcDarkOakTex,
  mcFabricTex,
  mcOakPlankTex,
  mcStoneBrickTex,
  mcWoolTex,
} from './mcPixelTextures';
import type { HeroFocus } from '../components/HeroVillage3D';

export interface HitMetadata {
  focus: Exclude<HeroFocus, 'overview'>;
  title: string;
  subtitle: string;
  cameraPos?: [number, number, number];
  cameraTarget?: [number, number, number];
}

function makeCanvasTex(
  canvas: HTMLCanvasElement,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = anisotropy;
  tex.userData.disposeWithTree = true;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadow(radius = 0.28): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x0b1016,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 12), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  return disc;
}

/**
 * Composites a 64x64 villager overlay canvas cleanly onto the 64x64 male villager base canvas
 * so face, unibrow, nose, and boots stay opaque while sleeves, chest, apron, hat, and coat render sharply.
 */
function createCompositedVillagerCanvases(
  maleBase: HTMLCanvasElement,
  overlay: HTMLCanvasElement,
  extraCoat?: { robeHex: string; trimHex: string; hatHex?: string },
): { baseCanvas: HTMLCanvasElement; overlayCanvas: HTMLCanvasElement } {
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = 64;
  baseCanvas.height = 64;
  const bCtx = baseCanvas.getContext('2d')!;
  bCtx.imageSmoothingEnabled = false;
  bCtx.drawImage(maleBase, 0, 0, 64, 64);

  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = 64;
  overlayCanvas.height = 64;
  const oCtx = overlayCanvas.getContext('2d')!;
  oCtx.imageSmoothingEnabled = false;

  if (extraCoat) {
    // Fill outer robe UV (0,38..28,63) and hat crown+forehead band (32,0..64,11) so oRobe & hatMesh display full uniform
    oCtx.fillStyle = extraCoat.robeHex;
    oCtx.fillRect(0, 38, 28, 25);
    oCtx.fillStyle = extraCoat.trimHex;
    oCtx.fillRect(0, 50, 28, 2);
    oCtx.fillRect(8, 44, 6, 13);
    oCtx.fillStyle = extraCoat.hatHex ?? extraCoat.robeHex;
    oCtx.fillRect(32, 0, 32, 10);
    oCtx.fillStyle = extraCoat.trimHex;
    oCtx.fillRect(32, 9, 32, 2);
  }
  oCtx.drawImage(overlay, 0, 0, 64, 64);
  bCtx.drawImage(overlayCanvas, 0, 0, 64, 64);
  return { baseCanvas, overlayCanvas };
}

function createBiomeVillagerCanvases(
  maleBase: HTMLCanvasElement,
  biome: BiomeVariantSpec,
): { baseCanvas: HTMLCanvasElement; overlayCanvas: HTMLCanvasElement } {
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = 64;
  baseCanvas.height = 64;
  const bCtx = baseCanvas.getContext('2d')!;
  bCtx.imageSmoothingEnabled = false;
  bCtx.drawImage(maleBase, 0, 0, 64, 64);

  // Recolor skin regions (head 0..32,0..18 & nose 24..32,0..6) subtly and robe cloth regions (legs, body, outer robe, arms)
  const hexToRgb = (hex: string): [number, number, number] => {
    const c = hex.replace('#', '');
    const n = parseInt(c, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [cr, cg, cb] = hexToRgb(biome.clothColor);
  const [sr, sg, sb] = hexToRgb(biome.skinColor);
  const [br, bg, bb] = hexToRgb(biome.bootColor);

  const img = bCtx.getImageData(0, 0, 64, 64);
  const d = img.data;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const i = (y * 64 + x) * 4;
      if (d[i + 3] < 10) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      // Recolor warm brown robe (#6d4c33, #563b26, #825c3e) -> biome cloth shade
      if (y >= 20 && r > g && g >= b && Math.abs(r - 110) < 42 && Math.abs(g - 78) < 34) {
        const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 100;
        d[i] = Math.min(255, Math.round(cr * lum));
        d[i + 1] = Math.min(255, Math.round(cg * lum));
        d[i + 2] = Math.min(255, Math.round(cb * lum));
      } else if (y >= 50 && y <= 54 && r < 75 && g < 55) {
        // Belt/boots -> biome trim/boot
        d[i] = br;
        d[i + 1] = bg;
        d[i + 2] = bb;
      } else if (y < 18 && x < 32 && r > 130 && g > 85 && g < 170 && b > 60 && b < 150) {
        // Subtle skin tone shift while preserving eyes/brows
        const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 155;
        d[i] = Math.min(255, Math.round(sr * lum));
        d[i + 1] = Math.min(255, Math.round(sg * lum));
        d[i + 2] = Math.min(255, Math.round(sb * lum));
      }
    }
  }
  bCtx.putImageData(img, 0, 0);

  // Paint authentic Minecraft biome robes, fur collars, leopard sashes, lily crowns & desert trims
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = 64;
  overlayCanvas.height = 64;
  const oCtx = overlayCanvas.getContext('2d')!;
  oCtx.imageSmoothingEnabled = false;
  paintBiomeVillagerOverlay(oCtx, biome);
  bCtx.drawImage(overlayCanvas, 0, 0, 64, 64);
  return { baseCanvas, overlayCanvas };
}

/**
 * Mounts distinct 3D voxel headgear, crowns, scarves, furs, sashes & packs onto each Biome Villager
 * (1 unit = 1 MC pixel inside villager.head / villager.group).
 */
function attachBiomeUniformGear(
  villager: { group: THREE.Group; head: THREE.Group },
  biomeId: VillagerBiomeId,
  sharedGeo: THREE.BoxGeometry,
  matCache: Map<string, THREE.MeshStandardMaterial>,
) {
  const stdMat = (color: number, roughness = 0.78, metalness = 0.08) => {
    const key = `${color}|${roughness}|${metalness}`;
    let m = matCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      matCache.set(key, m);
    }
    return m;
  };
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rot?: [number, number, number],
  ) => {
    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(mesh);
    return mesh;
  };

  const { group, head } = villager;
  const brass = stdMat(0xeab308, 0.3, 0.72);
  const leather = stdMat(0x6e4323, 0.84);

  switch (biomeId) {
    case 'desert': {
      // Tiered Sandstone Sun-Turban Hat w/ Turquoise Jewel, Rear Keffiyeh Cloth, Crimson Shoulder Shawl & Canteen
      const linen = stdMat(0xf5eedc, 0.85);
      const sand = stdMat(0xdfd2b5, 0.88);
      const crimson = stdMat(0x991b1b, 0.76);
      const lapis = stdMat(0x1d4ed8, 0.55);
      const aqua = stdMat(0x06b6d4, 0.25, 0.2);
      addBox(head, 13.8, 0.8, 13.8, 0, 8.8, 0, sand);
      addBox(head, 9.8, 2.2, 9.8, 0, 10.3, 0, linen);
      addBox(head, 8.4, 1.4, 8.4, 0, 11.8, -0.2, linen); // upper coiled turban crown
      addBox(head, 10.2, 0.9, 10.2, 0, 9.5, 0, brass);
      addBox(head, 2.4, 2.4, 1.0, 0, 10.5, 5.0, brass);
      addBox(head, 1.5, 1.5, 0.6, 0, 10.5, 5.4, aqua);
      // Hanging keffiyeh neck scarf down back & cheeks
      addBox(head, 9.2, 4.4, 1.0, 0, 5.8, -4.5, sand);
      addBox(head, 1.0, 4.2, 2.2, -4.7, 5.8, -1.8, sand);
      addBox(head, 1.0, 4.2, 2.2, 4.7, 5.8, -1.8, sand);
      // Draped crimson-lapis desert shoulder shawl + gold-trimmed belt & water flask
      addBox(group, 10.2, 1.5, 7.2, 0, 23.6, 0, crimson);
      addBox(group, 3.2, 1.8, 1.0, 0, 22.8, 3.9, lapis);
      addBox(group, 6.2, 6.4, 1.6, 0, 17.5, -4.4, linen);
      addBox(group, 2.2, 3.4, 2.2, 5.1, 13.2, 0.6, leather);
      addBox(group, 1.2, 1.0, 1.2, 5.1, 15.2, 0.6, brass);
      break;
    }
    case 'jungle': {
      // Multi-Leaf Lush Tropical Garland Crown + Ocelot-Spotted Shoulder Pelt + Bone Bead Trim & Bamboo Quiver
      const vine = stdMat(0x3f6212, 0.82);
      const leaf = stdMat(0x84cc16, 0.74);
      const darkLeaf = stdMat(0x365314, 0.82);
      const ocelot = stdMat(0xd99b38, 0.82);
      const spot = stdMat(0x3b210b, 0.88);
      addBox(head, 9.6, 1.9, 9.6, 0, 10.1, 0, vine);
      addBox(head, 3.4, 1.6, 2.0, -3.2, 11.4, 3.8, leaf, [0, 0, 0.25]);
      addBox(head, 3.4, 1.6, 2.0, 3.0, 11.4, 3.8, leaf, [0, 0, -0.25]);
      addBox(head, 2.8, 1.8, 2.2, 0, 11.6, 4.0, darkLeaf, [0.15, 0, 0]);
      addBox(head, 2.4, 1.8, 2.4, -4.2, 11.1, -1.8, stdMat(0xfacc15, 0.5));
      addBox(head, 2.4, 1.6, 2.2, 4.2, 11.0, -2.0, stdMat(0xf97316, 0.55));
      // Spotted ocelot fur pelt draped across shoulder & chest + tribal hip satchel & bamboo pack
      addBox(group, 3.8, 1.5, 7.6, -3.4, 24.1, 0, ocelot);
      addBox(group, 1.4, 1.7, 1.4, -3.6, 24.3, 1.8, spot);
      addBox(group, 1.4, 1.7, 1.4, -2.8, 24.3, -1.2, spot);
      addBox(group, 2.4, 3.2, 1.0, -2.4, 22.0, 3.8, ocelot, [0, 0, -0.35]);
      addBox(group, 5.2, 7.6, 2.6, 0, 17.5, -4.8, stdMat(0x65a30d, 0.78), [0, 0, 0.22]);
      addBox(group, 2.0, 3.4, 3.2, 5.0, 13.2, 0.5, spot);
      break;
    }
    case 'savanna': {
      // Layered Gold-and-Turquoise Acacia Wreath + Stacked Tribal Shoulder Collar Pads + Carved Djembe Drum
      const acacia = stdMat(0x7c2d12, 0.82);
      const aqua = stdMat(0x06b6d4, 0.45);
      const marigold = stdMat(0xf97316, 0.6);
      const olive = stdMat(0x84cc16, 0.76);
      addBox(head, 9.8, 2.2, 9.8, 0, 10.4, 0, acacia);
      addBox(head, 10.3, 0.9, 10.3, 0, 9.6, 0, brass);
      addBox(head, 2.4, 2.2, 1.2, -3.0, 11.0, 4.9, olive);
      addBox(head, 2.2, 2.2, 1.2, 0, 11.2, 4.9, marigold);
      addBox(head, 2.4, 2.0, 1.2, 3.0, 10.9, 4.9, aqua);
      // Triple-layer tribal collar shoulder pads + carved wood hip drum w/ parchment head
      addBox(group, 3.6, 1.5, 7.6, -3.9, 23.8, 0, aqua);
      addBox(group, 3.6, 1.5, 7.6, 3.9, 23.8, 0, aqua);
      addBox(group, 3.0, 1.0, 7.0, -3.9, 24.7, 0, brass);
      addBox(group, 3.0, 1.0, 7.0, 3.9, 24.7, 0, brass);
      addBox(group, 2.8, 4.6, 2.8, -5.2, 13.0, 0.5, leather);
      addBox(group, 3.0, 0.9, 3.0, -5.2, 15.6, 0.5, stdMat(0xf5deb3));
      break;
    }
    case 'snow': {
      // Fluffy Multi-Tuft White Fox-Fur Arctic Parka Hood + Silver Toggle Front Storm Flap + Fur Capelet & Pack
      const slate = stdMat(0x475569, 0.78);
      const frost = stdMat(0xb8c4cf, 0.8);
      const silver = stdMat(0xcbd5e1, 0.3, 0.72);
      const snowFur = stdMat(0xf8fafc, 0.92);
      addBox(head, 9.9, 2.8, 10.2, 0, 10.7, -0.2, slate);
      addBox(head, 10.6, 1.7, 2.4, 0, 9.3, 4.4, snowFur); // thick brow fur trim
      addBox(head, 3.6, 1.2, 1.8, -2.8, 10.3, 4.6, snowFur);
      addBox(head, 3.6, 1.2, 1.8, 2.8, 10.3, 4.6, snowFur);
      addBox(head, 1.8, 6.4, 2.6, -4.8, 6.0, 2.5, snowFur); // fluffy cheek fur
      addBox(head, 1.8, 6.4, 2.6, 4.8, 6.0, 2.5, snowFur);
      // Heavy fluffy fur parka collar capelet + front metallic coat toggles + winter bedroll pack
      addBox(group, 10.6, 2.0, 7.8, 0, 23.8, 0, snowFur);
      addBox(group, 1.8, 1.0, 0.8, 0, 19.6, 4.1, silver);
      addBox(group, 1.8, 1.0, 0.8, 0, 16.4, 4.1, silver);
      addBox(group, 7.2, 6.8, 3.0, 0, 17.0, -4.9, slate);
      addBox(group, 7.8, 2.6, 2.6, 0, 22.0, -5.0, frost);
      addBox(group, 2.0, 3.4, 2.6, -5.0, 13.0, 0.4, snowFur);
      addBox(group, 2.0, 3.4, 2.6, 5.0, 13.0, 0.4, snowFur);
      break;
    }
    case 'swamp': {
      // Giant Radial Veined Lily-Pad Hat w/ Multi-Petal Blooming Pink Lotus + Hanging Moss Capelet & Bog Vials
      const lily = stdMat(0x16a34a, 0.78);
      const vein = stdMat(0x22c55e, 0.72);
      const darkPad = stdMat(0x14532d, 0.82);
      const lotus = stdMat(0xf472b6, 0.55);
      const lotusCore = stdMat(0xfef08a, 0.45);
      const purpleMoss = stdMat(0x581c87, 0.84);
      addBox(head, 14.0, 0.9, 14.0, 0, 10.4, 0, lily);
      addBox(head, 10.2, 0.8, 10.2, 0, 9.5, 0, darkPad);
      addBox(head, 11.4, 0.3, 1.2, 0, 10.9, 0, vein); // pad center ribs
      addBox(head, 1.2, 0.3, 11.4, 0, 10.9, 0, vein);
      // 4-petal lotus flower w/ golden stamen
      addBox(head, 3.8, 1.4, 1.6, 2.6, 11.5, 2.4, lotus);
      addBox(head, 1.6, 1.4, 3.8, 2.6, 11.5, 2.4, lotus);
      addBox(head, 1.6, 2.2, 1.6, 2.6, 12.1, 2.4, lotusCore);
      // Hanging swamp moss mantle & dual glowing bog bottles at belt
      addBox(group, 10.0, 1.8, 7.4, 0, 23.8, 0, purpleMoss);
      addBox(group, 6.2, 6.2, 1.8, 0, 17.0, -4.4, darkPad);
      addBox(group, 1.8, 3.0, 1.8, 5.0, 13.4, 0.8, stdMat(0x4ade80, 0.25));
      addBox(group, 1.6, 2.6, 1.6, -5.0, 13.4, 0.8, stdMat(0x38bdf8, 0.25));
      break;
    }
    case 'taiga': {
      // Fair Isle Crimson Winter Trapper Cap w/ Sheepskin Trim & Pom-Pom + Plush Shearling Lapels & Pine/Berry Pack
      const crimson = stdMat(0x991b1b, 0.78);
      const sheepskin = stdMat(0xede7d9, 0.92);
      const spruce = stdMat(0x2e473b, 0.82);
      addBox(head, 9.8, 2.8, 9.8, 0, 10.6, 0, crimson);
      addBox(head, 10.4, 1.7, 10.4, 0, 9.2, 0, sheepskin); // fuzzy sheepskin cap band
      addBox(head, 3.0, 2.6, 3.0, 0, 12.7, 0, sheepskin); // fluffy top pom-pom!
      // Thick sheepskin collar mantle + front V-lapel & berry basket pack
      addBox(group, 10.4, 1.9, 7.6, 0, 23.8, 0, sheepskin);
      addBox(group, 2.4, 3.6, 1.0, -2.0, 21.8, 3.9, sheepskin, [0, 0, 0.25]);
      addBox(group, 2.4, 3.6, 1.0, 2.0, 21.8, 3.9, sheepskin, [0, 0, -0.25]);
      addBox(group, 6.4, 7.0, 3.0, 0, 17.2, -4.9, leather);
      addBox(group, 4.8, 2.2, 2.4, 0, 21.5, -4.9, crimson);
      addBox(group, 2.0, 3.4, 3.2, -5.0, 13.2, 0.5, spruce);
      break;
    }
  }
}

/**
 * Adds a distinct, recognizable miniature voxel tool/prop on top of each of the 18 Workforce workstations.
 */
function buildSpecialistWorkstationProp(
  spec: SpecialistSpec,
  oakMat: THREE.MeshStandardMaterial,
  darkOakMat: THREE.MeshStandardMaterial,
  brassMat: THREE.MeshStandardMaterial,
  steelMat: THREE.MeshStandardMaterial,
  creamMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const prop = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentHex,
    roughness: 0.42,
    metalness: 0.25,
  });

  switch (spec.id) {
    case 'master_miner': {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.34), oakMat);
      handle.position.set(0, 0.02, 0.02);
      handle.rotation.y = 0.55;
      const pick = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.06), steelMat);
      pick.position.set(-0.07, 0.025, -0.1);
      pick.rotation.y = 0.55;
      const ore = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), accentMat);
      ore.position.set(0.16, 0.05, 0.12);
      prop.add(handle, pick, ore);
      break;
    }
    case 'road_engineer': {
      for (const rx of [-0.14, 0.14]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.44), steelMat);
        rail.position.set(rx, 0.045, 0);
        prop.add(rail);
      }
      for (const rz of [-0.14, 0, 0.14]) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.06), darkOakMat);
        tie.position.set(0, 0.015, rz);
        prop.add(tie);
      }
      break;
    }
    case 'landscape_architect': {
      const turf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.2), accentMat);
      turf.position.set(-0.1, 0.06, 0.04);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.04), oakMat);
      handle.position.set(0.14, 0.16, -0.04);
      handle.rotation.z = -0.25;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.04), steelMat);
      blade.position.set(0.18, 0.05, -0.04);
      prop.add(turf, handle, blade);
      break;
    }
    case 'redstone_machinist': {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.18, 0.22),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xb91c1c,
          emissiveIntensity: 0.7,
          roughness: 0.25,
        }),
      );
      lamp.position.set(0, 0.09, -0.04);
      const torch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.06), accentMat);
      torch.position.set(0.16, 0.07, 0.14);
      prop.add(lamp, torch);
      break;
    }
    case 'lumberjack': {
      const stump = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), oakMat);
      stump.position.set(0, 0.06, 0);
      const axeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.04), darkOakMat);
      axeHandle.position.set(0.02, 0.2, 0);
      axeHandle.rotation.z = -0.35;
      const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.05), steelMat);
      axeHead.position.set(-0.04, 0.15, 0);
      prop.add(stump, axeHandle, axeHead);
      break;
    }
    case 'quartermaster': {
      const em = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.12, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.22, metalness: 0.18 }),
      );
      em.position.set(-0.1, 0.06, 0.05);
      const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.1), creamMat);
      scroll.position.set(0.1, 0.025, -0.05);
      scroll.rotation.y = 0.25;
      prop.add(em, scroll);
      break;
    }
    case 'shipwright': {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.18), oakMat);
      hull.position.set(0, 0.045, 0);
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.04), darkOakMat);
      mast.position.set(0, 0.18, 0);
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.03), creamMat);
      sail.position.set(0.05, 0.22, 0.03);
      prop.add(hull, mast, sail);
      break;
    }
    case 'master_baker': {
      const loaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.11, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 }),
      );
      loaf.position.set(-0.08, 0.055, 0.06);
      const pie = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.07, 0.18),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 }),
      );
      pie.position.set(0.14, 0.035, -0.08);
      prop.add(loaf, pie);
      break;
    }
    case 'town_banker': {
      for (const [gx, gy, gz] of [
        [-0.1, 0.04, 0.04],
        [0.08, 0.04, 0.04],
        [-0.01, 0.11, 0.02],
      ]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.09), brassMat);
        bar.position.set(gx, gy, gz);
        prop.add(bar);
      }
      const gem = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.12, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.2 }),
      );
      gem.position.set(0.16, 0.06, -0.1);
      prop.add(gem);
      break;
    }
    case 'postal_carrier': {
      const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.18), creamMat);
      parcel.position.set(0, 0.06, 0);
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.23, 0.04, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }),
      );
      ribbon.position.set(0, 0.08, 0);
      prop.add(parcel, ribbon);
      break;
    }
    case 'beekeeper': {
      const jar = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.18, 0.16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2 }),
      );
      jar.position.set(-0.04, 0.09, 0.02);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), darkOakMat);
      lid.position.set(-0.04, 0.2, 0.02);
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.12), brassMat);
      comb.position.set(0.14, 0.035, 0.1);
      prop.add(jar, lid, comb);
      break;
    }
    case 'fisherman_captain': {
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.42), oakMat);
      rod.position.set(-0.06, 0.04, 0);
      rod.rotation.y = 0.45;
      const cod = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.06, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 }),
      );
      cod.position.set(0.12, 0.03, 0.1);
      prop.add(rod, cod);
      break;
    }
    case 'herbalist': {
      const flask = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.18, 0.14),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0x9f1239,
          emissiveIntensity: 0.45,
          roughness: 0.2,
        }),
      );
      flask.position.set(-0.06, 0.09, 0.02);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.14), accentMat);
      leaf.position.set(0.12, 0.03, -0.06);
      prop.add(flask, leaf);
      break;
    }
    case 'master_gardener': {
      const pot = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.14, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x9a4d34, roughness: 0.85 }),
      );
      pot.position.set(0, 0.07, 0);
      const bloom = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 }),
      );
      bloom.position.set(0, 0.2, 0);
      prop.add(pot, bloom);
      break;
    }
    case 'siege_tinker': {
      const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.16), steelMat);
      anvil.position.set(0, 0.07, 0);
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), brassMat);
      bolt.position.set(0.02, 0.16, 0.04);
      bolt.rotation.y = 0.4;
      prop.add(anvil, bolt);
      break;
    }
    case 'scout_guide': {
      const map = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.24), creamMat);
      map.position.set(0, 0.02, 0);
      const spyglass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.24), brassMat);
      spyglass.position.set(0.12, 0.07, 0.06);
      spyglass.rotation.y = -0.35;
      prop.add(map, spyglass);
      break;
    }
    case 'archivist': {
      const tome = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.2), accentMat);
      tome.position.set(-0.04, 0.03, 0.02);
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.16), creamMat);
      page.position.set(-0.04, 0.07, 0.02);
      const quill = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.04), creamMat);
      quill.position.set(0.16, 0.09, -0.06);
      quill.rotation.z = 0.28;
      prop.add(tome, page, quill);
      break;
    }
    default: {
      // alchemist / arcane lectern
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.22), darkOakMat);
      cover.position.set(0, 0.03, 0);
      cover.rotation.x = -0.14;
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.035, 0.18), creamMat);
      pages.position.set(0, 0.055, 0);
      pages.rotation.x = -0.14;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x6b21a8,
          emissiveIntensity: 0.55,
          roughness: 0.18,
        }),
      );
      gem.position.set(0, 0.18, -0.02);
      prop.add(cover, pages, gem);
      break;
    }
  }
  return prop;
}

/**
 * Mounts distinct multi-part 3D voxel headgear, eyewear, shoulder armor, toolbelts,
 * packs, and slung job tools in Villager local pixel units (1 unit = 1 MC pixel)
 * directly onto `villager.head` (rotates with head bob) and `villager.group`.
 */
function attachSpecialistUniformGear(
  villager: { group: THREE.Group; head: THREE.Group },
  spec: SpecialistSpec,
  sharedGeo: THREE.BoxGeometry,
  matCache: Map<string, THREE.MeshStandardMaterial>,
) {
  const stdMat = (
    color: number | string,
    opts?: { roughness?: number; metalness?: number; emissive?: number | string; emissiveIntensity?: number; transparent?: boolean; opacity?: number },
  ) => {
    const key = `${color}|${opts?.roughness ?? 0.72}|${opts?.metalness ?? 0.08}|${opts?.emissive ?? ''}|${opts?.opacity ?? 1}`;
    const existing = matCache.get(key);
    if (existing) return existing;
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts?.roughness ?? 0.72,
      metalness: opts?.metalness ?? 0.08,
      emissive: opts?.emissive !== undefined ? new THREE.Color(opts.emissive) : 0x000000,
      emissiveIntensity: opts?.emissiveIntensity ?? (opts?.emissive !== undefined ? 0.65 : 0),
      transparent: opts?.transparent ?? false,
      opacity: opts?.opacity ?? 1,
    });
    matCache.set(key, m);
    return m;
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rot?: [number, number, number],
  ) => {
    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(mesh);
    return mesh;
  };

  const { group, head } = villager;
  const oak = stdMat(0x9b703d, { roughness: 0.85 });
  const darkOak = stdMat(0x4a2e16, { roughness: 0.86 });
  const leather = stdMat(0x6e4323, { roughness: 0.82 });
  const brass = stdMat(0xeab308, { roughness: 0.3, metalness: 0.76 });
  const steel = stdMat(0x94a3b8, { roughness: 0.32, metalness: 0.72 });
  const darkIron = stdMat(0x334155, { roughness: 0.42, metalness: 0.58 });
  const cream = stdMat(0xf8fafc, { roughness: 0.78 });

  switch (spec.id) {
    case 'master_miner': {
      // Ribbed yellow hard hat + brim + bright glowing headlamp + mining backpack w/ strapped pickaxe
      const yellow = stdMat(0xeab308, { roughness: 0.45, metalness: 0.12 });
      const glow = stdMat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.85, roughness: 0.25 });
      addBox(head, 9.6, 2.2, 9.6, 0, 10.7, 0, yellow);
      addBox(head, 2.4, 1.0, 9.8, 0, 11.9, 0, stdMat(0xca8a04, { roughness: 0.48 }));
      addBox(head, 9.8, 0.8, 3.0, 0, 8.7, 4.4, yellow); // front visor
      addBox(head, 3.2, 2.2, 1.3, 0, 10.2, 4.9, darkIron); // lamp housing
      addBox(head, 2.0, 1.4, 0.6, 0, 10.2, 5.5, glow); // glowing beam
      // Leather mining pack + gold ore lump + crossed pickaxe
      addBox(group, 6.2, 7.6, 2.8, 0, 17.5, -4.8, leather);
      addBox(group, 2.2, 1.8, 1.2, 1.6, 20.5, -5.8, brass);
      addBox(group, 1.0, 12.0, 1.0, -2.2, 19.5, -6.3, oak, [0, 0, -0.45]);
      addBox(group, 5.8, 1.2, 1.2, 0.2, 24.0, -6.3, steel, [0, 0, -0.45]);
      break;
    }
    case 'road_engineer': {
      // Safety-orange hard hat w/ silver reflection band + neon-lime vest pads + rolled blueprint cylinder
      const orange = stdMat(0xf97316, { roughness: 0.42, metalness: 0.1 });
      const hiVis = stdMat(0x84cc16, { roughness: 0.55 });
      const cyanReflect = stdMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.3 });
      addBox(head, 9.8, 2.2, 9.8, 0, 10.7, 0, orange);
      addBox(head, 10.0, 0.7, 10.0, 0, 9.6, 0, cyanReflect);
      addBox(head, 9.6, 0.8, 2.8, 0, 8.6, 4.3, orange);
      // Shoulder safety straps + rolled rail blueprint tube on back
      addBox(group, 2.4, 1.0, 6.8, -3.5, 24.2, 0, hiVis);
      addBox(group, 2.4, 1.0, 6.8, 3.5, 24.2, 0, hiVis);
      addBox(group, 2.2, 11.5, 2.2, 2.0, 18.0, -4.9, stdMat(0x1d4ed8, { roughness: 0.6 }), [0, 0, 0.48]);
      addBox(group, 1.8, 12.2, 1.8, 2.0, 18.0, -4.9, cream, [0, 0, 0.48]);
      // Side hammer loop
      addBox(group, 1.4, 3.2, 1.4, -5.0, 12.8, 0.6, darkOak);
      addBox(group, 1.8, 1.4, 2.6, -5.0, 14.2, 0.6, steel);
      break;
    }
    case 'landscape_architect': {
      // Wide botanical ranger hat w/ leaf sprig + shoulder satchel + hip trowel & sapling bundle
      const moss = stdMat(0x4d7c0f, { roughness: 0.78 });
      const leaf = stdMat(0x84cc16, { roughness: 0.72 });
      const terracotta = stdMat(0x9a3412, { roughness: 0.85 });
      addBox(head, 13.6, 0.8, 13.6, 0, 8.9, 0, moss);
      addBox(head, 9.2, 2.4, 9.2, 0, 10.4, 0, stdMat(0x3f6212, { roughness: 0.8 }));
      addBox(head, 2.2, 2.4, 1.0, -4.6, 10.6, 1.8, leaf, [0, 0, 0.3]);
      // Gardener hip bag & trowel
      addBox(group, 2.2, 4.2, 4.0, 5.1, 13.0, 0.4, terracotta);
      addBox(group, 1.0, 3.4, 1.4, -5.0, 13.5, 0.8, steel);
      addBox(group, 0.9, 2.2, 0.9, -5.0, 15.8, 0.8, oak);
      // Leaf-filled wicker basket on back
      addBox(group, 6.4, 6.4, 3.2, 0, 17.5, -5.0, oak);
      addBox(group, 5.2, 2.4, 2.6, 0, 21.2, -5.0, leaf);
      break;
    }
    case 'redstone_machinist': {
      // Copper forehead welding goggles w/ glowing cyan lenses + dual redstone power capacitor pack + antenna
      const copper = stdMat(0xc2410c, { roughness: 0.35, metalness: 0.65 });
      const lens = stdMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.75, roughness: 0.18 });
      const redGlow = stdMat(0xef4444, { emissive: 0xdc2626, emissiveIntensity: 0.9, roughness: 0.25 });
      // Goggle strap & dual eyepieces on forehead
      addBox(head, 9.6, 1.4, 9.6, 0, 8.2, 0, darkIron);
      addBox(head, 2.8, 2.4, 1.4, -2.1, 8.2, 4.8, brass);
      addBox(head, 2.8, 2.4, 1.4, 2.1, 8.2, 4.8, brass);
      addBox(head, 1.8, 1.6, 0.5, -2.1, 8.2, 5.4, lens);
      addBox(head, 1.8, 1.6, 0.5, 2.1, 8.2, 5.4, lens);
      // Top copper dome antenna
      addBox(head, 1.0, 3.4, 1.0, 2.8, 11.8, -1.6, copper);
      addBox(head, 1.5, 1.5, 1.5, 2.8, 13.8, -1.6, redGlow);
      // Redstone reactor backpack
      addBox(group, 6.8, 8.2, 3.2, 0, 17.5, -5.0, darkIron);
      addBox(group, 3.6, 4.6, 1.0, 0, 17.6, -6.5, redGlow);
      addBox(group, 1.6, 9.4, 1.6, -2.8, 18.0, -5.5, copper);
      addBox(group, 1.6, 9.4, 1.6, 2.8, 18.0, -5.5, copper);
      break;
    }
    case 'lumberjack': {
      // Crimson fur-lined woodsman cap w/ thick side ear-flaps + strapped felling axe across back + belt pouch
      const plaidRed = stdMat(0xb91c1c, { roughness: 0.78 });
      const fur = stdMat(0xd6b48a, { roughness: 0.92 });
      addBox(head, 9.6, 2.6, 9.6, 0, 10.6, 0, plaidRed);
      addBox(head, 9.8, 1.6, 2.0, 0, 8.8, 4.2, fur); // fluffy fur visor
      addBox(head, 1.2, 5.2, 3.4, -4.8, 6.4, 0, plaidRed); // right earflap
      addBox(head, 1.2, 5.2, 3.4, 4.8, 6.4, 0, plaidRed); // left earflap
      // Diagonal big double-bit felling axe on back
      addBox(group, 1.2, 16.5, 1.2, 0, 17.5, -4.8, oak, [0, 0, 0.58]);
      addBox(group, 4.2, 3.4, 1.4, -3.5, 22.8, -4.9, steel, [0, 0, 0.58]);
      addBox(group, 2.2, 3.4, 2.8, 5.0, 13.0, 0.5, leather);
      break;
    }
    case 'quartermaster': {
      // Peaked navy-and-gold Guild Courier officer cap + heavy cargo pack + brass seal shoulder pads
      const navy = stdMat(0x1e293b, { roughness: 0.72 });
      const crimson = stdMat(0xb91c1c, { roughness: 0.72 });
      const emerald = stdMat(0x10b981, { roughness: 0.25, metalness: 0.2 });
      addBox(head, 9.6, 2.4, 9.8, 0, 10.7, -0.2, navy);
      addBox(head, 8.6, 0.8, 3.0, 0, 8.6, 4.5, darkIron); // shiny visor
      addBox(head, 2.0, 1.8, 0.8, 0, 10.4, 4.9, brass);
      addBox(group, 2.2, 1.2, 6.6, -3.8, 24.1, 0, crimson); // epaulettes
      addBox(group, 2.2, 1.2, 6.6, 3.8, 24.1, 0, crimson);
      // Ledger & cargo backpack + emerald seal
      addBox(group, 6.6, 7.8, 3.2, 0, 17.2, -5.0, leather);
      addBox(group, 2.4, 2.4, 0.8, 0, 18.0, -6.7, emerald);
      break;
    }
    case 'shipwright': {
      // Tall white naval captain cap w/ dark visor & gold anchor crest + coiled mooring rope pack
      const navy = stdMat(0x0f172a, { roughness: 0.75 });
      const hemp = stdMat(0xc8a464, { roughness: 0.9 });
      addBox(head, 10.2, 2.6, 10.2, 0, 11.2, -0.3, cream);
      addBox(head, 9.4, 1.2, 9.4, 0, 9.6, 0, navy);
      addBox(head, 8.4, 0.8, 3.2, 0, 8.8, 4.5, navy);
      addBox(head, 2.0, 1.8, 0.8, 0, 10.8, 4.9, brass);
      // Coiled rope ring + miniature mallet on hip
      addBox(group, 5.2, 5.2, 2.2, 0, 17.5, -4.7, hemp);
      addBox(group, 2.2, 2.2, 2.4, 0, 17.5, -5.1, stdMat(0x164e63));
      addBox(group, 1.2, 4.2, 1.2, -5.0, 13.0, 0.6, darkOak);
      addBox(group, 1.8, 1.8, 3.0, -5.0, 15.0, 0.6, oak);
      break;
    }
    case 'master_baker': {
      // Puffy tall white pleated Chef Toque hat + waist wooden rolling pin & pastry apron pouch
      addBox(head, 9.2, 1.6, 9.2, 0, 9.9, 0, cream);
      addBox(head, 10.8, 3.6, 10.8, 0, 12.2, 0, cream); // puffy toque mushroom crown
      addBox(head, 9.6, 1.4, 9.6, 0, 14.3, 0, stdMat(0xf1f5f9, { roughness: 0.8 }));
      // Wooden rolling pin tucked cleanly at hip belt
      addBox(group, 1.6, 6.4, 1.6, -5.0, 13.6, 0.6, oak, [0.22, 0, 0]);
      addBox(group, 1.1, 8.4, 1.1, -5.0, 13.6, 0.6, darkOak, [0.22, 0, 0]);
      // Warm flour sack slung on back
      addBox(group, 6.0, 6.6, 2.8, 0, 16.8, -4.7, stdMat(0xeadac0, { roughness: 0.88 }));
      break;
    }
    case 'town_banker': {
      // Iconic tall Silk Top Hat w/ Emerald Ribbon + 3D Brass Monocle + Gold Bullion Case
      const silk = stdMat(0x18181b, { roughness: 0.55 });
      const emRibbon = stdMat(0x10b981, { roughness: 0.45 });
      addBox(head, 11.4, 0.8, 11.4, 0, 9.9, 0, silk); // top hat brim
      addBox(head, 8.2, 1.4, 8.2, 0, 11.0, 0, emRibbon); // emerald sash
      addBox(head, 8.0, 4.6, 8.0, 0, 13.8, 0, silk); // tall silk crown
      // 3D Gold Monocle over right eye + gold chain
      addBox(head, 2.4, 2.4, 0.8, -2.0, 4.6, 4.7, brass);
      addBox(head, 0.6, 3.0, 0.5, -3.1, 2.5, 4.7, brass);
      // Vault coin briefcase at hip
      addBox(group, 2.2, 4.6, 5.2, 5.1, 13.0, 0.4, darkOak);
      addBox(group, 2.4, 1.0, 1.8, 5.1, 15.2, 0.4, brass);
      break;
    }
    case 'postal_carrier': {
      // Winged Cobalt Postman Cap + Large Cross-Body Leather Mail Satchel stuffed with white envelopes!
      const cobalt = stdMat(0x1d4ed8, { roughness: 0.65 });
      const goldWing = stdMat(0xfbbf24, { roughness: 0.35, metalness: 0.6 });
      addBox(head, 9.4, 2.2, 9.8, 0, 10.6, -0.2, cobalt);
      addBox(head, 8.4, 0.7, 2.8, 0, 8.6, 4.4, stdMat(0x0f172a));
      addBox(head, 2.6, 1.2, 0.8, 0, 10.4, 4.9, goldWing);
      // Side wings on cap
      addBox(head, 0.8, 1.8, 3.0, -4.9, 10.4, 0.6, cream);
      addBox(head, 0.8, 1.8, 3.0, 4.9, 10.4, 0.6, cream);
      // Big hip mailbag overflowing with envelopes + red wax-seal parcel
      addBox(group, 2.6, 5.8, 5.4, -5.2, 13.2, 0.3, leather);
      addBox(group, 1.8, 2.2, 4.2, -5.1, 16.4, 0.4, cream);
      addBox(group, 1.9, 1.0, 1.2, -5.2, 16.4, 1.0, stdMat(0xdc2626));
      break;
    }
    case 'beekeeper': {
      // Wide straw brim (already shown via buildVillagerModel showStrawHat=true) + hanging protective veil rim + copper smoker!
      const straw = stdMat(0xd9ba57, { roughness: 0.88 });
      const veil = stdMat(0xfefce8, { roughness: 0.9, transparent: true, opacity: 0.42 });
      const honey = stdMat(0xf59e0b, { roughness: 0.25 });
      addBox(head, 9.4, 2.6, 9.4, 0, 10.4, 0, straw);
      addBox(head, 12.6, 2.6, 0.4, 0, 6.2, 5.8, veil); // front sheer drop veil
      // Copper smoker canister w/ bellows at side waist + honey jar
      addBox(group, 2.4, 4.8, 2.4, 5.1, 13.2, 0.5, stdMat(0xb45309, { metalness: 0.55, roughness: 0.35 }));
      addBox(group, 1.4, 2.2, 1.4, 5.1, 16.4, 0.5, darkIron);
      addBox(group, 2.0, 2.8, 2.0, -5.0, 13.4, 0.4, honey);
      break;
    }
    case 'fisherman_captain': {
      // Bright yellow wide Sou'wester sloped rain hat + deep green deck pack w/ fishing rod over shoulder
      const oilYellow = stdMat(0xeab308, { roughness: 0.45 });
      addBox(head, 11.8, 0.9, 12.6, 0, 8.9, -0.6, oilYellow); // wider rear rain-gutter brim!
      addBox(head, 9.2, 2.6, 9.2, 0, 10.5, 0, oilYellow);
      addBox(head, 1.2, 15.0, 1.2, -2.5, 21.0, -4.8, oak, [0.18, 0, 0.38]); // tall fishing rod
      addBox(group, 2.2, 5.2, 4.4, 5.0, 13.0, 0.4, stdMat(0x14532d, { roughness: 0.8 }));
      break;
    }
    case 'herbalist': {
      // Pointed stepped mossy witch/botanist hat + glowing red/cyan potion flasks on hip + herb basket
      const forest = stdMat(0x14532d, { roughness: 0.82 });
      const rose = stdMat(0xf43f5e, { emissive: 0x9f1239, emissiveIntensity: 0.5, roughness: 0.22 });
      const aqua = stdMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.22 });
      addBox(head, 12.8, 0.8, 12.8, 0, 9.2, 0, forest);
      addBox(head, 8.4, 2.4, 8.4, 0, 10.8, 0, forest);
      addBox(head, 5.6, 2.4, 5.6, 0, 13.0, -0.2, stdMat(0x166534));
      addBox(head, 2.8, 2.2, 2.8, 0, 15.1, -0.5, forest);
      // Glowing side vials
      addBox(group, 1.6, 2.8, 1.6, -5.0, 13.6, 1.2, rose);
      addBox(group, 1.6, 2.8, 1.6, 5.0, 13.6, 1.2, aqua);
      addBox(group, 5.8, 5.6, 2.8, 0, 17.0, -4.8, oak);
      break;
    }
    case 'master_gardener': {
      // Straw sun hat (wide brim already added) decorated with bright pink/yellow flowers + watering can/pack!
      const blossom = stdMat(0xf472b6, { roughness: 0.55 });
      const daisy = stdMat(0xfde047, { roughness: 0.55 });
      const terracotta = stdMat(0xb45309, { roughness: 0.82 });
      addBox(head, 9.2, 2.4, 9.2, 0, 10.3, 0, stdMat(0xd9ba57, { roughness: 0.88 }));
      addBox(head, 2.0, 2.0, 1.0, -3.2, 9.2, 5.8, blossom); // flower pinned on hat brim
      addBox(head, 1.6, 1.6, 1.0, 3.0, 9.1, 5.8, daisy);
      addBox(group, 2.6, 3.8, 4.4, 5.2, 13.2, 0.4, steel); // tin watering can at hip
      addBox(group, 5.8, 6.2, 3.0, 0, 17.0, -4.8, terracotta);
      break;
    }
    case 'siege_tinker': {
      // Riveted iron half-helm w/ fiery orange plume + heavy orange shoulder pauldrons + bolt quiver!
      const fiery = stdMat(0xea580c, { roughness: 0.55 });
      addBox(head, 9.6, 2.6, 9.6, 0, 10.6, 0, steel);
      addBox(head, 1.8, 2.8, 7.6, 0, 12.6, 0, fiery); // crest plume!
      addBox(head, 1.6, 3.0, 1.0, 0, 7.6, 4.8, darkIron); // iron noseguard
      // Heavy siege shoulder pauldrons
      addBox(group, 3.0, 2.2, 7.4, -4.4, 23.6, 0, fiery);
      addBox(group, 3.0, 2.2, 7.4, 4.4, 23.6, 0, fiery);
      // Crossbow bolt quiver on back w/ gold fletching tips
      addBox(group, 3.4, 8.8, 2.6, -2.2, 18.2, -4.8, leather, [0, 0, -0.35]);
      addBox(group, 1.0, 2.0, 1.0, -4.2, 22.8, -4.8, brass, [0, 0, -0.35]);
      addBox(group, 1.0, 2.0, 1.0, -2.6, 23.2, -4.8, cream, [0, 0, -0.35]);
      break;
    }
    case 'scout_guide': {
      // Layered violet Ranger Cowl/Hood + Shoulder Cape + Brass Spyglass & Bedroll Pack
      const violet = stdMat(0x5b21b6, { roughness: 0.78 });
      const deepViolet = stdMat(0x4c1d95, { roughness: 0.82 });
      addBox(head, 9.8, 2.4, 10.2, 0, 10.4, -0.4, deepViolet);
      addBox(head, 6.4, 1.6, 6.8, 0, 12.0, -1.6, violet); // pointed hood peak in back
      // Asymmetric shoulder mantle + bedroll + spyglass
      addBox(group, 9.8, 1.4, 7.2, 0, 23.8, -0.4, deepViolet);
      addBox(group, 7.4, 9.0, 1.0, 0, 16.5, -4.1, violet); // flowing ranger cloak!
      addBox(group, 7.2, 2.4, 2.4, 0, 22.4, -5.0, leather);
      addBox(group, 1.4, 1.4, 4.8, 5.0, 13.4, 0.8, brass);
      break;
    }
    case 'archivist': {
      // Velvety plum Scholar Beret + 3D Gold-Rimmed Reading Spectacles + Stacked Book Backpack & Quill
      const plum = stdMat(0x581c87, { roughness: 0.72 });
      const tomeRed = stdMat(0x7f1d1d, { roughness: 0.72 });
      addBox(head, 10.6, 2.2, 10.6, 0, 10.8, 0, plum, [0.06, 0, 0.12]);
      addBox(head, 2.0, 1.2, 2.0, 0, 12.0, 0, brass);
      // Crisp 3D gold reading spectacles on face!
      addBox(head, 2.8, 2.2, 0.7, -2.0, 4.6, 4.7, brass);
      addBox(head, 2.8, 2.2, 0.7, 2.0, 4.6, 4.7, brass);
      addBox(head, 1.4, 0.6, 0.7, 0, 4.8, 4.7, brass);
      // Book & scroll satchel on back + upright white quill
      addBox(group, 6.2, 7.4, 2.8, 0, 17.0, -4.8, leather);
      addBox(group, 5.2, 1.8, 2.6, 0, 21.4, -4.8, tomeRed);
      addBox(group, 0.9, 5.6, 0.9, 3.8, 21.6, -4.8, cream, [0, 0, -0.25]);
      break;
    }
    default: {
      // Alchemist: Tall Pointed Enchanted Wizard Hat w/ Gold Trim + Glowing Crystal Wand/Staff on Back!
      const indigo = stdMat(0x312e81, { roughness: 0.68 });
      const amethyst = stdMat(0xc084fc, { emissive: 0x9333ea, emissiveIntensity: 0.85, roughness: 0.2 });
      addBox(head, 13.4, 0.8, 13.4, 0, 9.2, 0, indigo);
      addBox(head, 9.0, 2.4, 9.0, 0, 10.6, 0, stdMat(0x4c1d95));
      addBox(head, 8.8, 0.9, 8.8, 0, 10.2, 0, brass); // gold hatband
      addBox(head, 6.2, 3.2, 6.2, -0.4, 13.2, -0.5, indigo, [-0.14, 0, 0.1]);
      addBox(head, 3.4, 3.4, 3.4, -1.0, 16.0, -1.2, indigo, [-0.25, 0, 0.16]);
      // Arcanist crystal staff strapped diagonally on back + glowing waist potion flasks
      addBox(group, 1.1, 18.0, 1.1, 0.6, 17.5, -4.8, darkOak, [0, 0, -0.35]);
      addBox(group, 2.6, 2.8, 2.6, 3.6, 25.4, -4.8, amethyst, [0, 0, -0.35]);
      addBox(group, 1.8, 2.8, 1.8, -5.0, 13.4, 1.0, stdMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.55 }));
      addBox(group, 1.8, 2.8, 1.8, 5.0, 13.4, 1.0, amethyst);
      break;
    }
  }
}

function attachArchitectUniformGear(
  villager: { group: THREE.Group; head: THREE.Group },
  role: 'grand_architect' | 'architect_mason',
) {
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb252, roughness: 0.3, metalness: 0.72 });
  const navy = new THREE.MeshStandardMaterial({ color: 0x152a3d, roughness: 0.75 });
  const parchment = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.85 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x6e4a2a, roughness: 0.84 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9fa8b3, roughness: 0.35, metalness: 0.68 });

  const addBox = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
  };

  if (role === 'grand_architect') {
    // Peaked Master Architect Cap w/ gold band & rolled master blueprint pack
    addBox(villager.head, 9.8, 2.4, 9.8, 0, 10.6, 0, navy);
    addBox(villager.head, 9.9, 0.8, 9.9, 0, 9.6, 0, brass);
    addBox(villager.head, 8.6, 0.7, 2.8, 0, 8.7, 4.4, navy);
    addBox(villager.group, 6.4, 7.6, 2.8, 0, 17.5, -4.7, navy);
    addBox(villager.group, 2.0, 10.5, 2.0, 2.6, 18.2, -5.0, parchment);
  } else {
    // Architect Mason visor cap + heavy stone pouch & mallet
    addBox(villager.head, 9.4, 2.2, 9.4, 0, 10.5, 0, leather);
    addBox(villager.head, 8.4, 0.7, 2.8, 0, 8.6, 4.3, steel);
    addBox(villager.group, 5.8, 6.2, 2.8, 0, 17.0, -4.7, leather);
    addBox(villager.group, 1.4, 4.2, 1.4, -5.0, 13.0, 0.6, leather);
    addBox(villager.group, 2.0, 1.6, 2.8, -5.0, 15.0, 0.6, steel);
  }
}

/**
 * 1. Grand Workforce Guild Promenade (Row 6, z = 27.4) housing all 18 Specialist Villager avatars
 * wearing their authentic 64×64 profession robe overlays beside all 18 textured workstations.
 */
export function buildWorkforceGuildPromenade(
  darkMode: boolean,
  anisotropy: number,
  maleBaseCanvas: HTMLCanvasElement,
): {
  group: THREE.Group;
  heads: THREE.Group[];
  hitSpecs: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    meta: HitMetadata;
  }>;
  lanternMats: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();
  const heads: THREE.Group[] = [];
  const hitSpecs: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    meta: HitMetadata;
  }> = [];
  const lanternMats: THREE.MeshStandardMaterial[] = [];

  const cobbleMat = makeMcMat(mcCobbleTex(801, 2, 1), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(803, 2, 1), { roughness: 0.9 });
  const oakMat = makeMcMat(mcOakPlankTex(805), { roughness: 0.86 });
  const darkOakMat = makeMcMat(mcDarkOakTex(807), { roughness: 0.88 });
  const brassMat = makeMcMat(mcBrassTex(809), { roughness: 0.3, metalness: 0.75 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, roughness: 0.28, metalness: 0.78 });
  const creamMat = makeMcMat(mcWoolTex(811), { roughness: 0.9 });

  const guildLayout: Record<WorkforceGuild, { x: number; z: number; width: number; depth: number; camPos: [number, number, number]; camTarget: [number, number, number] }> = {
    engineering: { x: -22.8, z: 27.4, width: 12.6, depth: 4.8, camPos: [-22.8, 5.2, 36.8], camTarget: [-22.8, 1.15, 27.4] },
    logistics: { x: -7.4, z: 27.4, width: 12.6, depth: 4.8, camPos: [-7.4, 5.2, 36.8], camTarget: [-7.4, 1.15, 27.4] },
    nature: { x: 6.8, z: 27.4, width: 10.2, depth: 4.8, camPos: [6.8, 4.8, 35.8], camTarget: [6.8, 1.15, 27.4] },
    defense: { x: 20.6, z: 27.4, width: 10.2, depth: 4.8, camPos: [20.6, 4.8, 35.8], camTarget: [20.6, 1.15, 27.4] },
  };

  const specGeo = new THREE.BoxGeometry(1, 1, 1);
  const specMats = new Map<string, THREE.MeshStandardMaterial>();

  for (const guild of WORKFORCE_GUILDS) {
    const cfg = guildLayout[guild.id];
    const specs = SPECIALIST_SPECS.filter((s) => s.guild === guild.id);
    const pavilion = new THREE.Group();
    pavilion.position.set(cfg.x, 0, cfg.z);

    const guildAccentMat = new THREE.MeshStandardMaterial({
      color: guild.accentHex,
      roughness: 0.48,
      metalness: 0.2,
    });

    // Stepped cobble & stone terrace
    const outerPad = new THREE.Mesh(new THREE.BoxGeometry(cfg.width, 0.12, cfg.depth), cobbleMat);
    outerPad.position.set(0, 0.06, 0);
    outerPad.receiveShadow = true;
    const innerPad = new THREE.Mesh(new THREE.BoxGeometry(cfg.width - 0.55, 0.08, cfg.depth - 0.55), stoneMat);
    innerPad.position.set(0, 0.16, 0);
    innerPad.receiveShadow = true;
    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(cfg.width - 0.6, 0.04, 0.22), guildAccentMat);
    frontTrim.position.set(0, 0.21, cfg.depth * 0.5 - 0.4);
    pavilion.add(outerPad, innerPad, frontTrim);

    // Timber backdrop header rail + Guild banner standards at ends
    for (const side of [-1, 1]) {
      const postX = side * (cfg.width * 0.5 - 0.45);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 0.18), darkOakMat);
      post.position.set(postX, 1.32, -cfg.depth * 0.5 + 0.45);
      post.castShadow = true;
      const lantern = createLanternHead(darkMode, 0.72);
      lantern.group.position.set(postX, 2.52, -cfg.depth * 0.5 + 0.45);
      lanternMats.push(lantern.glassMat);
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.08), guildAccentMat);
      banner.position.set(postX, 1.65, -cfg.depth * 0.5 + 0.58);
      pavilion.add(post, lantern.group, banner);
    }
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(cfg.width - 0.75, 0.16, 0.16), darkOakMat);
    headerBeam.position.set(0, 2.45, -cfg.depth * 0.5 + 0.45);
    headerBeam.castShadow = true;
    const crestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 0.18), guildAccentMat);
    crestPlate.position.set(0, 2.45, -cfg.depth * 0.5 + 0.48);
    pavilion.add(headerBeam, crestPlate);

    // Evenly place all guild specialists + their workstations
    const count = specs.length;
    const spacing = 2.26;
    const startX = -((count - 1) * spacing) / 2;

    specs.forEach((spec, idx) => {
      const sx = startX + idx * spacing;

      // 1. Authentic textured Workstation Cube (z = -0.92)
      const topCanvas = renderWorkforceTextureCanvas(`ws_${spec.workstationId}_top`);
      const sideCanvas = renderWorkforceTextureCanvas(`ws_${spec.workstationId}_side`);
      const topMat = makeMcMat(makeCanvasTex(topCanvas, anisotropy), { roughness: 0.72 });
      const sideMat = makeMcMat(makeCanvasTex(sideCanvas, anisotropy), { roughness: 0.84 });

      const wsGroup = new THREE.Group();
      wsGroup.position.set(sx, 0.2, -0.92);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.76), darkOakMat);
      foot.position.y = 0.03;
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.64, 0.7),
        [sideMat, sideMat, topMat, darkOakMat, sideMat, sideMat],
      );
      cube.position.y = 0.35;
      cube.castShadow = true;
      cube.receiveShadow = true;
      const propGroup = buildSpecialistWorkstationProp(spec, oakMat, darkOakMat, brassMat, steelMat, creamMat);
      propGroup.position.y = 0.67;
      wsGroup.add(foot, cube, propGroup);
      pavilion.add(wsGroup);

      // 2. Specialist Villager Avatar wearing real 64×64 Job Uniform Overlay (z = +0.76)
      const overlayRaw = renderWorkforceTextureCanvas(`villager_${spec.id}`);
      const { baseCanvas, overlayCanvas } = createCompositedVillagerCanvases(maleBaseCanvas, overlayRaw);
      const baseTex = makeCanvasTex(baseCanvas, anisotropy);
      const overlayTex = makeCanvasTex(overlayCanvas, anisotropy);
      const showStrawHat = spec.id === 'beekeeper' || spec.id === 'master_gardener';
      const villager = buildVillagerModel(baseTex, overlayTex, showStrawHat);
      attachSpecialistUniformGear(villager, spec, specGeo, specMats);
      villager.group.scale.setScalar(0.048);
      villager.group.position.set(sx, 0.2, 0.76);
      villager.group.rotation.y = Math.sin(idx * 1.3 + cfg.x * 0.1) * 0.16;

      const shadowDisc = createContactShadow(0.28);
      shadowDisc.position.set(sx, 0.212, 0.76);
      pavilion.add(shadowDisc, villager.group);
      if (villager.head) heads.push(villager.head);

      // 3. Per-specialist hover hit box so hovering ANY villager reveals their exact job uniform & station
      hitSpecs.push({
        x: cfg.x + sx,
        y: 1.3,
        z: cfg.z,
        w: 2.1,
        h: 2.6,
        d: cfg.depth - 0.3,
        meta: {
          focus: 'workforce',
          title: `${spec.name} · ${spec.subtitle}`,
          subtitle: `${guild.shortLabel} Guild · Workstation: ${spec.workstationName} · ${spec.primaryAction}`,
          cameraPos: cfg.camPos,
          cameraTarget: cfg.camTarget,
        },
      });
    });

    group.add(pavilion);
  }

  return { group, heads, hitSpecs, lanternMats };
}

/**
 * 2. Workforce Guild Hall & Codex Plaza (Row 3 east wing, x = 17.6, z = 2.0):
 * Central Guild Crest Banner, rotating Workforce Codex book, and 4 Guild Emblem Standards.
 */
export function buildWorkforceGuildHallShrine(
  darkMode: boolean,
  anisotropy: number,
): {
  group: THREE.Group;
  codexMesh: THREE.Mesh;
  lanternMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const cobbleMat = makeMcMat(mcCobbleTex(821), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(823), { roughness: 0.9 });
  const darkOakMat = makeMcMat(mcDarkOakTex(825), { roughness: 0.88 });
  const brassMat = makeMcMat(mcBrassTex(827), { roughness: 0.3, metalness: 0.76 });

  const outer = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 3.6), cobbleMat);
  outer.position.set(0, 0.06, 0);
  outer.receiveShadow = true;
  const inner = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 3.1), stoneMat);
  inner.position.set(0, 0.16, 0);
  inner.receiveShadow = true;
  group.add(outer, inner);

  // Back center Guild Banner & Lantern
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.6), stoneMat);
  pedestal.position.set(0, 0.31, -0.82);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.55, 0.2), darkOakMat);
  post.position.set(0, 1.2, -0.82);
  post.castShadow = true;
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.1), brassMat);
  crossbar.position.set(0, 1.72, -0.7);
  const iconTex = makeCanvasTex(renderWorkforceTextureCanvas('icon'), anisotropy);
  const backMat = makeMcMat(mcFabricTex('#182a42', '#0f1c2e', '#243c5c', 829), { roughness: 0.84 });
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.7, 0.06),
    [backMat, backMat, backMat, backMat, makeMcMat(iconTex, { roughness: 0.68 }), backMat],
  );
  banner.position.set(0, 1.35, -0.68);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), stoneMat);
  cap.position.set(0, 2.02, -0.82);
  const lantern = createLanternHead(darkMode, 0.9);
  lantern.group.position.set(0, 2.06, -0.82);
  group.add(pedestal, post, crossbar, banner, cap, lantern.group);

  // Center front Codex Lectern + spinning Workforce Codex tome
  const codexBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.68), darkOakMat);
  codexBase.position.set(0, 0.53, 0.24);
  codexBase.castShadow = true;
  const codexTrim = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.74), brassMat);
  codexTrim.position.set(0, 0.88, 0.24);
  const codexTex = makeCanvasTex(renderWorkforceTextureCanvas('workforce_codex'), anisotropy);
  const codexMat = new THREE.MeshStandardMaterial({
    map: codexTex,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    roughness: 0.32,
  });
  const codexMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), codexMat);
  codexMesh.position.set(0, 1.36, 0.24);
  group.add(codexBase, codexTrim, codexMesh);

  // 4 Corner Guild Shield Standards
  const corners: Array<[number, number, string]> = [
    [-1.18, -0.95, WORKFORCE_GUILDS[0].accentHex],
    [1.18, -0.95, WORKFORCE_GUILDS[1].accentHex],
    [-1.18, 0.95, WORKFORCE_GUILDS[2].accentHex],
    [1.18, 0.95, WORKFORCE_GUILDS[3].accentHex],
  ];
  for (const [cx, cz, hex] of corners) {
    const sPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), darkOakMat);
    sPost.position.set(cx, 0.77, cz);
    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.44, 0.08),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42, metalness: 0.22 }),
    );
    shield.position.set(cx, 1.05, cz + 0.08);
    group.add(sPost, shield);
  }

  return { group, codexMesh, lanternMat: lantern.glassMat };
}

/**
 * 3. Grand Architect Actors (Grand Architect + Architect Mason in 64x64 uniforms),
 * textured Drafting Table & Supply Depot blocks, plus rotating Architect Codex & Blueprint Scroll.
 */
export function buildArchitectActorsAndStations(
  anisotropy: number,
  maleBaseCanvas: HTMLCanvasElement,
): {
  group: THREE.Group;
  heads: THREE.Group[];
  spinningItems: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const heads: THREE.Group[] = [];
  const spinningItems: THREE.Mesh[] = [];

  const darkOakMat = makeMcMat(mcDarkOakTex(841), { roughness: 0.88 });
  const brassMat = makeMcMat(mcBrassTex(843), { roughness: 0.3, metalness: 0.76 });

  // Textured Drafting Table (left wing)
  const draftTop = makeMcMat(makeCanvasTex(renderArchitectTextureCanvas('drafting_table_top'), anisotropy), { roughness: 0.72 });
  const draftSide = makeMcMat(makeCanvasTex(renderArchitectTextureCanvas('drafting_table_side'), anisotropy), { roughness: 0.84 });
  const draftBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.74, 0.85),
    [draftSide, draftSide, draftTop, darkOakMat, draftSide, draftSide],
  );
  draftBlock.position.set(-2.95, 0.83, 1.82);
  draftBlock.rotation.y = 0.22;
  draftBlock.castShadow = true;

  // Textured Supply Depot Chest (right wing)
  const depotTop = makeMcMat(makeCanvasTex(renderArchitectTextureCanvas('supply_depot_top'), anisotropy), { roughness: 0.72 });
  const depotSide = makeMcMat(makeCanvasTex(renderArchitectTextureCanvas('supply_depot_side'), anisotropy), { roughness: 0.84 });
  const depotBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.78, 0.82),
    [depotSide, depotSide, depotTop, darkOakMat, depotSide, depotSide],
  );
  depotBlock.position.set(2.95, 0.85, 1.82);
  depotBlock.rotation.y = -0.22;
  depotBlock.castShadow = true;

  // Spinning Blueprint Scroll above Drafting Table
  const scrollTex = makeCanvasTex(renderArchitectTextureCanvas('blueprint_scroll'), anisotropy);
  const scrollSprite = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.62),
    new THREE.MeshStandardMaterial({
      map: scrollTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
      roughness: 0.32,
    }),
  );
  scrollSprite.position.set(-2.95, 1.62, 1.82);
  spinningItems.push(scrollSprite);

  // Spinning Architect's Codex above Supply Depot
  const codexTex = makeCanvasTex(renderArchitectTextureCanvas('architect_codex'), anisotropy);
  const codexSprite = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.62),
    new THREE.MeshStandardMaterial({
      map: codexTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
      roughness: 0.32,
    }),
  );
  codexSprite.position.set(2.95, 1.64, 1.82);
  spinningItems.push(codexSprite);

  // Icon Banner on Keep Courtyard plinth
  const archIconTex = makeCanvasTex(renderArchitectTextureCanvas('icon'), anisotropy);
  const archPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), darkOakMat);
  archPost.position.set(0, 1.03, 2.02);
  const archBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.62, 0.08),
    [darkOakMat, darkOakMat, darkOakMat, darkOakMat, makeMcMat(archIconTex, { roughness: 0.65 }), darkOakMat],
  );
  archBanner.position.set(0, 1.38, 2.07);
  const archTrim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.12), brassMat);
  archTrim.position.set(0, 1.72, 2.06);

  // Grand Architect Villager Avatar (standing by Drafting Table)
  const archRaw = renderArchitectTextureCanvas('grand_architect_skin');
  const archComp = createCompositedVillagerCanvases(maleBaseCanvas, archRaw, {
    robeHex: '#1F3F5B',
    trimHex: '#DFB252',
    hatHex: '#152A3D',
  });
  const grandArchitect = buildVillagerModel(
    makeCanvasTex(archComp.baseCanvas, anisotropy),
    makeCanvasTex(archComp.overlayCanvas, anisotropy),
    false,
  );
  attachArchitectUniformGear(grandArchitect, 'grand_architect');
  grandArchitect.group.scale.setScalar(0.056);
  grandArchitect.group.position.set(-1.68, 0.46, 1.72);
  grandArchitect.group.rotation.y = 0.25;
  if (grandArchitect.head) heads.push(grandArchitect.head);

  // Architect Mason Villager Avatar (standing by Supply Depot)
  const masonRaw = renderArchitectTextureCanvas('architect_mason_skin');
  const masonComp = createCompositedVillagerCanvases(maleBaseCanvas, masonRaw, {
    robeHex: '#5A6168',
    trimHex: '#DFB252',
    hatHex: '#6E4A2A',
  });
  const architectMason = buildVillagerModel(
    makeCanvasTex(masonComp.baseCanvas, anisotropy),
    makeCanvasTex(masonComp.overlayCanvas, anisotropy),
    false,
  );
  attachArchitectUniformGear(architectMason, 'architect_mason');
  architectMason.group.scale.setScalar(0.054);
  architectMason.group.position.set(1.68, 0.46, 1.72);
  architectMason.group.rotation.y = -0.25;
  if (architectMason.head) heads.push(architectMason.head);

  const shadowArch = createContactShadow(0.32);
  shadowArch.position.set(-1.68, 0.475, 1.72);
  const shadowMason = createContactShadow(0.32);
  shadowMason.position.set(1.68, 0.475, 1.72);

  group.add(
    draftBlock,
    depotBlock,
    scrollSprite,
    codexSprite,
    archPost,
    archBanner,
    archTrim,
    shadowArch,
    shadowMason,
    grandArchitect.group,
    architectMason.group,
  );

  return { group, heads, spinningItems };
}

/**
 * 4. Biome Villager Robe Gallery (Row 4 east, x = 19.6, z = 10.2) showcasing the 6 additional
 * Villager Gender biome variants (Desert, Jungle, Savanna, Snow, Swamp, Taiga).
 */
export function buildBiomeVillagerGallery(
  anisotropy: number,
  maleBaseCanvas: HTMLCanvasElement,
): {
  group: THREE.Group;
  heads: THREE.Group[];
  hitSpecs: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    meta: HitMetadata;
  }>;
} {
  const group = new THREE.Group();
  const heads: THREE.Group[] = [];
  const hitSpecs: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    meta: HitMetadata;
  }> = [];

  const cobbleMat = makeMcMat(mcCobbleTex(851), { roughness: 0.92 });
  const stoneMat = makeMcMat(mcStoneBrickTex(853), { roughness: 0.9 });
  const darkOakMat = makeMcMat(mcDarkOakTex(855), { roughness: 0.88 });

  const outerPad = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 3.8), cobbleMat);
  outerPad.position.set(0, 0.06, 0);
  outerPad.receiveShadow = true;
  const innerPad = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.08, 3.3), stoneMat);
  innerPad.position.set(0, 0.16, 0);
  innerPad.receiveShadow = true;
  group.add(outerPad, innerPad);

  // Back sign rail
  const rail = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.14, 0.14), darkOakMat);
  rail.position.set(0, 1.35, -1.38);
  group.add(rail);
  for (const px of [-3.6, 3.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.16), darkOakMat);
    post.position.set(px, 0.85, -1.38);
    group.add(post);
  }

  const nonPlainsBiomes = BIOME_VARIANT_SPECS.filter((b) => b.id !== 'plains');
  const spacing = 1.24;
  const startX = -((nonPlainsBiomes.length - 1) * spacing) / 2;
  const biomeGeo = new THREE.BoxGeometry(1, 1, 1);
  const biomeMats = new Map<string, THREE.MeshStandardMaterial>();

  nonPlainsBiomes.forEach((biome, idx) => {
    const bx = startX + idx * spacing;
    const turfMat = new THREE.MeshStandardMaterial({
      color: biome.clothColor,
      roughness: 0.88,
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.07, 1.2), turfMat);
    plinth.position.set(bx, 0.235, 0.1);
    plinth.receiveShadow = true;

    const { baseCanvas, overlayCanvas } = createBiomeVillagerCanvases(maleBaseCanvas, biome);
    const v = buildVillagerModel(
      makeCanvasTex(baseCanvas, anisotropy),
      makeCanvasTex(overlayCanvas, anisotropy),
      false,
    );
    attachBiomeUniformGear(v, biome.id, biomeGeo, biomeMats);
    v.group.scale.setScalar(0.047);
    v.group.position.set(bx, 0.27, 0.12);
    v.group.rotation.y = Math.sin(idx * 0.9) * 0.14;

    const shadowDisc = createContactShadow(0.24);
    shadowDisc.position.set(bx, 0.285, 0.12);
    group.add(plinth, shadowDisc, v.group);
    if (v.head) heads.push(v.head);

    hitSpecs.push({
      x: 19.6 + bx,
      y: 1.2,
      z: 10.2,
      w: 1.18,
      h: 2.3,
      d: 3.4,
      meta: {
        focus: 'villagers',
        title: `${biome.label} Biome Villager`,
        subtitle: `${biome.summary}`,
        cameraPos: [19.6, 4.6, 17.6],
        cameraTarget: [19.6, 1.15, 10.2],
      },
    });
  });

  return { group, heads, hitSpecs };
}

/**
 * 5. Mod Signature Item & Prop Enrichments across existing districts so every mod's items,
 * eggs, banners, stew, horns, chalk, torch launcher, pocket satchel & beds are visibly displayed.
 */
export function buildModSignatureDetails(anisotropy: number): {
  golemExtras: THREE.Group;
  spawnEggSprites: THREE.Mesh[];
  charterExtras: THREE.Group;
  claimKeyGroup: THREE.Group;
  relationsExtras: THREE.Group;
  watchExtras: THREE.Group;
  builderKitExtras: THREE.Group;
  trailKitExtras: THREE.Group;
  builderCourtyardExtras: THREE.Group;
} {
  const darkOakMat = makeMcMat(mcDarkOakTex(861), { roughness: 0.88 });
  const oakMat = makeMcMat(mcOakPlankTex(863), { roughness: 0.85 });
  const brassMat = makeMcMat(mcBrassTex(865), { roughness: 0.28, metalness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.72 });
  const creamMat = makeMcMat(mcWoolTex(867), { roughness: 0.9 });

  // A. Golem Family Spawn Eggs & Poppy Garden (placed inside golem_plaza at (7.4, 0, 2.0))
  const golemExtras = new THREE.Group();
  const spawnEggSprites: THREE.Mesh[] = [];
  const eggShowcaseSpecs: Array<{ ore: 'iron' | 'copper' | 'emerald' | 'diamond' | 'starforge'; tier: GolemEggTier; gender: 'random' | 'male' | 'female' }> = [
    { ore: 'iron', tier: 'baby', gender: 'female' },
    { ore: 'copper', tier: 'small', gender: 'male' },
    { ore: 'emerald', tier: 'regular', gender: 'female' },
    { ore: 'diamond', tier: 'big', gender: 'male' },
    { ore: 'starforge', tier: 'large', gender: 'random' },
  ];
  const eggShelf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.26, 0.56), darkOakMat);
  eggShelf.position.set(0, 0.2, 1.75);
  eggShelf.castShadow = true;
  golemExtras.add(eggShelf);

  eggShowcaseSpecs.forEach((eg, idx) => {
    const ex = (idx - 2) * 0.66;
    const tex = makeCanvasTex(createGolemSpawnEggCanvas(eg.ore, eg.tier, eg.gender), anisotropy);
    const sprite = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.46),
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.2,
        side: THREE.DoubleSide,
        roughness: 0.35,
      }),
    );
    sprite.position.set(ex, 0.62, 1.75);
    spawnEggSprites.push(sprite);
    golemExtras.add(sprite);
  });

  // Poppies flanking Female Iron Golem
  for (const [px, pz] of [[-2.05, 0.95], [2.05, 0.95], [1.85, -1.25]]) {
    const poppy = createVoxelPoppy(0.88);
    poppy.position.set(px, 0.07, pz);
    golemExtras.add(poppy);
  }

  // B. Village Charter Extras: Tall Border Banner + Floating Golden Claim Key + Charter Book
  const charterExtras = new THREE.Group();
  const bPole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.14), darkOakMat);
  bPole.position.set(-1.95, 1.37, 0.72);
  bPole.castShadow = true;
  const bCross = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.1), brassMat);
  bCross.position.set(-1.95, 2.42, 0.72);
  const bBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 1.05, 0.06),
    makeMcMat(mcFabricTex('#1e3a8a', '#172554', '#2563eb', 871), { roughness: 0.8 }),
  );
  bBanner.position.set(-1.95, 1.88, 0.76);
  const bTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.08), brassMat);
  bTrim.position.set(-1.95, 1.88, 0.77);
  charterExtras.add(bPole, bCross, bBanner, bTrim);

  // Claim Key Pedestal
  const keyStand = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.52), oakMat);
  keyStand.position.set(1.72, 0.48, -0.1);
  charterExtras.add(keyStand);
  const claimKeyGroup = new THREE.Group();
  claimKeyGroup.position.set(1.72, 1.04, -0.1);
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 16), brassMat);
  keyRing.position.y = 0.12;
  const keyShaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.04), brassMat);
  keyShaft.position.y = -0.06;
  const keyTooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.04), brassMat);
  keyTooth.position.set(0.05, -0.14, 0);
  claimKeyGroup.add(keyRing, keyShaft, keyTooth);
  charterExtras.add(claimKeyGroup);

  // C. Villager Relations Extras: 3 Colored Double Bed Swatches (representing 16 dye colors) + Ring Chest
  const relationsExtras = new THREE.Group();
  const bedRack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.52), darkOakMat);
  bedRack.position.set(0, 0.22, 1.48);
  relationsExtras.add(bedRack);
  const swatchColors = [0xdc2626, 0x16a34a, 0x2563eb];
  swatchColors.forEach((col, idx) => {
    const sx = (idx - 1) * 0.52;
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.12, 0.36),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 }),
    );
    mattress.position.set(sx, 0.37, 1.48);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.28), creamMat);
    pillow.position.set(sx - 0.11, 0.42, 1.48);
    relationsExtras.add(mattress, pillow);
  });

  // D. Village Watch & Hearth Extras: Tavern Stew Counter + Hearth Stew Bowl + Brass Watch Horn
  const watchExtras = new THREE.Group();
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.46, 0.52), oakMat);
  counter.position.set(0.75, 0.39, 1.25);
  counter.castShadow = true;
  const stewBowl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.28), darkOakMat);
  stewBowl.position.set(0.95, 0.68, 1.25);
  const stew = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.05, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.35 }),
  );
  stew.position.set(0.95, 0.73, 1.25);
  const hornBell = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), brassMat);
  hornBell.rotation.z = -Math.PI * 0.42;
  hornBell.position.set(0.48, 0.72, 1.25);
  watchExtras.add(counter, stewBowl, stew, hornBell);

  // E. Builder's Field Kit Extras: Tape Measure, Chalk Sticks & Torch Launcher tray
  const builderKitExtras = new THREE.Group();
  const bkTray = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 0.56), darkOakMat);
  bkTray.position.set(0.88, 0.32, 0.85);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), brassMat);
  tape.position.set(0.5, 0.5, 0.85);
  const chalk = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.4 }),
  );
  chalk.position.set(0.86, 0.48, 0.85);
  const launcher = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.14), steelMat);
  launcher.position.set(1.25, 0.5, 0.85);
  launcher.rotation.y = -0.3;
  const torchTip = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.1, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.75 }),
  );
  torchTip.position.set(1.38, 0.52, 0.8);
  builderKitExtras.add(bkTray, tape, chalk, launcher, torchTip);

  // F. Trail & Camp Kit Extras: Pocket Satchel Magnet Ring, Leaf Rake & Thermos Flask
  const trailKitExtras = new THREE.Group();
  const satchel = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.26, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.8 }),
  );
  satchel.position.set(0.35, 0.33, 0.82);
  const magnetRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16), steelMat);
  magnetRing.position.set(0.35, 0.58, 0.82);
  const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.3, 10), steelMat);
  flask.position.set(0.75, 0.35, 0.92);
  const rakeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.58), oakMat);
  rakeHandle.position.set(-0.22, 0.24, 1.05);
  rakeHandle.rotation.y = 0.45;
  const rakeHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.08), darkOakMat);
  rakeHead.position.set(-0.34, 0.25, 0.82);
  rakeHead.rotation.y = 0.45;
  trailKitExtras.add(satchel, magnetRing, flask, rakeHandle, rakeHead);

  // G. Builder Villager Courtyard Extras: Blueprint Scroll Tube + Zone Corner Stakes
  const builderCourtyardExtras = new THREE.Group();
  for (const [sx, sz] of [[-4.8, -2.4], [4.8, -2.4], [-4.8, 2.2], [4.8, 2.2]]) {
    const stake = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.12), darkOakMat);
    stake.position.set(sx, 0.28, sz);
    const emeraldTip = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.12, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45 }),
    );
    emeraldTip.position.set(sx, 0.58, sz);
    builderCourtyardExtras.add(stake, emeraldTip);
  }

  return {
    golemExtras,
    spawnEggSprites,
    charterExtras,
    claimKeyGroup,
    relationsExtras,
    watchExtras,
    builderKitExtras,
    trailKitExtras,
    builderCourtyardExtras,
  };
}
