export interface ToolkitTextureSpec {
  id: string;
  modId: 'builderkit' | 'trailkit';
  label: string;
  zipPath: string;
  size: number;
  description: string;
}

export const BUILDER_KIT_TEXTURE_SPECS: ToolkitTextureSpec[] = [
  { id: 'builderkit_icon', modId: 'builderkit', label: "Builder's Field Kit Icon", zipPath: 'src/main/resources/assets/builderkit/icon.png', size: 64, description: 'Mod icon with brass ruler, symmetry wand, and lantern.' },
  { id: 'symmetry_wand', modId: 'builderkit', label: 'Symmetry Wand', zipPath: 'src/main/resources/assets/builderkit/textures/item/symmetry_wand.png', size: 16, description: 'Brass-tipped mirror wand with cyan crystal.' },
  { id: 'tape_measure', modId: 'builderkit', label: 'Tape Measure', zipPath: 'src/main/resources/assets/builderkit/textures/item/tape_measure.png', size: 16, description: 'Coiled yellow surveyor tape measure.' },
  { id: 'chalk_stick', modId: 'builderkit', label: 'Chalk Stick', zipPath: 'src/main/resources/assets/builderkit/textures/item/chalk_stick.png', size: 16, description: 'Bright erasable chalk marking stick.' },
  { id: 'moss_brush', modId: 'builderkit', label: 'Moss Brush', zipPath: 'src/main/resources/assets/builderkit/textures/item/moss_brush.png', size: 16, description: 'Wood-handled moss & stone scrubbing brush.' },
  { id: 'torch_launcher', modId: 'builderkit', label: 'Torch Launcher', zipPath: 'src/main/resources/assets/builderkit/textures/item/torch_launcher.png', size: 16, description: 'Wooden cave torch-slinger with ember tip.' },
  { id: 'marker_post', modId: 'builderkit', label: 'Marker Post Block', zipPath: 'src/main/resources/assets/builderkit/textures/block/marker_post.png', size: 16, description: 'Stamped chalk marker block face.' },
  { id: 'lantern_pole', modId: 'builderkit', label: 'Lantern Pole Block', zipPath: 'src/main/resources/assets/builderkit/textures/block/lantern_pole.png', size: 16, description: 'Stackable iron & oak streetlamp post texture.' },
];

export const TRAIL_KIT_TEXTURE_SPECS: ToolkitTextureSpec[] = [
  { id: 'trailkit_icon', modId: 'trailkit', label: 'Trail & Camp Kit Icon', zipPath: 'src/main/resources/assets/trailkit/icon.png', size: 64, description: 'Mod icon with toolbelt buckle, plaid cloth & campfire.' },
  { id: 'toolbelt', modId: 'trailkit', label: 'Toolbelt Pouch', zipPath: 'src/main/resources/assets/trailkit/textures/item/toolbelt.png', size: 16, description: 'Leather waist toolbelt with brass clasp.' },
  { id: 'timber_saw', modId: 'trailkit', label: 'Timber Saw', zipPath: 'src/main/resources/assets/trailkit/textures/item/timber_saw.png', size: 16, description: 'Toothed steel felling saw with oak grip.' },
  { id: 'leaf_rake', modId: 'trailkit', label: 'Leaf Rake', zipPath: 'src/main/resources/assets/trailkit/textures/item/leaf_rake.png', size: 16, description: 'Bamboo fan rake for sweeping leaves & seeds.' },
  { id: 'pocket_satchel', modId: 'trailkit', label: 'Pocket Satchel', zipPath: 'src/main/resources/assets/trailkit/textures/item/pocket_satchel.png', size: 16, description: 'Stitched leather satchel with magnet ring.' },
  { id: 'roasting_stick', modId: 'trailkit', label: 'Roasting Stick', zipPath: 'src/main/resources/assets/trailkit/textures/item/roasting_stick.png', size: 16, description: 'Skewer stick with toasted marshmallow.' },
  { id: 'thermos_flask', modId: 'trailkit', label: 'Thermos Flask', zipPath: 'src/main/resources/assets/trailkit/textures/item/thermos_flask.png', size: 16, description: 'Insulated trail thermos with red cap.' },
  { id: 'deposit_lectern', modId: 'trailkit', label: 'Deposit Lectern Block', zipPath: 'src/main/resources/assets/trailkit/textures/block/deposit_lectern.png', size: 16, description: 'Chest-sorting lectern stencil front.' },
  { id: 'picnic_blanket', modId: 'trailkit', label: 'Picnic Blanket Block', zipPath: 'src/main/resources/assets/trailkit/textures/block/picnic_blanket.png', size: 16, description: 'Warm crimson & cream plaid picnic cloth.' },
];

function fillRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function hash2d(x: number, y: number, seed: number): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

function drawPlanks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: string[],
  seam: string,
  seed: number,
) {
  for (let y = 0; y < h; y++) {
    const isSeam = y % 4 === 3;
    for (let x = 0; x < w; x++) {
      if (isSeam) {
        fillRect(ctx, x, y, 1, 1, seam);
      } else {
        const isTopEdge = y % 4 === 0;
        const idx = Math.floor(hash2d(x, y, seed) * palette.length);
        let col = palette[idx];
        if (isTopEdge && hash2d(x, y, seed + 5) > 0.35) col = palette[palette.length - 1];
        fillRect(ctx, x, y, 1, 1, col);
      }
    }
  }
}

function paintTexture(id: string, ctx: CanvasRenderingContext2D, size: number) {
  const px = (x: number, y: number, color: string, w = 1, h = 1) => fillRect(ctx, x, y, w, h, color);
  ctx.clearRect(0, 0, size, size);

  if (id === 'builderkit_icon') {
    // Deep blueprint slate border + beveled frame
    px(0, 0, '#162d3d', 64, 64);
    px(3, 3, '#234a62', 58, 58);
    px(3, 3, '#d9ab43', 58, 3);
    px(3, 58, '#8a6219', 58, 3);
    px(3, 3, '#e8c260', 3, 58);
    px(58, 3, '#8a6219', 3, 58);
    // Corner rivets
    px(4, 4, '#fff1b5', 2, 2);
    px(58, 4, '#fff1b5', 2, 2);
    px(4, 58, '#c79632', 2, 2);
    px(58, 58, '#c79632', 2, 2);
    // Inner blueprint grid backdrop
    px(6, 6, '#2b5f7d', 52, 52);
    for (let g = 14; g < 58; g += 8) {
      px(g, 6, '#347193', 1, 52);
      px(6, g, '#347193', 52, 1);
    }
    // Glowing mini lantern on upper-left
    px(11, 12, '#353e47', 12, 3);
    px(12, 15, '#ffb732', 10, 12);
    px(14, 17, '#fff1a6', 6, 8);
    px(11, 27, '#2d353e', 12, 3);
    px(15, 9, '#d9ab43', 4, 3);
    // Diagonal Symmetry Wand with dark outline & crystal sparkle
    for (let i = 0; i < 7; i++) {
      const wx = 22 + i * 3;
      const wy = 34 - i * 3;
      px(wx - 1, wy - 1, '#3b2410', 6, 6);
      px(wx, wy, i > 4 ? '#e6b23d' : '#8c5e32', 4, 4);
      px(wx, wy, i > 4 ? '#fff09d' : '#b4804a', 2, 2);
    }
    px(40, 10, '#144c5e', 14, 14);
    px(42, 12, '#41cae0', 10, 10);
    px(44, 14, '#aaf7ff', 6, 6);
    px(45, 15, '#ffffff', 3, 3);
    // Shaded brass ruler bar across foreground
    px(10, 39, '#4f350d', 44, 14);
    px(12, 41, '#d8a533', 40, 10);
    px(12, 41, '#fae084', 40, 2);
    px(12, 49, '#a87b1e', 40, 2);
    for (let x = 15; x < 50; x += 5) {
      px(x, 41, '#4a310c', 2, x % 10 === 0 ? 6 : 4);
    }
    return;
  }

  if (id === 'trailkit_icon') {
    // Deep forest moss frame + warm brass trim
    px(0, 0, '#223312', 64, 64);
    px(3, 3, '#3b5721', 58, 58);
    px(3, 3, '#e0b144', 58, 3);
    px(3, 58, '#8a6219', 58, 3);
    px(3, 3, '#f0cc6e', 3, 58);
    px(58, 3, '#8a6219', 3, 58);
    px(6, 6, '#48682b', 52, 52);
    // Starry dusk sky top strip
    px(6, 6, '#1e2c42', 52, 24);
    px(12, 10, '#ffe89c', 2, 2);
    px(26, 14, '#ffffff', 2, 2);
    px(48, 9, '#ffe89c', 2, 2);
    px(40, 18, '#b8d7f5', 2, 2);
    // Warm meadow grass band
    px(6, 28, '#5f8a38', 52, 30);
    px(6, 28, '#77ab48', 52, 4);
    // Woven crimson/cream plaid picnic blanket strip
    px(10, 38, '#6e1e18', 44, 16);
    px(12, 40, '#bf3c32', 40, 12);
    for (let x = 12; x < 52; x += 8) px(x, 40, '#f7ecd3', 3, 12);
    px(12, 44, '#f7ecd3', 40, 3);
    for (let x = 12; x < 52; x += 8) px(x, 44, '#db7c72', 3, 3);
    // Campfire flame sitting beside blanket
    px(24, 24, '#422712', 16, 4);
    px(27, 13, '#d94816', 10, 12);
    px(29, 15, '#ff9824', 6, 9);
    px(30, 18, '#fff291', 4, 5);
    // Leather toolbelt & brass buckle
    px(12, 28, '#381e0b', 40, 11);
    px(14, 30, '#854e24', 36, 7);
    px(14, 30, '#ab6a36', 36, 2);
    px(25, 27, '#5c3d0c', 14, 13);
    px(27, 29, '#f0be4a', 10, 9);
    px(29, 31, '#5e3616', 6, 5);
    px(27, 29, '#fff09d', 3, 2);
    return;
  }

  if (id === 'symmetry_wand') {
    // Dark outlined diagonal wand handle + brass collar + faceted glowing cyan crystal
    for (let i = 0; i < 9; i++) {
      const x = 2 + i;
      const y = 12 - i;
      px(x - 1, y, '#2c1c0f', 1, 2);
      px(x + 2, y + 1, '#2c1c0f', 1, 1);
      px(x, y + 2, '#2c1c0f', 2, 1);
      px(x, y, i > 5 ? '#b37f1c' : '#6e4722', 2, 2);
      px(x, y, i > 5 ? '#f5cb54' : '#9c6c3b', 1, 1);
    }
    // Faceted cyan mirror crystal head
    px(8, 2, '#0f4758', 6, 1);
    px(8, 7, '#0f4758', 5, 1);
    px(7, 3, '#0f4758', 1, 4);
    px(14, 2, '#0f4758', 1, 5);
    px(8, 3, '#33bad4', 6, 4);
    px(9, 2, '#5de0f2', 4, 2);
    px(9, 3, '#b8f8ff', 3, 2);
    px(10, 3, '#ffffff', 1, 1);
    // Floating sparkle pips
    px(4, 3, '#7beeff', 1, 1);
    px(12, 9, '#7beeff', 1, 1);
    return;
  }

  if (id === 'tape_measure') {
    // Outlined yellow surveyor housing with metal blade & black hash marks
    px(3, 3, '#3b2908', 8, 1);
    px(2, 4, '#3b2908', 1, 8);
    px(11, 4, '#3b2908', 1, 6);
    px(3, 12, '#3b2908', 12, 1);
    px(3, 4, '#d99e1c', 8, 8);
    px(3, 4, '#ffda59', 8, 2);
    px(3, 10, '#a6740d', 8, 2);
    // Grip indent
    px(5, 6, '#523714', 4, 4);
    px(6, 7, '#755122', 2, 2);
    // Extended steel blade with dark tick marks & end hook
    px(11, 9, '#39414a', 4, 1);
    px(11, 10, '#d8e0e8', 4, 2);
    px(12, 10, '#282e36', 1, 1);
    px(14, 10, '#282e36', 1, 1);
    px(14, 8, '#4a535e', 1, 5);
    return;
  }

  if (id === 'chalk_stick') {
    // Crisp outlined white chalk wrapped in cyan paper sleeve
    for (let i = 0; i < 10; i++) {
      const x = 2 + i;
      const y = 12 - i;
      px(x - 1, y, '#263942', 1, 2);
      px(x, y + 2, '#263942', 2, 1);
      px(x + 2, y, '#263942', 1, 2);
      if (i < 5) {
        px(x, y, '#2b82a6', 2, 2);
        px(x, y, '#5ec2e3', 1, 1);
      } else {
        px(x, y, '#d9e0e6', 2, 2);
        px(x, y, '#ffffff', 1, 1);
      }
    }
    px(12, 2, '#ffffff', 2, 2);
    px(13, 2, '#b7e9fa', 1, 1);
    return;
  }

  if (id === 'moss_brush') {
    // Wooden handle, brass ferrule, oak head & dense mossy bristle tufts
    for (let i = 0; i < 6; i++) {
      const x = 2 + i;
      const y = 12 - i;
      px(x - 1, y, '#301d0c', 1, 2);
      px(x, y + 2, '#301d0c', 2, 1);
      px(x, y, '#7c5128', 2, 2);
      px(x, y, '#ae7945', 1, 1);
    }
    px(7, 6, '#5c3c13', 3, 3);
    px(7, 6, '#e6b84c', 2, 2);
    // Brush head wood back
    px(6, 3, '#3b240f', 7, 1);
    px(7, 4, '#9c6c39', 6, 3);
    px(7, 4, '#c7985c', 5, 1);
    // Lush layered moss bristles
    px(8, 1, '#264d18', 6, 1);
    px(8, 2, '#4f8f34', 6, 3);
    px(9, 2, '#78c44d', 4, 2);
    px(13, 3, '#3a6b24', 1, 3);
    px(11, 1, '#9be06c', 1, 1);
    return;
  }

  if (id === 'torch_launcher') {
    // Crossbow-inspired oak frame, forged iron barrel & bright glowing torch tip
    px(1, 8, '#2d1c0c', 13, 1);
    px(1, 9, '#2d1c0c', 1, 5);
    px(1, 13, '#2d1c0c', 12, 1);
    px(2, 9, '#8c5d30', 9, 4);
    px(2, 9, '#ba854d', 9, 1);
    px(2, 12, '#5e3a1a', 9, 1);
    // Trigger grip
    px(4, 13, '#2d1c0c', 4, 2);
    px(5, 13, '#6e4521', 2, 2);
    // Iron barrel collar
    px(10, 7, '#22272e', 5, 6);
    px(11, 8, '#5a6673', 3, 4);
    px(11, 8, '#95a3b3', 2, 1);
    // Loaded torch flame sticking out
    px(11, 3, '#7d2007', 4, 5);
    px(12, 2, '#e65a14', 2, 5);
    px(12, 3, '#ffad29', 2, 4);
    px(12, 4, '#fff6a3', 1, 2);
    return;
  }

  if (id === 'marker_post') {
    // Framed oak plank border with bevel, corner iron pins, cream chalk face & bold cyan arrow
    drawPlanks(ctx, 16, 16, ['#8c6236', '#9e7242', '#b0824f', '#bd905b'], '#5c3c1c', 11);
    px(0, 0, '#422a13', 16, 1);
    px(0, 15, '#422a13', 16, 1);
    px(0, 0, '#422a13', 1, 16);
    px(15, 0, '#422a13', 1, 16);
    px(1, 1, '#c99d63', 14, 1);
    // Corner iron rivets
    px(1, 1, '#4c545e', 1, 1);
    px(14, 1, '#4c545e', 1, 1);
    px(1, 14, '#4c545e', 1, 1);
    px(14, 14, '#4c545e', 1, 1);
    // Inset cream chalk stencil board with subtle shadow
    px(2, 2, '#5c4932', 12, 12);
    px(3, 3, '#f3ecdc', 10, 10);
    px(3, 3, '#dcd1b8', 10, 1);
    px(3, 12, '#cbbda0', 10, 1);
    // Crisp high-contrast cyan arrow
    px(4, 7, '#11506b', 7, 3);
    px(4, 7, '#229ec2', 6, 2);
    px(8, 5, '#11506b', 3, 7);
    px(8, 5, '#2bb2d6', 2, 6);
    px(10, 6, '#2bb2d6', 2, 4);
    px(11, 7, '#75e3ff', 1, 2);
    return;
  }

  if (id === 'lantern_pole') {
    // Forged dark-iron lamp column with brushed sheen, brass collar & warm lantern cage
    px(0, 0, '#2a3038', 16, 16);
    px(3, 0, '#3a434d', 10, 16);
    px(5, 0, '#515c69', 6, 16);
    px(6, 0, '#788796', 2, 16);
    px(9, 0, '#333b45', 1, 16);
    // Brass band collar
    px(2, 7, '#63430e', 12, 3);
    px(3, 7, '#d9a638', 10, 2);
    px(3, 7, '#fae084', 8, 1);
    // Recessed glowing lantern window
    px(4, 1, '#1d2229', 8, 5);
    px(5, 2, '#ffab2e', 6, 3);
    px(6, 2, '#fff09e', 4, 2);
    // Iron rivets on lower base
    px(4, 12, '#1e242b', 8, 4);
    px(5, 13, '#8f9fad', 1, 1);
    px(10, 13, '#8f9fad', 1, 1);
    return;
  }

  if (id === 'toolbelt') {
    // Outlined stitched leather belt with twin pouches & gleaming gold buckle
    px(1, 4, '#2e1808', 14, 1);
    px(1, 5, '#2e1808', 1, 5);
    px(14, 5, '#2e1808', 1, 5);
    px(2, 5, '#7c4821', 12, 4);
    px(2, 5, '#a86734', 12, 1);
    px(2, 8, '#542e12', 12, 1);
    // Saddle stitching dots
    for (let x = 3; x < 13; x += 2) {
      if (x < 6 || x > 9) px(x, 6, '#d9a66a', 1, 1);
    }
    // Center brass buckle
    px(5, 4, '#473008', 6, 6);
    px(6, 4, '#e6b440', 4, 6);
    px(6, 4, '#fff09d', 3, 1);
    px(7, 6, '#4d2a10', 2, 2);
    // Twin hanging tool pouches
    for (const bx of [2, 10]) {
      px(bx, 9, '#2b1506', 4, 5);
      px(bx + 1, 9, '#6e3d19', 2, 4);
      px(bx + 1, 9, '#a66533', 2, 1);
      px(bx + 1, 11, '#e6b440', 2, 1);
    }
    return;
  }

  if (id === 'timber_saw') {
    // Oak handle + outlined serrated steel blade with bright metallic highlight
    px(1, 9, '#2e1b0b', 5, 6);
    px(2, 10, '#8f5b2d', 3, 4);
    px(2, 10, '#bd834a', 2, 2);
    px(3, 11, '#e6b440', 1, 1);
    for (let i = 0; i < 9; i++) {
      const bx = 4 + i;
      const by = 10 - i;
      px(bx - 1, by - 1, '#313942', 4, 1);
      px(bx, by, '#cfd8e3', 3, 2);
      px(bx, by, '#f5f9fc', 2, 1);
      // Alternating saw teeth on bottom edge
      if (i % 2 === 0) px(bx + 2, by + 2, '#5e6b7a', 1, 1);
    }
    return;
  }

  if (id === 'leaf_rake') {
    // Segmented bamboo shaft & fanned bamboo tines
    for (let i = 0; i < 8; i++) {
      const x = 2 + i;
      const y = 13 - i;
      px(x - 1, y, '#473612', 1, 2);
      px(x, y + 2, '#473612', 2, 1);
      px(x, y, i % 3 === 0 ? '#96722d' : '#cfa94c', 2, 2);
      px(x, y, '#edd078', 1, 1);
    }
    // Crossbar & curved bamboo fan teeth
    px(8, 1, '#402f10', 7, 3);
    px(9, 2, '#8c6628', 5, 1);
    for (let t = 0; t < 5; t++) {
      const len = 4 - (t === 0 || t === 4 ? 1 : 0);
      px(9 + t, 4, '#b8913a', 1, len);
      px(9 + t, 4, '#edd078', 1, 1);
    }
    return;
  }

  if (id === 'pocket_satchel') {
    // Outlined stitched satchel bag + brass clasp + glowing horseshoe magnet corner badge
    px(2, 4, '#2e1808', 12, 11);
    px(3, 5, '#8c5227', 10, 9);
    px(4, 4, '#b06d38', 8, 5);
    px(4, 4, '#cf8d52', 8, 1);
    // Leather shoulder strap
    px(5, 1, '#3b200c', 6, 4);
    px(6, 2, '#6b3d1a', 4, 2);
    // Stitch line along flap
    for (let x = 4; x < 12; x += 2) px(x, 8, '#e8bc80', 1, 1);
    // Brass lock clasp
    px(7, 7, '#f0be4a', 2, 3);
    px(7, 7, '#fff2ad', 1, 1);
    // Tiny red/silver magnet emblem
    px(10, 10, '#421310', 4, 4);
    px(10, 10, '#d94538', 3, 2);
    px(11, 12, '#e3ebf2', 2, 1);
    return;
  }

  if (id === 'roasting_stick') {
    // Crisp wooden skewer with golden-toasted marshmallow puff
    for (let i = 0; i < 9; i++) {
      const x = 2 + i;
      const y = 13 - i;
      px(x - 1, y, '#2e1d0d', 1, 2);
      px(x, y, '#82552c', 1, 2);
      px(x, y, '#b07b47', 1, 1);
    }
    px(8, 2, '#59361a', 6, 6);
    px(9, 3, '#fff7e6', 4, 4);
    px(9, 3, '#ffffff', 2, 2);
    px(11, 3, '#d48d3f', 2, 2);
    px(12, 5, '#99571d', 1, 2);
    return;
  }

  if (id === 'thermos_flask') {
    // Classic trail thermos: red insulated cup cap, brushed steel-teal body, gold band
    px(4, 1, '#3b120f', 8, 4);
    px(5, 2, '#c93c32', 6, 3);
    px(5, 2, '#ed695c', 4, 1);
    px(3, 5, '#1d2b33', 10, 10);
    px(4, 5, '#43697d', 8, 9);
    px(5, 6, '#76a4bd', 2, 7);
    px(10, 6, '#2e4c5c', 2, 7);
    px(4, 9, '#e6b440', 8, 2);
    px(5, 9, '#fff09d', 3, 1);
    return;
  }

  if (id === 'deposit_lectern') {
    // Framed oak panel, corner brass rivets, cream sorting manifest & bold emerald stash arrow
    drawPlanks(ctx, 16, 16, ['#8c6236', '#9e7242', '#b0824f', '#bd905b'], '#5c3c1c', 29);
    px(0, 0, '#422a13', 16, 1);
    px(0, 15, '#422a13', 16, 1);
    px(0, 0, '#422a13', 1, 16);
    px(15, 0, '#422a13', 1, 16);
    px(1, 1, '#e6b440', 1, 1);
    px(14, 1, '#e6b440', 1, 1);
    px(1, 14, '#e6b440', 1, 1);
    px(14, 14, '#e6b440', 1, 1);
    // Parchment sheet with dark recessed lip
    px(2, 2, '#4d3720', 12, 12);
    px(3, 3, '#f2ead6', 10, 10);
    px(3, 3, '#dbd0b6', 10, 1);
    // Prominent green down-arrow into chest tray
    px(7, 4, '#244718', 2, 5);
    px(6, 4, '#4c8f32', 4, 4);
    px(7, 4, '#79c955', 2, 3);
    px(5, 7, '#244718', 6, 2);
    px(5, 7, '#4c8f32', 6, 1);
    px(6, 8, '#4c8f32', 4, 1);
    px(7, 9, '#79c955', 2, 1);
    // Mini chest tray bar
    px(4, 11, '#5e3c1b', 8, 1);
    px(5, 11, '#e6b440', 2, 1);
    px(9, 11, '#e6b440', 2, 1);
    return;
  }

  if (id === 'picnic_blanket') {
    // Rich woven red & cream gingham plaid with dark stitched hem border
    px(0, 0, '#b5342c', 16, 16);
    for (let x = 0; x < 16; x += 4) {
      px(x, 0, '#f7edd4', 2, 16);
    }
    for (let y = 0; y < 16; y += 4) {
      px(0, y, '#f7edd4', 16, 2);
    }
    for (let x = 0; x < 16; x += 4) {
      for (let y = 0; y < 16; y += 4) {
        px(x, y, '#d96e66', 2, 2);
        // Subtle woven fiber pixel variation
        if ((x + y) % 8 === 0) px(x, y, '#e68c85', 1, 1);
      }
    }
    // Subtle dark stitched seam along outer border
    for (let i = 0; i < 16; i += 2) {
      px(i, 0, '#7a1f19', 1, 1);
      px(i, 15, '#7a1f19', 1, 1);
      px(0, i, '#7a1f19', 1, 1);
      px(15, i, '#7a1f19', 1, 1);
    }
  }
}

export function renderToolkitTextureCanvas(id: string): HTMLCanvasElement {
  const spec =
    [...BUILDER_KIT_TEXTURE_SPECS, ...TRAIL_KIT_TEXTURE_SPECS].find((s) => s.id === id) ??
    BUILDER_KIT_TEXTURE_SPECS[0];
  const canvas = document.createElement('canvas');
  canvas.width = spec.size;
  canvas.height = spec.size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    paintTexture(spec.id, ctx, spec.size);
  }
  return canvas;
}
