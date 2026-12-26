/**
 * Procedural 16×16 Minecraft pixel-art textures & texture manifest for both
 * custom job-site blocks: Builder's Workbench and Foreman's Desk.
 * Zero external image dependencies; safe to import in Node tests (DOM guards).
 */

export interface WorkstationTextureSpec {
  id: string;
  block: 'builders_workbench' | 'foremans_desk';
  faceLabel: string;
  fileName: string; // e.g. builders_workbench_top.png
}

export const WORKSTATION_TEXTURE_SPECS: WorkstationTextureSpec[] = [
  { id: 'wb_top', block: 'builders_workbench', faceLabel: 'Top', fileName: 'builders_workbench_top.png' },
  { id: 'wb_front', block: 'builders_workbench', faceLabel: 'Front', fileName: 'builders_workbench_front.png' },
  { id: 'wb_side', block: 'builders_workbench', faceLabel: 'Side', fileName: 'builders_workbench_side.png' },
  { id: 'wb_bottom', block: 'builders_workbench', faceLabel: 'Bottom', fileName: 'builders_workbench_bottom.png' },
  { id: 'wb_iron', block: 'builders_workbench', faceLabel: 'Iron Trim', fileName: 'builders_workbench_iron.png' },
  { id: 'desk_top', block: 'foremans_desk', faceLabel: 'Top', fileName: 'foremans_desk_top.png' },
  { id: 'desk_front', block: 'foremans_desk', faceLabel: 'Front', fileName: 'foremans_desk_front.png' },
  { id: 'desk_side', block: 'foremans_desk', faceLabel: 'Side', fileName: 'foremans_desk_side.png' },
  { id: 'desk_bottom', block: 'foremans_desk', faceLabel: 'Bottom', fileName: 'foremans_desk_bottom.png' },
  { id: 'desk_brass', block: 'foremans_desk', faceLabel: 'Brass Trim', fileName: 'foremans_desk_brass.png' },
  { id: 'desk_lantern', block: 'foremans_desk', faceLabel: 'Lantern', fileName: 'foremans_desk_lantern.png' },
];

function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makeCanvas16(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  px: (x: number, y: number, color: string, w?: number, h?: number) => void;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const px = (x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  return { canvas, ctx, px };
}

function drawPlanks(
  px: (x: number, y: number, color: string, w?: number, h?: number) => void,
  yStart: number,
  yEnd: number,
  palette: [string, string, string, string],
  seamColor: string,
  seedOffset: number
) {
  for (let y = yStart; y < yEnd; y++) {
    const rowInPlank = (y - yStart) % 4;
    const isSeam = rowInPlank === 3;
    const isTopHighlight = rowInPlank === 0;
    for (let x = 0; x < 16; x++) {
      if (isSeam) {
        px(x, y, seamColor);
      } else {
        const r = seeded(x * 13 + y * 29 + seedOffset);
        let col = r < 0.2 ? palette[0] : r < 0.52 ? palette[1] : r < 0.82 ? palette[2] : palette[3];
        if (isTopHighlight && r > 0.3) col = palette[3];
        else if (rowInPlank === 2 && r < 0.38) col = palette[0];
        px(x, y, col);
      }
    }
    if (!isSeam && rowInPlank === 1) {
      const jointX = ((Math.floor((y - yStart) / 4) * 7 + 4 + seedOffset) % 14) + 1;
      px(jointX, y - 1, seamColor, 1, 3);
      if (jointX + 1 < 16) px(jointX + 1, y - 1, palette[3], 1, 1);
    }
  }
}

function drawCobble(
  px: (x: number, y: number, color: string, w?: number, h?: number) => void,
  yStart: number,
  yEnd: number,
  seedOffset: number
) {
  // Deep mortar bed
  px(0, yStart, '#343638', 16, yEnd - yStart);
  const stoneMid = ['#636669', '#73767A', '#83868A', '#7A7D82', '#6C6F73'];
  const stoneHi = ['#969A9E', '#A4A8AC', '#8F9398'];
  const stoneLo = ['#4B4E51', '#53565A', '#45484B'];
  const rowH = 4;
  for (let rowStart = yStart; rowStart < yEnd; rowStart += rowH) {
    const rowIdx = Math.floor((rowStart - yStart) / rowH);
    const offset = rowIdx % 2 === 0 ? 0 : 3;
    const h = Math.min(rowH - 1, yEnd - rowStart - (yEnd - rowStart >= 2 ? 1 : 0));
    if (h <= 0) continue;
    let x = -offset;
    let colIdx = 0;
    while (x < 16) {
      const w = 4 + (Math.floor(seeded(rowIdx * 19 + colIdx * 11 + seedOffset) * 3));
      const sx = Math.max(0, x);
      const ex = Math.min(16, x + w - 1);
      const sw = ex - sx;
      if (sw > 0) {
        const seed = rowIdx * 37 + colIdx * 23 + seedOffset;
        const base = stoneMid[Math.floor(seeded(seed) * stoneMid.length)];
        const hi = stoneHi[Math.floor(seeded(seed + 5) * stoneHi.length)];
        const lo = stoneLo[Math.floor(seeded(seed + 9) * stoneLo.length)];
        px(sx, rowStart, base, sw, h);
        px(sx, rowStart, hi, sw, 1); // crisp top edge bevel
        if (sx === x && sw > 1) px(sx, rowStart, hi, 1, Math.max(1, h - 1));
        if (h >= 2) px(sx, rowStart + h - 1, lo, sw, 1); // bottom shadow lip
        for (let dy = 0; dy < h; dy++) {
          for (let dx = 0; dx < sw; dx++) {
            const n = seeded((sx + dx) * 17 + (rowStart + dy) * 31 + seedOffset);
            if (n > 0.84) px(sx + dx, rowStart + dy, hi);
            else if (n < 0.14) px(sx + dx, rowStart + dy, lo);
          }
        }
      }
      x += w;
      colIdx++;
    }
  }
}

export function renderWorkstationTextureCanvas(specId: string): HTMLCanvasElement | null {
  const c = makeCanvas16();
  if (!c) return null;
  const { canvas, px } = c;

  const oak: [string, string, string, string] = ['#8F6735', '#A57A42', '#BA8F53', '#CFA56A'];
  const darkOak: [string, string, string, string] = ['#382312', '#472D17', '#58391F', '#6B4728'];

  switch (specId) {
    case 'wb_top': {
      drawPlanks(px, 0, 16, oak, '#5E401F', 11);
      // Dark beveled oak frame + inner highlight rim
      px(0, 0, '#462E14', 16, 1);
      px(0, 15, '#3E2811', 16, 1);
      px(0, 0, '#462E14', 1, 16);
      px(15, 0, '#3E2811', 1, 16);
      px(1, 1, '#D7AF71', 14, 1);
      px(1, 1, '#CFA56A', 1, 14);
      // Forged iron corner rivets with specular highlight
      px(1, 1, '#4C535A', 2, 2); px(1, 1, '#C5CDD4', 1, 1);
      px(13, 1, '#4C535A', 2, 2); px(13, 1, '#C5CDD4', 1, 1);
      px(1, 13, '#4C535A', 2, 2); px(1, 13, '#C5CDD4', 1, 1);
      px(13, 13, '#4C535A', 2, 2); px(13, 13, '#C5CDD4', 1, 1);
      // Outlined Blueprint mat pinned to left side of workbench
      px(2, 3, '#10273B', 7, 10);
      px(3, 4, '#245B8A', 5, 8);
      px(3, 4, '#3675A8', 5, 1);
      px(4, 5, '#EAF4FC', 3, 1);
      px(4, 7, '#EAF4FC', 3, 3);
      px(5, 8, '#245B8A', 1, 2);
      px(3, 11, '#1A456A', 5, 1);
      // Outlined steel saw blade & contoured oak handle on right side
      px(10, 2, '#32383E', 4, 7);
      px(11, 3, '#C2CCD4', 2, 5);
      px(11, 3, '#EEF3F7', 1, 4);
      px(10, 4, '#8A949E', 1, 1); px(10, 6, '#8A949E', 1, 1); // saw teeth
      px(10, 9, '#3A210F', 4, 3);
      px(11, 10, '#A56A36', 2, 1);
      px(11, 9, '#C78649', 1, 1);
      // Measuring brass ruler with crisp ticks
      px(9, 13, '#543A0E', 5, 2);
      px(10, 13, '#E8C054', 3, 1);
      px(11, 13, '#543A0E', 1, 1);
      break;
    }

    case 'wb_front': {
      // Upper oak cabinet with crisp overhanging tabletop shadow
      drawPlanks(px, 0, 11, oak, '#5A3D1D', 23);
      px(0, 0, '#D7AF71', 16, 2);
      px(0, 0, '#ECC98D', 16, 1);
      px(0, 2, '#4A2F14', 16, 1);
      // Side timber stiles + rivets
      px(0, 2, '#57391B', 1, 9);
      px(15, 2, '#57391B', 1, 9);
      // Twin recessed tool drawers with strong shadow frames & shining brass pulls
      px(2, 4, '#432A12', 5, 5);
      px(3, 5, '#9F743D', 3, 3);
      px(3, 5, '#BF9256', 3, 1);
      px(4, 6, '#F2C95A', 1, 1);

      px(9, 4, '#432A12', 5, 5);
      px(10, 5, '#9F743D', 3, 3);
      px(10, 5, '#BF9256', 3, 1);
      px(11, 6, '#F2C95A', 1, 1);
      // Cobblestone base plinth with dark transition shadow
      px(0, 10, '#3D2712', 16, 1);
      drawCobble(px, 11, 16, 37);
      break;
    }

    case 'wb_side': {
      drawPlanks(px, 0, 11, oak, '#5A3D1D', 41);
      px(0, 0, '#D7AF71', 16, 2);
      px(0, 0, '#ECC98D', 16, 1);
      px(0, 2, '#4A2F14', 16, 1);
      px(0, 2, '#57391B', 1, 9);
      px(15, 2, '#57391B', 1, 9);
      // Outlined hanging iron carpenter's square
      px(4, 4, '#2E3339', 7, 2);
      px(4, 4, '#2E3339', 2, 6);
      px(5, 4, '#C3CCD4', 5, 1);
      px(5, 4, '#9AA4AE', 1, 5);
      // Brass side peg with shadow
      px(11, 6, '#593D10', 3, 2);
      px(11, 6, '#E8BA4C', 2, 1);
      px(0, 10, '#3D2712', 16, 1);
      drawCobble(px, 11, 16, 53);
      break;
    }

    case 'wb_bottom': {
      drawCobble(px, 0, 16, 71);
      break;
    }

    case 'wb_iron': {
      // Hammered forged steel plate with bevel rim & corner rivets
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = seeded(x * 11 + y * 19 + 83);
          px(x, y, r < 0.25 ? '#4E555C' : r < 0.65 ? '#757E87' : r < 0.9 ? '#9AA4AE' : '#B8C1C9');
        }
      }
      px(0, 0, '#D1D8DE', 16, 1);
      px(0, 0, '#BDC5CC', 1, 16);
      px(0, 15, '#33383E', 16, 1);
      px(15, 0, '#33383E', 1, 16);
      px(2, 2, '#3A4046', 2, 2); px(2, 2, '#DEE4E8', 1, 1);
      px(12, 2, '#3A4046', 2, 2); px(12, 2, '#DEE4E8', 1, 1);
      px(2, 12, '#3A4046', 2, 2); px(2, 12, '#C8D0D6', 1, 1);
      px(12, 12, '#3A4046', 2, 2); px(12, 12, '#C8D0D6', 1, 1);
      break;
    }

    case 'desk_top': {
      drawPlanks(px, 0, 16, darkOak, '#211409', 101);
      // Outer dark frame + beveled highlight + brass corner plates
      px(0, 0, '#221409', 16, 1);
      px(0, 15, '#1D1107', 16, 1);
      px(0, 0, '#221409', 1, 16);
      px(15, 0, '#1D1107', 1, 16);
      px(0, 0, '#8C621D', 3, 3); px(0, 0, '#F5D26A', 2, 2); px(0, 0, '#FFF1B8', 1, 1);
      px(13, 0, '#8C621D', 3, 3); px(14, 0, '#F5D26A', 2, 2); px(14, 0, '#FFF1B8', 1, 1);
      px(0, 13, '#8C621D', 3, 3); px(0, 14, '#E0B248', 2, 2);
      px(13, 13, '#8C621D', 3, 3); px(14, 14, '#E0B248', 2, 2);
      // Crisp outlined parchment drafting sheet & blueprint inset
      px(2, 2, '#594228', 10, 12);
      px(3, 3, '#F4EBD6', 8, 10);
      px(3, 3, '#FFFFFF', 8, 1);
      px(4, 4, '#1F4D75', 6, 8);
      px(4, 5, '#2E6DA0', 6, 6);
      px(5, 5, '#EAF4FC', 4, 1);
      px(5, 7, '#EAF4FC', 4, 3);
      px(6, 8, '#2E6DA0', 2, 2);
      // Outlined inkwell & gleaming brass wax seal stamp
      px(12, 4, '#16191D', 3, 3); px(13, 4, '#3D4856', 1, 1);
      px(12, 9, '#6B4812', 3, 3); px(12, 9, '#F0C04A', 2, 2); px(12, 9, '#FFF0A8', 1, 1);
      break;
    }

    case 'desk_front': {
      drawPlanks(px, 0, 16, darkOak, '#1F1308', 113);
      // Tabletop beveled cap
      px(0, 0, '#7B5532', 16, 2);
      px(0, 0, '#966A40', 16, 1);
      px(0, 2, '#1E1208', 16, 1);
      px(0, 2, '#28180B', 1, 14);
      px(15, 2, '#28180B', 1, 14);
      // Twin recessed drawers with bright brass pulls
      px(2, 4, '#1E1208', 5, 4);
      px(3, 5, '#5E3D22', 3, 2);
      px(3, 5, '#775030', 3, 1);
      px(4, 5, '#F5CB5C');

      px(9, 4, '#1E1208', 5, 4);
      px(10, 5, '#5E3D22', 3, 2);
      px(10, 5, '#775030', 3, 1);
      px(11, 5, '#F5CB5C');
      // Signature Blueprint Blue cloth banner strip with outlined gold border
      px(1, 9, '#162F47', 14, 6);
      px(2, 10, '#245985', 12, 4);
      px(2, 10, '#F0C04A', 12, 1);
      px(2, 13, '#B58322', 12, 1);
      px(5, 11, '#FFE07A', 6, 1);
      px(7, 12, '#EAF4FC', 2, 1);
      break;
    }

    case 'desk_side': {
      drawPlanks(px, 0, 16, darkOak, '#1F1308', 127);
      px(0, 0, '#7B5532', 16, 2);
      px(0, 0, '#966A40', 16, 1);
      px(0, 2, '#1E1208', 16, 1);
      // Deep recessed panel with bright brass corner rivets
      px(2, 4, '#21140A', 12, 9);
      px(3, 5, '#583A20', 10, 7);
      px(3, 5, '#6F4A2B', 10, 1);
      px(3, 5, '#F0C04A'); px(12, 5, '#F0C04A');
      px(3, 11, '#D49E35'); px(12, 11, '#D49E35');
      break;
    }

    case 'desk_bottom': {
      drawPlanks(px, 0, 16, darkOak, '#1D1107', 139);
      break;
    }

    case 'desk_brass': {
      // Brushed antique brass plate with specular edge & corner rivets
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = seeded(x * 7 + y * 23 + 151);
          px(x, y, r < 0.25 ? '#8C621D' : r < 0.65 ? '#CFA042' : r < 0.9 ? '#ECC660' : '#F8DF8A');
        }
      }
      px(0, 0, '#FFF1B8', 16, 1);
      px(0, 0, '#F5D472', 1, 16);
      px(0, 15, '#5E3E10', 16, 1);
      px(15, 0, '#5E3E10', 1, 16);
      px(2, 2, '#6A4712', 2, 2); px(2, 2, '#FFF1B8', 1, 1);
      px(12, 2, '#6A4712', 2, 2); px(12, 2, '#FFF1B8', 1, 1);
      px(2, 12, '#6A4712', 2, 2); px(2, 12, '#F5D472', 1, 1);
      px(12, 12, '#6A4712', 2, 2); px(12, 12, '#F5D472', 1, 1);
      break;
    }

    case 'desk_lantern': {
      // Forged dark wrought-iron lantern cage with glowing amber-white core
      px(0, 0, '#1B1F24', 16, 16);
      px(1, 1, '#3B424A', 14, 14);
      px(1, 1, '#66707A', 2, 1); px(13, 1, '#66707A', 2, 1);
      px(2, 2, '#C97B18', 12, 12);
      px(3, 3, '#FFA92E', 10, 10);
      px(4, 4, '#FFD766', 8, 8);
      px(5, 4, '#FFF2AE', 6, 6);
      px(6, 5, '#FFFFFF', 4, 4);
      // Dark wrought-iron mullion crossbars
      px(7, 1, '#262B31', 2, 14);
      px(1, 7, '#262B31', 14, 2);
      px(7, 7, '#3B424A', 1, 1);
      break;
    }
  }

  return canvas;
}

export function getWorkstationTextureDataUrl(specId: string): string | null {
  const c = renderWorkstationTextureCanvas(specId);
  return c ? c.toDataURL('image/png') : null;
}

/** Builds a multi-element Minecraft block model JSON for Builder's Workbench (0–16 coord space). */
export function buildBuildersWorkbenchModelJson(modId: string, hasCustomUpload: boolean): string {
  const frontTex = hasCustomUpload ? `${modId}:block/builders_workbench` : `${modId}:block/builders_workbench_front`;
  const sideTex = hasCustomUpload ? `${modId}:block/builders_workbench` : `${modId}:block/builders_workbench_side`;
  const topTex = hasCustomUpload ? `${modId}:block/builders_workbench` : `${modId}:block/builders_workbench_top`;
  const bottomTex = `${modId}:block/builders_workbench_bottom`;
  const ironTex = `${modId}:block/builders_workbench_iron`;

  return JSON.stringify(
    {
      parent: 'minecraft:block/block',
      textures: {
        particle: frontTex,
        front: frontTex,
        side: sideTex,
        top: topTex,
        bottom: bottomTex,
        iron: ironTex,
      },
      elements: [
        // Main cabinet body resting on cobblestone plinth (y: 0 -> 13)
        {
          from: [1, 0, 1],
          to: [15, 13, 15],
          faces: {
            north: { texture: '#front', cullface: undefined },
            south: { texture: '#side' },
            east: { texture: '#side' },
            west: { texture: '#side' },
            down: { texture: '#bottom', cullface: 'down' },
          },
        },
        // Overhanging oak & blueprint tabletop slab (y: 13 -> 16)
        {
          from: [0, 13, 0],
          to: [16, 16, 16],
          faces: {
            up: { texture: '#top', cullface: 'up' },
            down: { texture: '#bottom' },
            north: { texture: '#side' },
            south: { texture: '#side' },
            east: { texture: '#side' },
            west: { texture: '#side' },
          },
        },
        // Front iron vise jaw mounted on north lip
        {
          from: [10, 12, -1],
          to: [14, 15, 1],
          faces: {
            up: { texture: '#iron' },
            down: { texture: '#iron' },
            north: { texture: '#iron' },
            south: { texture: '#iron' },
            east: { texture: '#iron' },
            west: { texture: '#iron' },
          },
        },
      ],
    },
    null,
    2
  );
}

/** Builds a multi-element Minecraft block model JSON for Foreman's Desk (0–16 coord space, non-opaque). */
export function buildForemansDeskModelJson(modId: string, hasCustomUpload: boolean): string {
  const frontTex = hasCustomUpload ? `${modId}:block/foremans_desk` : `${modId}:block/foremans_desk_front`;
  const sideTex = hasCustomUpload ? `${modId}:block/foremans_desk` : `${modId}:block/foremans_desk_side`;
  const topTex = hasCustomUpload ? `${modId}:block/foremans_desk` : `${modId}:block/foremans_desk_top`;
  const bottomTex = `${modId}:block/foremans_desk_bottom`;
  const brassTex = `${modId}:block/foremans_desk_brass`;
  const lanternTex = `${modId}:block/foremans_desk_lantern`;

  const leg = (x1: number, z1: number) => ({
    from: [x1, 0, z1],
    to: [x1 + 2, 12, z1 + 2],
    faces: {
      north: { texture: '#bottom' },
      south: { texture: '#bottom' },
      east: { texture: '#bottom' },
      west: { texture: '#bottom' },
      down: { texture: '#bottom', cullface: 'down' },
    },
  });

  return JSON.stringify(
    {
      parent: 'minecraft:block/block',
      textures: {
        particle: frontTex,
        front: frontTex,
        side: sideTex,
        top: topTex,
        bottom: bottomTex,
        brass: brassTex,
        lantern: lanternTex,
      },
      elements: [
        // Four dark oak legs grounded flush at y = 0
        leg(1, 1),
        leg(13, 1),
        leg(1, 13),
        leg(13, 13),
        // Recessed drafting drawer cabinet (y: 6 -> 13)
        {
          from: [2, 6, 2],
          to: [14, 13, 14],
          faces: {
            north: { texture: '#front' },
            south: { texture: '#side' },
            east: { texture: '#side' },
            west: { texture: '#side' },
            down: { texture: '#bottom' },
          },
        },
        // Overhanging tabletop deck with blueprint sheet (y: 13 -> 16)
        {
          from: [0, 13, 0],
          to: [16, 16, 16],
          faces: {
            up: { texture: '#top', cullface: 'up' },
            down: { texture: '#bottom' },
            north: { texture: '#side' },
            south: { texture: '#side' },
            east: { texture: '#side' },
            west: { texture: '#side' },
          },
        },
        // Brass lantern base, warm glass core, and cap sitting on tabletop back-right
        {
          from: [11, 16, 2],
          to: [14, 17, 5],
          faces: {
            up: { texture: '#brass' },
            north: { texture: '#brass' },
            south: { texture: '#brass' },
            east: { texture: '#brass' },
            west: { texture: '#brass' },
          },
        },
        {
          from: [11.5, 17, 2.5],
          to: [13.5, 20, 4.5],
          faces: {
            north: { texture: '#lantern' },
            south: { texture: '#lantern' },
            east: { texture: '#lantern' },
            west: { texture: '#lantern' },
          },
        },
        {
          from: [11, 20, 2],
          to: [14, 21, 5],
          faces: {
            up: { texture: '#brass' },
            down: { texture: '#brass' },
            north: { texture: '#brass' },
            south: { texture: '#brass' },
            east: { texture: '#brass' },
            west: { texture: '#brass' },
          },
        },
      ],
    },
    null,
    2
  );
}
