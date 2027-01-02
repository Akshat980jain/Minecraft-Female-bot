export interface ArchitectTextureSpec {
  id: string;
  label: string;
  relPath: string;
  width: number;
  height: number;
}

export const GRAND_ARCHITECT_TEXTURE_SPECS: ArchitectTextureSpec[] = [
  { id: 'drafting_table_top', label: 'Drafting Table Top (Blueprint)', relPath: 'textures/block/drafting_table_top.png', width: 16, height: 16 },
  { id: 'drafting_table_side', label: 'Drafting Table Side', relPath: 'textures/block/drafting_table_side.png', width: 16, height: 16 },
  { id: 'supply_depot_top', label: 'Supply Depot Top', relPath: 'textures/block/supply_depot_top.png', width: 16, height: 16 },
  { id: 'supply_depot_side', label: 'Supply Depot Side', relPath: 'textures/block/supply_depot_side.png', width: 16, height: 16 },
  { id: 'architect_codex', label: "Grand Architect's Codex", relPath: 'textures/item/architect_codex.png', width: 16, height: 16 },
  { id: 'blueprint_scroll', label: 'Blueprint Scroll', relPath: 'textures/item/blueprint_scroll.png', width: 16, height: 16 },
  { id: 'grand_architect_skin', label: 'Grand Architect Profession Overlay', relPath: 'textures/entity/villager/profession/grand_architect.png', width: 64, height: 64 },
  { id: 'architect_mason_skin', label: 'Architect Mason Profession Overlay', relPath: 'textures/entity/villager/profession/architect_mason.png', width: 64, height: 64 },
  { id: 'icon', label: 'Mod Icon (128×128)', relPath: 'icon.png', width: 128, height: 128 },
];

function paintRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function paintNoiseWood(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, shades: string[]) {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      const idx = Math.abs((px * 13 + py * 7 + (px ^ py)) % shades.length);
      ctx.fillStyle = shades[idx];
      ctx.fillRect(px, py, 1, 1);
    }
  }
}

export function renderArchitectTextureCanvas(id: string): HTMLCanvasElement {
  const spec = GRAND_ARCHITECT_TEXTURE_SPECS.find((s) => s.id === id) ?? GRAND_ARCHITECT_TEXTURE_SPECS[0];
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  switch (id) {
    case 'drafting_table_top': {
      paintNoiseWood(ctx, 0, 0, 16, 16, ['#7A5432', '#6B4829', '#8A603B']);
      // Brass corner brackets
      paintRect(ctx, 0, 0, 3, 1, '#DFB252');
      paintRect(ctx, 0, 0, 1, 3, '#DFB252');
      paintRect(ctx, 13, 0, 3, 1, '#DFB252');
      paintRect(ctx, 15, 0, 1, 3, '#DFB252');
      paintRect(ctx, 0, 15, 3, 1, '#DFB252');
      paintRect(ctx, 0, 13, 1, 3, '#DFB252');
      paintRect(ctx, 13, 15, 3, 1, '#DFB252');
      paintRect(ctx, 15, 13, 1, 3, '#DFB252');
      // Blueprint sheet
      paintRect(ctx, 2, 2, 12, 12, '#1F3F5B');
      paintRect(ctx, 3, 3, 10, 10, '#2B5B84');
      // Architectural castle silhouette in crisp white ink
      paintRect(ctx, 4, 5, 2, 6, '#E8F2FA');
      paintRect(ctx, 10, 5, 2, 6, '#E8F2FA');
      paintRect(ctx, 6, 7, 4, 4, '#DCEAF5');
      paintRect(ctx, 7, 9, 2, 2, '#1F3F5B');
      paintRect(ctx, 4, 4, 1, 1, '#E8F2FA');
      paintRect(ctx, 11, 4, 1, 1, '#E8F2FA');
      paintRect(ctx, 6, 6, 1, 1, '#E8F2FA');
      paintRect(ctx, 9, 6, 1, 1, '#E8F2FA');
      // Brass ruler bar
      paintRect(ctx, 2, 13, 12, 1, '#E5BD61');
      break;
    }
    case 'drafting_table_side': {
      paintNoiseWood(ctx, 0, 0, 16, 16, ['#6E4A2A', '#5D3D22', '#7E5634']);
      paintRect(ctx, 0, 0, 16, 2, '#4A2F18');
      paintRect(ctx, 0, 2, 16, 1, '#DFB252');
      paintRect(ctx, 1, 4, 14, 10, '#53351C');
      paintRect(ctx, 2, 5, 12, 8, '#6B4628');
      // Rolled blueprint drawer
      paintRect(ctx, 4, 7, 8, 4, '#2B5B84');
      paintRect(ctx, 4, 8, 8, 2, '#E8F2FA');
      paintRect(ctx, 7, 8, 2, 2, '#DFB252');
      paintRect(ctx, 0, 14, 16, 2, '#3D2714');
      break;
    }
    case 'supply_depot_top': {
      paintNoiseWood(ctx, 0, 0, 16, 16, ['#8C6239', '#7C5430', '#9A6E43']);
      paintRect(ctx, 0, 0, 16, 2, '#3F464D');
      paintRect(ctx, 0, 14, 16, 2, '#3F464D');
      paintRect(ctx, 0, 0, 2, 16, '#3F464D');
      paintRect(ctx, 14, 0, 2, 16, '#3F464D');
      // Diagonal brass strapping & lock emblem
      paintRect(ctx, 2, 7, 12, 2, '#DFB252');
      paintRect(ctx, 7, 2, 2, 12, '#DFB252');
      paintRect(ctx, 6, 6, 4, 4, '#1F3F5B');
      paintRect(ctx, 7, 7, 2, 2, '#E8F2FA');
      break;
    }
    case 'supply_depot_side': {
      paintNoiseWood(ctx, 0, 0, 16, 16, ['#7D5531', '#6D4929', '#8E633C']);
      paintRect(ctx, 0, 0, 16, 2, '#3F464D');
      paintRect(ctx, 0, 14, 16, 2, '#3F464D');
      paintRect(ctx, 0, 0, 2, 16, '#3F464D');
      paintRect(ctx, 14, 0, 2, 16, '#3F464D');
      paintRect(ctx, 3, 4, 10, 8, '#5E3E22');
      paintRect(ctx, 4, 5, 8, 6, '#9B7048');
      paintRect(ctx, 6, 6, 4, 4, '#DFB252');
      paintRect(ctx, 7, 7, 2, 2, '#1F3F5B');
      break;
    }
    case 'architect_codex': {
      paintRect(ctx, 3, 2, 10, 12, '#1F3F5B');
      paintRect(ctx, 4, 2, 9, 12, '#2B5B84');
      paintRect(ctx, 3, 2, 2, 12, '#152A3D');
      paintRect(ctx, 5, 3, 7, 1, '#DFB252');
      paintRect(ctx, 5, 12, 7, 1, '#DFB252');
      paintRect(ctx, 11, 4, 1, 8, '#DFB252');
      // Compass emblem
      paintRect(ctx, 7, 5, 2, 6, '#E8F2FA');
      paintRect(ctx, 6, 8, 4, 1, '#E8F2FA');
      paintRect(ctx, 7, 7, 2, 2, '#DFB252');
      // Pages bottom edge
      paintRect(ctx, 4, 13, 8, 1, '#F4F1EA');
      break;
    }
    case 'blueprint_scroll': {
      paintRect(ctx, 3, 4, 10, 8, '#2B5B84');
      paintRect(ctx, 4, 5, 8, 6, '#3A72A3');
      paintRect(ctx, 2, 3, 12, 2, '#1F3F5B');
      paintRect(ctx, 2, 11, 12, 2, '#1F3F5B');
      paintRect(ctx, 1, 3, 1, 2, '#DFB252');
      paintRect(ctx, 14, 3, 1, 2, '#DFB252');
      paintRect(ctx, 1, 11, 1, 2, '#DFB252');
      paintRect(ctx, 14, 11, 1, 2, '#DFB252');
      // White schematic grid lines
      paintRect(ctx, 5, 6, 6, 1, '#E8F2FA');
      paintRect(ctx, 5, 8, 4, 1, '#E8F2FA');
      paintRect(ctx, 10, 7, 1, 3, '#DFB252');
      break;
    }
    case 'grand_architect_skin': {
      ctx.clearRect(0, 0, 64, 64);
      // Deep Prussian blueprint inner tunic & outer surveyor's coat across exact Villager 64x64 UVs
      paintRect(ctx, 16, 20, 28, 18, '#17324A');
      paintRect(ctx, 0, 38, 28, 20, '#1F3F5B');
      paintRect(ctx, 6, 44, 8, 14, '#274E70');
      // Brass & parchment lapels + blueprint sash
      paintRect(ctx, 6, 44, 2, 7, '#DFB252');
      paintRect(ctx, 12, 44, 2, 7, '#DFB252');
      paintRect(ctx, 8, 45, 4, 6, '#F4F1EA');
      paintRect(ctx, 9, 46, 2, 4, '#2B5B84');
      // Rolled blueprint scroll tucked at hip
      paintRect(ctx, 1, 49, 4, 5, '#E8F2FA');
      paintRect(ctx, 2, 50, 2, 3, '#2B5B84');
      paintRect(ctx, 1, 49, 4, 1, '#DFB252');
      // Brass-buckled leather belt (outer + inner)
      paintRect(ctx, 0, 51, 28, 2, '#4A2F18');
      paintRect(ctx, 8, 51, 4, 2, '#DFB252');
      paintRect(ctx, 9, 51, 2, 1, '#FFF3B0');
      paintRect(ctx, 16, 30, 28, 2, '#4A2F18');
      paintRect(ctx, 24, 30, 4, 2, '#DFB252');
      // Legs / Trousers & Boots (0, 22, 16, 16)
      paintRect(ctx, 0, 22, 16, 10, '#17324A');
      paintRect(ctx, 0, 32, 16, 1, '#DFB252');
      paintRect(ctx, 0, 33, 16, 2, '#24180F');
      paintRect(ctx, 0, 35, 16, 3, '#140D08');
      // Dark boots
      paintRect(ctx, 0, 58, 28, 4, '#24180F');
      paintRect(ctx, 0, 62, 28, 2, '#140D08');
      paintRect(ctx, 6, 58, 8, 1, '#DFB252');
      // Folded sleeves & gilded cuffs
      paintRect(ctx, 44, 22, 16, 12, '#1F3F5B');
      paintRect(ctx, 44, 32, 16, 2, '#DFB252');
      paintRect(ctx, 40, 38, 20, 8, '#274E70');
      paintRect(ctx, 40, 42, 20, 2, '#DFB252');
      paintRect(ctx, 46, 42, 4, 4, '#F4F1EA');
      // Grand Architect velvet cap with brass band & compass crest
      paintRect(ctx, 32, 0, 32, 11, '#1F3F5B');
      paintRect(ctx, 32, 10, 32, 1, '#DFB252');
      paintRect(ctx, 32, 9, 32, 1, '#B98520');
      paintRect(ctx, 42, 8, 4, 3, '#DFB252');
      paintRect(ctx, 43, 9, 2, 2, '#FFF3B0');
      break;
    }
    case 'architect_mason_skin': {
      ctx.clearRect(0, 0, 64, 64);
      // Slate tunic + stitched leather Mason apron across exact Villager 64x64 UVs
      paintRect(ctx, 16, 20, 28, 18, '#4D5359');
      paintRect(ctx, 0, 38, 28, 20, '#5A6168');
      paintRect(ctx, 6, 44, 8, 14, '#7D5531');
      paintRect(ctx, 7, 45, 6, 12, '#8F633B');
      // Apron straps & brass studs
      paintRect(ctx, 7, 44, 1, 8, '#4A311B');
      paintRect(ctx, 12, 44, 1, 8, '#4A311B');
      paintRect(ctx, 7, 49, 1, 1, '#DFB252');
      paintRect(ctx, 12, 49, 1, 1, '#DFB252');
      // Chisel & trowel tool pocket
      paintRect(ctx, 8, 46, 4, 3, '#4A311B');
      paintRect(ctx, 9, 45, 1, 2, '#B9C2CC');
      paintRect(ctx, 11, 45, 1, 2, '#DFB252');
      // Heavy tool belt & steel buckle
      paintRect(ctx, 0, 51, 28, 2, '#3D2714');
      paintRect(ctx, 8, 51, 4, 2, '#9FA8B3');
      paintRect(ctx, 9, 51, 2, 1, '#E2E8F0');
      paintRect(ctx, 16, 30, 28, 2, '#3D2714');
      paintRect(ctx, 24, 30, 4, 2, '#9FA8B3');
      // Legs / Work Trousers & Steel-Toed Boots (0, 22, 16, 16)
      paintRect(ctx, 0, 22, 16, 10, '#4D5359');
      paintRect(ctx, 0, 32, 16, 1, '#9FA8B3');
      paintRect(ctx, 0, 33, 16, 2, '#2E2A27');
      paintRect(ctx, 0, 35, 16, 3, '#1A1715');
      // Steel-toed work boots
      paintRect(ctx, 0, 58, 28, 4, '#2E2A27');
      paintRect(ctx, 0, 62, 28, 2, '#1A1715');
      paintRect(ctx, 6, 58, 8, 1, '#9FA8B3');
      // Rolled work sleeves & leather gloves
      paintRect(ctx, 44, 22, 16, 12, '#5A6168');
      paintRect(ctx, 44, 32, 16, 2, '#9FA8B3');
      paintRect(ctx, 40, 38, 20, 8, '#6B727A');
      paintRect(ctx, 40, 42, 20, 2, '#9FA8B3');
      paintRect(ctx, 46, 42, 4, 4, '#6E4A2A');
      // Reinforced leather mason cap with steel band
      paintRect(ctx, 32, 0, 32, 10, '#6E4A2A');
      paintRect(ctx, 32, 9, 32, 2, '#9FA8B3');
      paintRect(ctx, 42, 8, 4, 3, '#9FA8B3');
      paintRect(ctx, 43, 9, 2, 1, '#DFB252');
      break;
    }
    case 'icon': {
      paintRect(ctx, 0, 0, 128, 128, '#162C40');
      paintRect(ctx, 8, 8, 112, 112, '#1F3F5B');
      paintRect(ctx, 12, 12, 104, 104, '#2B5B84');
      // Subtle grid lines
      ctx.strokeStyle = 'rgba(232,242,250,0.18)';
      ctx.lineWidth = 2;
      for (let g = 24; g < 112; g += 16) {
        ctx.beginPath();
        ctx.moveTo(g, 12);
        ctx.lineTo(g, 116);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(12, g);
        ctx.lineTo(116, g);
        ctx.stroke();
      }
      // Crisp pixel castle monument emblem
      paintRect(ctx, 28, 42, 18, 56, '#E8F2FA');
      paintRect(ctx, 82, 42, 18, 56, '#E8F2FA');
      paintRect(ctx, 46, 56, 36, 42, '#DCEAF5');
      paintRect(ctx, 28, 34, 6, 8, '#E8F2FA');
      paintRect(ctx, 40, 34, 6, 8, '#E8F2FA');
      paintRect(ctx, 82, 34, 6, 8, '#E8F2FA');
      paintRect(ctx, 94, 34, 6, 8, '#E8F2FA');
      paintRect(ctx, 56, 72, 16, 26, '#1F3F5B');
      // Brass compass arch bar
      paintRect(ctx, 22, 98, 84, 8, '#DFB252');
      paintRect(ctx, 8, 8, 112, 4, '#DFB252');
      paintRect(ctx, 8, 116, 112, 4, '#DFB252');
      break;
    }
  }
  return canvas;
}

export function renderArchitectTextureDataUrl(id: string): string | null {
  if (typeof document === 'undefined') return null;
  return renderArchitectTextureCanvas(id).toDataURL('image/png');
}
