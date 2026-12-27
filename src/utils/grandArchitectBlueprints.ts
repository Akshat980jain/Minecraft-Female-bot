import {
  formatStacks,
  rotateLocalCoord,
  validateCustomBlueprintJson,
} from '../types/grandArchitect';

export type FacingDir = 'N' | 'E' | 'S' | 'W';

export interface BlueprintVoxel {
  x: number;
  y: number;
  z: number;
  blockId: string;
  phase: 0 | 1 | 2 | 3;
}

export interface MonumentVoxelBlueprint {
  id: string;
  name: string;
  category: string;
  width: number;
  length: number;
  height: number;
  phaseLabels: [string, string, string, string];
  voxels: BlueprintVoxel[];
}

export interface BlockVisual {
  color: string;
  emissive?: string;
  opacity?: number;
  roughness: number;
  metalness: number;
  scale?: [number, number, number];
  yOffset?: number;
  label: string;
}

export const BLOCK_VISUAL_MAP: Record<string, BlockVisual> = {
  'minecraft:stone_bricks': { color: '#7f8082', roughness: 0.88, metalness: 0.02, label: 'Stone Bricks' },
  'minecraft:stone_brick_wall': { color: '#747678', roughness: 0.9, metalness: 0.02, scale: [0.58, 1, 0.58], label: 'Stone Brick Wall' },
  'minecraft:cobblestone': { color: '#6b6d6e', roughness: 0.92, metalness: 0.02, label: 'Cobblestone' },
  'minecraft:polished_andesite': { color: '#8f9291', roughness: 0.72, metalness: 0.04, label: 'Polished Andesite' },
  'minecraft:deepslate_bricks': { color: '#47484c', roughness: 0.86, metalness: 0.04, label: 'Deepslate Bricks' },
  'minecraft:deepslate_brick_wall': { color: '#3f4044', roughness: 0.88, metalness: 0.04, scale: [0.56, 1, 0.56], label: 'Deepslate Brick Wall' },
  'minecraft:deepslate_tiles': { color: '#3a3b40', roughness: 0.84, metalness: 0.05, label: 'Deepslate Tiles' },
  'minecraft:spruce_planks': { color: '#6d4f32', roughness: 0.86, metalness: 0.0, label: 'Spruce Planks' },
  'minecraft:spruce_log': { color: '#4a3520', roughness: 0.92, metalness: 0.0, label: 'Spruce Log' },
  'minecraft:oak_planks': { color: '#a88454', roughness: 0.84, metalness: 0.0, label: 'Oak Planks' },
  'minecraft:oak_stairs': { color: '#9f7b4c', roughness: 0.84, metalness: 0.0, scale: [1, 0.65, 0.85], yOffset: -0.175, label: 'Oak Stairs' },
  'minecraft:oak_slab': { color: '#ad8857', roughness: 0.82, metalness: 0.0, scale: [1, 0.5, 1], yOffset: -0.25, label: 'Oak Slab' },
  'minecraft:oak_fence': { color: '#987549', roughness: 0.86, metalness: 0.0, scale: [0.3, 1, 0.3], label: 'Oak Fence' },
  'minecraft:quartz_block': { color: '#e6e1d7', roughness: 0.58, metalness: 0.02, label: 'Quartz Block' },
  'minecraft:sandstone': { color: '#d2c299', roughness: 0.9, metalness: 0.0, label: 'Sandstone' },
  'minecraft:smooth_sandstone': { color: '#dacba2', roughness: 0.8, metalness: 0.0, label: 'Smooth Sandstone' },
  'minecraft:terracotta': { color: '#9c5c44', roughness: 0.88, metalness: 0.0, label: 'Terracotta' },
  'minecraft:dirt_path': { color: '#997a4f', roughness: 0.94, metalness: 0.0, scale: [1, 0.94, 1], yOffset: -0.03, label: 'Dirt Path' },
  'minecraft:iron_block': { color: '#c4cad0', roughness: 0.34, metalness: 0.82, label: 'Iron Block' },
  'minecraft:iron_bars': { color: '#6b727a', roughness: 0.42, metalness: 0.78, scale: [0.22, 1, 0.22], label: 'Iron Bars' },
  'minecraft:glass': { color: '#a8d5e5', roughness: 0.14, metalness: 0.08, opacity: 0.52, label: 'Glass' },
  'minecraft:water': { color: '#3b82b8', roughness: 0.18, metalness: 0.06, opacity: 0.68, scale: [1, 0.88, 1], yOffset: -0.06, label: 'Water' },
  'minecraft:glowstone': { color: '#f3d26f', emissive: '#e0a938', roughness: 0.55, metalness: 0.0, label: 'Glowstone' },
  'minecraft:lantern': { color: '#f0b84e', emissive: '#df9928', roughness: 0.42, metalness: 0.45, scale: [0.42, 0.56, 0.42], yOffset: -0.18, label: 'Lantern' },
  'minecraft:campfire': { color: '#c86026', emissive: '#cf5a1c', roughness: 0.78, metalness: 0.0, scale: [0.85, 0.45, 0.85], yOffset: -0.275, label: 'Campfire' },
  'minecraft:bookshelf': { color: '#8a623c', roughness: 0.86, metalness: 0.0, label: 'Bookshelf' },
  // Overlay props (pad, scaffolding, crane, flags)
  'minecraft:scaffolding': { color: '#caa562', roughness: 0.82, metalness: 0.0, opacity: 0.86, scale: [0.92, 1, 0.92], label: 'Scaffolding' },
  'minecraft:chain': { color: '#3d4552', roughness: 0.45, metalness: 0.85, scale: [0.22, 1, 0.22], label: 'Chain' },
  'minecraft:blue_banner': { color: '#24588c', roughness: 0.85, metalness: 0.0, scale: [0.7, 0.95, 0.14], label: 'Site Anchor Flag' },
  'minecraft:gold_block': { color: '#e1b54a', roughness: 0.3, metalness: 0.85, scale: [0.6, 0.6, 0.6], label: 'Survey Marker' },
  'minecraft:gravel': { color: '#82807e', roughness: 0.95, metalness: 0.0, scale: [1, 0.55, 1], yOffset: -0.225, label: 'Foundation Pad' },
};

export function getBlockVisual(blockId: string): BlockVisual {
  const existing = BLOCK_VISUAL_MAP[blockId];
  if (existing) return existing;
  const short = blockId.replace(/^minecraft:/, '').replace(/_/g, ' ');
  let hash = 0;
  for (let i = 0; i < short.length; i++) hash = (hash * 31 + short.charCodeAt(i)) | 0;
  const r = 100 + Math.abs(hash % 110);
  const g = 100 + Math.abs((hash >> 5) % 100);
  const b = 100 + Math.abs((hash >> 9) % 100);
  return {
    color: `rgb(${r},${g},${b})`,
    roughness: 0.85,
    metalness: 0.04,
    label: short.replace(/\b\w/g, (c) => c.toUpperCase()),
  };
}

function addOp(
  list: BlueprintVoxel[],
  seen: Set<string>,
  x: number,
  y: number,
  z: number,
  blockId: string,
  phase: 0 | 1 | 2 | 3,
  h: number,
) {
  const clampedY = Math.max(0, Math.min(h - 1, Math.floor(y)));
  const key = `${x},${clampedY},${z}`;
  if (seen.has(key)) {
    const idx = list.findIndex((v) => v.x === x && v.y === clampedY && v.z === z);
    if (idx >= 0) list[idx] = { x, y: clampedY, z, blockId, phase };
    return;
  }
  seen.add(key);
  list.push({ x, y: clampedY, z, blockId, phase });
}

function makeBlueprint(
  slug: string,
  name: string,
  category: string,
  width: number,
  length: number,
  height: number,
  phaseLabels: [string, string, string, string],
  populate: (add: (x: number, y: number, z: number, blockId: string, phase: 0 | 1 | 2 | 3) => void) => void,
): MonumentVoxelBlueprint {
  const voxels: BlueprintVoxel[] = [];
  const seen = new Set<string>();
  populate((x, y, z, blockId, phase) => addOp(voxels, seen, x, y, z, blockId, phase, height));
  return {
    id: `grandarchitect:${slug}`,
    name,
    category,
    width,
    length,
    height,
    phaseLabels,
    voxels,
  };
}

const BUILTIN_GENERATORS: Record<string, () => MonumentVoxelBlueprint> = {
  'grandarchitect:stone_keep': () => {
    const w = 17, l = 17, h = 16;
    return makeBlueprint('stone_keep', 'Stone Keep', 'castles', w, l, h,
      ['Clearing & Plinth', 'Curtain Walls & Towers', 'Battlements & Roof', 'Floors & Braziers'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            add(x, 0, z, 'minecraft:stone_bricks', 0);
            const outer = x === 0 || x === w - 1 || z === 0 || z === l - 1;
            const corner = (x <= 3 || x >= w - 4) && (z <= 3 || z >= l - 4);
            for (let y = 1; y <= h - 3; y++) {
              if (corner && (x === 0 || x === 3 || x === w - 4 || x === w - 1 || z === 0 || z === 3 || z === l - 4 || z === l - 1)) {
                add(x, y, z, 'minecraft:cobblestone', 1);
              } else if (outer && !(z === 0 && x >= Math.floor(w / 2) - 1 && x <= Math.floor(w / 2) + 1 && y <= 4)) {
                add(x, y, z, y === 6 && (x + z) % 4 === 0 ? 'minecraft:iron_bars' : 'minecraft:stone_bricks', 1);
              }
            }
            if (outer) {
              add(x, h - 2, z, 'minecraft:stone_brick_wall', 2);
              if ((x + z) % 2 === 0) add(x, h - 1, z, 'minecraft:stone_bricks', 2);
            } else {
              add(x, h - 3, z, 'minecraft:spruce_planks', 2);
            }
            if ((x === 4 || x === w - 5) && (z === 4 || z === l - 5)) {
              add(x, 1, z, 'minecraft:campfire', 3);
              add(x, h - 2, z, 'minecraft:lantern', 3);
            }
          }
        }
      });
  },
  'grandarchitect:curtain_wall': () => {
    const w = 18, l = 7, h = 10;
    return makeBlueprint('curtain_wall', 'Curtain Wall Segment', 'castles', w, l, h,
      ['Foundation Trench', 'Ashlar Wall Core', 'Wallwalk & Merlons', 'Torches & Slits'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            add(x, 0, z, 'minecraft:cobblestone', 0);
            const face = z === 0 || z === l - 1;
            for (let y = 1; y <= h - 3; y++) {
              if (face) add(x, y, z, 'minecraft:stone_bricks', 1);
            }
            add(x, h - 2, z, 'minecraft:stone_bricks', 2);
            if (face && x % 2 === 0) add(x, h - 1, z, 'minecraft:stone_brick_wall', 2);
            if (face && x % 5 === 2) add(x, h - 1, z, 'minecraft:lantern', 3);
          }
        }
      });
  },
  'grandarchitect:gatehouse_bastion': () => {
    const w = 15, l = 11, h = 13;
    return makeBlueprint('gatehouse_bastion', 'Gatehouse Bastion', 'castles', w, l, h,
      ['Gate Roadbed', 'Twin Flanking Towers', 'Portcullis Arch', 'Lanterns & Guard Walk'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            const arch = x >= Math.floor(w / 2) - 2 && x <= Math.floor(w / 2) + 2;
            add(x, 0, z, arch ? 'minecraft:cobblestone' : 'minecraft:stone_bricks', 0);
            if (!arch && (x === 0 || x === 4 || x === w - 5 || x === w - 1 || z === 0 || z === l - 1)) {
              for (let y = 1; y <= h - 2; y++) add(x, y, z, 'minecraft:stone_bricks', 1);
            }
            if (arch && z === Math.floor(l / 2)) {
              add(x, 5, z, 'minecraft:iron_bars', 2);
              add(x, 6, z, 'minecraft:stone_bricks', 2);
            }
            if (x === 0 || x === w - 1) add(x, h - 1, z, 'minecraft:stone_brick_wall', 2);
            if ((x === Math.floor(w / 2) - 3 || x === Math.floor(w / 2) + 3) && (z === 0 || z === l - 1)) {
              add(x, 4, z, 'minecraft:lantern', 3);
            }
          }
        }
      });
  },
  'grandarchitect:grand_cathedral': () => {
    const w = 17, l = 25, h = 18;
    return makeBlueprint('grand_cathedral', 'Grand Cathedral', 'cathedrals', w, l, h,
      ['Cruciform Foundation', 'Nave Pillars & Glass', 'Vaulted Roof & Spire', 'Pews & Chandeliers'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            add(x, 0, z, 'minecraft:polished_andesite', 0);
            const wall = x === 1 || x === w - 2 || z === 1 || z === l - 2;
            if (wall) {
              for (let y = 1; y <= h - 6; y++) {
                const win = y >= 4 && y <= 8 && (x + z) % 3 === 0;
                add(x, y, z, win ? 'minecraft:glass' : 'minecraft:stone_bricks', 1);
              }
            }
            const dist = Math.abs(x - Math.floor(w / 2));
            const roofY = Math.min(h - 1, h - 5 + Math.max(0, 4 - Math.floor(dist / 2)));
            if (x >= 1 && x <= w - 2 && z >= 1 && z <= l - 2) {
              add(x, roofY, z, 'minecraft:deepslate_bricks', 2);
            }
            if (x === Math.floor(w / 2) && (z === 2 || z === l - 3)) {
              for (let y = h - 4; y < h; y++) add(x, y, z, 'minecraft:deepslate_brick_wall', 2);
            }
            if (z % 4 === 0 && z > 4 && z < l - 4 && (x === 4 || x === w - 5)) {
              add(x, 1, z, 'minecraft:oak_stairs', 3);
              add(x, h - 7, z, 'minecraft:lantern', 3);
            }
          }
        }
      });
  },
  'grandarchitect:guild_great_hall': () => {
    const w = 15, l = 21, h = 12;
    return makeBlueprint('guild_great_hall', 'Guild Great Hall', 'cathedrals', w, l, h,
      ['Stone Terrace', 'Timber-Framed Walls', 'Gabled Truss Roof', 'Tables & Hearth'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            add(x, 0, z, 'minecraft:stone_bricks', 0);
            const wall = x === 1 || x === w - 2 || z === 1 || z === l - 2;
            if (wall) {
              for (let y = 1; y <= h - 4; y++) {
                const post = (x === 1 || x === w - 2) && z % 4 === 1;
                add(x, y, z, post ? 'minecraft:spruce_log' : 'minecraft:oak_planks', 1);
              }
            }
            const roofY = Math.min(h - 1, h - 3 + Math.max(0, 3 - Math.floor(Math.abs(x - Math.floor(w / 2)) / 2)));
            add(x, roofY, z, 'minecraft:spruce_planks', 2);
            if (x === Math.floor(w / 2) && z > 4 && z < l - 4 && z % 3 === 0) {
              add(x, 1, z, 'minecraft:oak_fence', 3);
              add(x, h - 4, z, 'minecraft:lantern', 3);
            }
          }
        }
      });
  },
  'grandarchitect:royal_archive': () => {
    const w = 15, l = 15, h = 13;
    const cx = Math.floor(w / 2), cz = Math.floor(l / 2);
    return makeBlueprint('royal_archive', 'Royal Archive Library', 'cathedrals', w, l, h,
      ['Rotunda Floor', 'Colonnade & Windows', 'Dome Lantern Roof', 'Shelves & Lamps'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            const d = Math.hypot(x - cx, z - cz);
            if (d > w / 2.0) continue;
            add(x, 0, z, 'minecraft:quartz_block', 0);
            if (d >= w / 2.0 - 1.2) {
              for (let y = 1; y <= h - 4; y++) {
                add(x, y, z, y % 2 === 0 && (x + z) % 3 === 0 ? 'minecraft:glass' : 'minecraft:stone_bricks', 1);
              }
            }
            const domeY = Math.min(h - 1, h - 3 + Math.floor(Math.max(0, 3 - d / 2.2)));
            add(x, domeY, z, 'minecraft:deepslate_tiles', 2);
            if (d >= 2.5 && d <= 3.5 && (x === cx || z === cz)) {
              add(x, 1, z, 'minecraft:bookshelf', 3);
              add(x, 2, z, 'minecraft:lantern', 3);
            }
          }
        }
      });
  },
  'grandarchitect:arched_bridge': () => {
    const w = 9, l = 25, h = 9;
    return makeBlueprint('arched_bridge', 'Arched River Bridge', 'bridges', w, l, h,
      ['Pier Footings', 'Stone Arches', 'Parapet Balustrade', 'Lamps & Paving'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            const pier = z === 0 || z === Math.floor(l / 2) || z === l - 1;
            if (pier) {
              for (let y = 0; y <= 4; y++) add(x, y, z, 'minecraft:cobblestone', 0);
            }
            add(x, 5, z, 'minecraft:stone_bricks', 1);
            if (x === 0 || x === w - 1) add(x, 6, z, 'minecraft:stone_brick_wall', 2);
            if ((x === 0 || x === w - 1) && z % 6 === 0) {
              add(x, 7, z, 'minecraft:oak_fence', 3);
              add(x, 8, z, 'minecraft:lantern', 3);
            }
          }
        }
      });
  },
  'grandarchitect:stone_aqueduct': () => {
    const w = 7, l = 23, h = 12;
    return makeBlueprint('stone_aqueduct', 'Stone Aqueduct Span', 'bridges', w, l, h,
      ['Support Piers', 'Arcade Arches', 'Channel Trough', 'Trim & Walk'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            const pier = (x === 1 || x === w - 2) && z % 5 === 0;
            if (pier) {
              for (let y = 0; y <= h - 3; y++) add(x, y, z, 'minecraft:sandstone', 0);
            }
            add(x, h - 3, z, 'minecraft:smooth_sandstone', 1);
            if (x === 1 || x === w - 2) add(x, h - 2, z, 'minecraft:stone_bricks', 2);
            else if (x > 1 && x < w - 2) add(x, h - 2, z, 'minecraft:water', 2);
            if ((x === 0 || x === w - 1) && z % 5 === 0) add(x, h - 1, z, 'minecraft:lantern', 3);
          }
        }
      });
  },
  'grandarchitect:coastal_lighthouse': () => {
    const w = 11, l = 11, h = 24;
    const cx = Math.floor(w / 2), cz = Math.floor(l / 2);
    return makeBlueprint('coastal_lighthouse', 'Coastal Lighthouse', 'bridges', w, l, h,
      ['Breakwater Base', 'Striped Tower', 'Lantern Gallery', 'Beacon & Stairs'],
      (add) => {
        for (let y = 0; y < h; y++) {
          const r = Math.max(2.0, 4.5 - y * 0.08);
          for (let x = 0; x < w; x++) {
            for (let z = 0; z < l; z++) {
              const d = Math.hypot(x - cx, z - cz);
              if (y <= 1 && d <= 5.0) add(x, y, z, 'minecraft:cobblestone', 0);
              else if (y > 1 && y < h - 4 && d >= r - 1.1 && d <= r) {
                add(x, y, z, Math.floor(y / 4) % 2 === 0 ? 'minecraft:quartz_block' : 'minecraft:terracotta', 1);
              } else if (y === h - 4 && d <= 3.5) {
                add(x, y, z, 'minecraft:iron_block', 2);
              } else if (y >= h - 3 && y < h - 1 && d >= 1.5 && d <= 2.3) {
                add(x, y, z, 'minecraft:glass', 2);
              }
            }
          }
        }
        add(cx, h - 2, cz, 'minecraft:glowstone', 3);
        add(cx, h - 1, cz, 'minecraft:lantern', 3);
      });
  },
  'grandarchitect:market_plaza': () => {
    const w = 19, l = 19, h = 8;
    const cx = Math.floor(w / 2), cz = Math.floor(l / 2);
    return makeBlueprint('market_plaza', 'Grand Market Plaza', 'plazas', w, l, h,
      ['Courtyard & Fountain', 'Stall Pavilions', 'Awnings & Pergolas', 'Water & Lamps'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            add(x, 0, z, (x + z) % 2 === 0 ? 'minecraft:cobblestone' : 'minecraft:stone_bricks', 0);
            const corner = (x <= 3 || x >= w - 4) && (z <= 3 || z >= l - 4);
            if (corner && (x === 0 || x === 3 || x === w - 4 || x === w - 1) && (z === 0 || z === 3 || z === l - 4 || z === l - 1)) {
              add(x, 1, z, 'minecraft:oak_fence', 1);
              add(x, 2, z, 'minecraft:oak_fence', 1);
            }
            if (corner) add(x, 3, z, 'minecraft:oak_slab', 2);
            if (Math.abs(x - cx) <= 1 && Math.abs(z - cz) <= 1) {
              add(x, 1, z, x === cx && z === cz ? 'minecraft:water' : 'minecraft:stone_brick_wall', 3);
            }
            if ((x === 4 || x === w - 5) && (z === 4 || z === l - 5)) add(x, 1, z, 'minecraft:lantern', 3);
          }
        }
      });
  },
  'grandarchitect:walled_town_quarter': () => {
    const w = 21, l = 21, h = 12;
    const cx = Math.floor(w / 2), cz = Math.floor(l / 2);
    return makeBlueprint('walled_town_quarter', 'Walled Town Quarter', 'plazas', w, l, h,
      ['Street Grid', 'Corner Townhouses', 'Gable Roofs & Arch', 'Courtyard Well & Lamps'],
      (add) => {
        for (let x = 0; x < w; x++) {
          for (let z = 0; z < l; z++) {
            add(x, 0, z, x === cx || z === cz ? 'minecraft:dirt_path' : 'minecraft:cobblestone', 0);
            const outerWall = x === 0 || x === w - 1 || z === 0 || z === l - 1;
            if (outerWall && Math.abs(x - cx) > 1 && Math.abs(z - cz) > 1) {
              for (let y = 1; y <= 4; y++) add(x, y, z, 'minecraft:stone_bricks', 1);
            }
            const houseWall =
              (x === 2 || x === 7 || x === w - 8 || x === w - 3) &&
              ((z >= 2 && z <= 7) || (z >= l - 8 && z <= l - 3));
            if (houseWall) {
              for (let y = 1; y <= 5; y++) add(x, y, z, 'minecraft:oak_planks', 1);
            }
            if (
              ((x >= 2 && x <= 7) || (x >= w - 8 && x <= w - 3)) &&
              ((z >= 2 && z <= 7) || (z >= l - 8 && z <= l - 3))
            ) {
              add(x, 6, z, 'minecraft:spruce_planks', 2);
            }
            if ((x === cx - 2 || x === cx + 2) && (z === cz - 2 || z === cz + 2)) {
              add(x, 1, z, 'minecraft:lantern', 3);
            }
          }
        }
        add(cx, 1, cz, 'minecraft:water', 3);
      });
  },
};

const CACHE = new Map<string, MonumentVoxelBlueprint>();

export function buildMonumentVoxels(id: string): MonumentVoxelBlueprint | null {
  const cached = CACHE.get(id);
  if (cached) return cached;
  const gen = BUILTIN_GENERATORS[id];
  if (!gen) return null;
  const built = gen();
  CACHE.set(id, built);
  return built;
}

export function getAllMonumentVoxelIds(): string[] {
  return Object.keys(BUILTIN_GENERATORS);
}

export function parseCustomBlueprintToVoxels(
  rawJson: string,
  maxDim = 64,
): MonumentVoxelBlueprint | null {
  const res = validateCustomBlueprintJson(rawJson, maxDim);
  if (!res.valid) return null;
  const obj = JSON.parse(rawJson) as {
    name: string;
    width: number;
    length: number;
    height: number;
    palette: Record<string, string>;
    blocks: { x: number; y: number; z: number; key: string; phase?: number }[];
  };
  const voxels: BlueprintVoxel[] = obj.blocks.map((b) => ({
    x: b.x,
    y: b.y,
    z: b.z,
    blockId: obj.palette[b.key] ?? 'minecraft:stone_bricks',
    phase: (b.phase === 1 || b.phase === 2 || b.phase === 3 ? b.phase : 0) as 0 | 1 | 2 | 3,
  }));
  return {
    id: 'grandarchitect:custom_preview',
    name: obj.name.trim(),
    category: 'custom',
    width: obj.width,
    length: obj.length,
    height: obj.height,
    phaseLabels: ['Phase 1: Foundation', 'Phase 2: Structure', 'Phase 3: Roofing', 'Phase 4: Finishing'],
    voxels,
  };
}

export function rotateVoxelCoord(
  v: BlueprintVoxel,
  width: number,
  length: number,
  facing: FacingDir,
): { x: number; y: number; z: number } {
  const { rx, rz } = rotateLocalCoord(v.x, v.z, width, length, facing);
  return { x: rx, y: v.y, z: rz };
}

export interface OverlayOptions {
  showPad: boolean;
  showScaffolding: boolean;
  showFlags: boolean;
}

export function buildOverlayVoxels(
  bp: MonumentVoxelBlueprint,
  opts: OverlayOptions,
): BlueprintVoxel[] {
  const out: BlueprintVoxel[] = [];
  const { width: w, length: l, height: h } = bp;

  if (opts.showPad) {
    for (let x = -1; x <= w; x++) {
      for (let z = -1; z <= l; z++) {
        if (x === -1 || x === w || z === -1 || z === l) {
          out.push({ x, y: -1, z, blockId: 'minecraft:gravel', phase: 0 });
        }
      }
    }
  }

  if (opts.showScaffolding) {
    const scaffHeight = Math.max(2, h - 1);
    const stations = [
      { sx: -1, sz: Math.floor(l / 2) },
      { sx: w, sz: Math.floor(l / 2) },
    ];
    for (const { sx, sz } of stations) {
      for (let y = 0; y < scaffHeight; y++) {
        out.push({ x: sx, y, z: sz, blockId: 'minecraft:scaffolding', phase: 1 });
      }
    }
    // Timber crane beside corner (x = -2, z = 0)
    const cx = -2;
    const cz = 0;
    const craneH = h + 2;
    for (let y = 0; y <= craneH; y++) {
      out.push({ x: cx, y, z: cz, blockId: 'minecraft:spruce_log', phase: 1 });
    }
    const armLen = Math.min(6, Math.max(3, Math.floor(w / 2)));
    for (let ax = 1; ax <= armLen; ax++) {
      out.push({ x: cx + ax, y: craneH, z: cz, blockId: 'minecraft:oak_planks', phase: 2 });
    }
    for (let cy = craneH - 1; cy >= Math.max(2, craneH - 4); cy--) {
      out.push({ x: cx + armLen, y: cy, z: cz, blockId: 'minecraft:chain', phase: 2 });
    }
  }

  if (opts.showFlags) {
    const corners: [number, number][] = [
      [-1, -1],
      [w, -1],
      [-1, l],
      [w, l],
    ];
    for (const [fx, fz] of corners) {
      out.push({ x: fx, y: 0, z: fz, blockId: 'minecraft:gold_block', phase: 0 });
      out.push({ x: fx, y: 1, z: fz, blockId: 'minecraft:oak_fence', phase: 0 });
      out.push({ x: fx, y: 2, z: fz, blockId: 'minecraft:oak_fence', phase: 0 });
      out.push({ x: fx, y: 3, z: fz, blockId: 'minecraft:blue_banner', phase: 0 });
    }
  }

  return out;
}

export interface ShoppingListItem {
  blockId: string;
  label: string;
  count: number;
  stacksText: string;
}

export interface PhaseShoppingList {
  phaseIndex: number;
  phaseLabel: string;
  totalBlocks: number;
  items: ShoppingListItem[];
}

export interface MonumentShoppingList {
  monumentId: string;
  monumentName: string;
  totalBlocks: number;
  phases: PhaseShoppingList[];
  totals: ShoppingListItem[];
}

export function buildShoppingList(bp: MonumentVoxelBlueprint): MonumentShoppingList {
  const phaseMaps: Map<string, number>[] = [new Map(), new Map(), new Map(), new Map()];
  const totalMap = new Map<string, number>();

  for (const v of bp.voxels) {
    if (v.blockId === 'minecraft:water') continue;
    phaseMaps[v.phase].set(v.blockId, (phaseMaps[v.phase].get(v.blockId) ?? 0) + 1);
    totalMap.set(v.blockId, (totalMap.get(v.blockId) ?? 0) + 1);
  }

  const toSortedItems = (m: Map<string, number>): ShoppingListItem[] =>
    Array.from(m.entries())
      .map(([blockId, count]) => ({
        blockId,
        label: getBlockVisual(blockId).label,
        count,
        stacksText: formatStacks(count),
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const phases: PhaseShoppingList[] = phaseMaps.map((m, idx) => {
    const items = toSortedItems(m);
    const totalBlocks = items.reduce((s, it) => s + it.count, 0);
    return {
      phaseIndex: idx,
      phaseLabel: bp.phaseLabels[idx],
      totalBlocks,
      items,
    };
  });

  const totals = toSortedItems(totalMap);
  const totalBlocks = totals.reduce((s, it) => s + it.count, 0);

  return {
    monumentId: bp.id,
    monumentName: bp.name,
    totalBlocks,
    phases,
    totals,
  };
}

export function formatShoppingListText(list: MonumentShoppingList): string {
  const lines: string[] = [
    `Grand Architect Shopping List: ${list.monumentName}`,
    `Total Placed Blocks (excluding water): ${list.totalBlocks.toLocaleString()}`,
    '',
    '=== TOTAL SUMMARY ===',
    ...list.totals.map((it) => `- ${it.label}: ${it.count} (${it.stacksText})`),
  ];
  for (const p of list.phases) {
    lines.push('', `=== PHASE ${p.phaseIndex + 1}: ${p.phaseLabel} (${p.totalBlocks} blocks) ===`);
    for (const it of p.items) {
      lines.push(`- ${it.label}: ${it.count} (${it.stacksText})`);
    }
  }
  return lines.join('\n');
}
