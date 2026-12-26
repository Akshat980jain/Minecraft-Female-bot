/**
 * Crisp pixel-art PNG generator for both Village Charter & Life (`villagecharter`)
 * and Village World & Weather (`villageworld`). Works in browsers via Canvas AND
 * keeps safe pure-metadata specs for Node tests.
 */

export interface ExpansionTextureSpec {
  modId: 'villagecharter' | 'villageworld' | 'villagewatch';
  id: string;
  relPath: string; // relative to assets/<modId>/
  width: number;
  height: number;
  label: string;
}

export const CHARTER_TEXTURE_SPECS: ExpansionTextureSpec[] = [
  { modId: 'villagecharter', id: 'charter_icon', relPath: 'icon.png', width: 64, height: 64, label: 'Mod Icon' },
  { modId: 'villagecharter', id: 'charter_lectern_top', relPath: 'textures/block/charter_lectern_top.png', width: 16, height: 16, label: 'Charter Lectern Top' },
  { modId: 'villagecharter', id: 'charter_lectern_side', relPath: 'textures/block/charter_lectern_side.png', width: 16, height: 16, label: 'Charter Lectern Side' },
  { modId: 'villagecharter', id: 'charter_lectern_front', relPath: 'textures/block/charter_lectern_front.png', width: 16, height: 16, label: 'Charter Lectern Front' },
  { modId: 'villagecharter', id: 'house_signpost', relPath: 'textures/block/house_signpost.png', width: 16, height: 16, label: 'House Signpost' },
  { modId: 'villagecharter', id: 'festival_pole', relPath: 'textures/block/festival_pole.png', width: 16, height: 16, label: 'Festival Pole' },
  { modId: 'villagecharter', id: 'oak_table', relPath: 'textures/block/oak_table.png', width: 16, height: 16, label: 'Oak Table' },
  { modId: 'villagecharter', id: 'charter_book', relPath: 'textures/item/charter_book.png', width: 16, height: 16, label: 'Village Charter Book' },
  { modId: 'villagecharter', id: 'border_banner', relPath: 'textures/item/border_banner.png', width: 16, height: 16, label: 'Border Banner' },
  { modId: 'villagecharter', id: 'claim_key', relPath: 'textures/item/claim_key.png', width: 16, height: 16, label: 'House Claim Key' },
  { modId: 'villagecharter', id: 'charter_herald', relPath: 'textures/entity/charter_herald.png', width: 64, height: 64, label: 'Town Herald Skin (Villager UV)' },
];

export const WORLD_TEXTURE_SPECS: ExpansionTextureSpec[] = [
  { modId: 'villageworld', id: 'world_icon', relPath: 'icon.png', width: 64, height: 64, label: 'Mod Icon' },
  { modId: 'villageworld', id: 'surveyors_post_top', relPath: 'textures/block/surveyors_post_top.png', width: 16, height: 16, label: 'Surveyor Post Top' },
  { modId: 'villageworld', id: 'surveyors_post_side', relPath: 'textures/block/surveyors_post_side.png', width: 16, height: 16, label: 'Surveyor Post Side' },
  { modId: 'villageworld', id: 'road_lantern', relPath: 'textures/block/road_lantern.png', width: 16, height: 16, label: 'Road Lantern' },
  { modId: 'villageworld', id: 'directional_signpost', relPath: 'textures/block/directional_signpost.png', width: 16, height: 16, label: 'Directional Signpost' },
  { modId: 'villageworld', id: 'feed_trough_top', relPath: 'textures/block/feed_trough_top.png', width: 16, height: 16, label: 'Feed Trough Top' },
  { modId: 'villageworld', id: 'feed_trough_side', relPath: 'textures/block/feed_trough_side.png', width: 16, height: 16, label: 'Feed Trough Side' },
  { modId: 'villageworld', id: 'umbrella', relPath: 'textures/item/umbrella.png', width: 16, height: 16, label: 'Storm Umbrella' },
  { modId: 'villageworld', id: 'barnkeeper', relPath: 'textures/entity/barnkeeper.png', width: 64, height: 64, label: 'Barnkeeper Skin (Villager UV)' },
];

export const WATCH_TEXTURE_SPECS: ExpansionTextureSpec[] = [
  { modId: 'villagewatch', id: 'watch_icon', relPath: 'icon.png', width: 64, height: 64, label: 'Mod Icon' },
  { modId: 'villagewatch', id: 'guard_post_top', relPath: 'textures/block/guard_post_top.png', width: 16, height: 16, label: 'Guard Post Top' },
  { modId: 'villagewatch', id: 'guard_post_side', relPath: 'textures/block/guard_post_side.png', width: 16, height: 16, label: 'Guard Post Side' },
  { modId: 'villagewatch', id: 'training_dummy', relPath: 'textures/block/training_dummy.png', width: 16, height: 16, label: 'Training Dummy' },
  { modId: 'villagewatch', id: 'hearth_kettle_top', relPath: 'textures/block/hearth_kettle_top.png', width: 16, height: 16, label: 'Hearth Kettle Top' },
  { modId: 'villagewatch', id: 'hearth_kettle_side', relPath: 'textures/block/hearth_kettle_side.png', width: 16, height: 16, label: 'Hearth Kettle Side' },
  { modId: 'villagewatch', id: 'notice_board', relPath: 'textures/block/notice_board.png', width: 16, height: 16, label: 'Notice Board' },
  { modId: 'villagewatch', id: 'watch_horn', relPath: 'textures/item/watch_horn.png', width: 16, height: 16, label: 'Brass Watch Horn' },
  { modId: 'villagewatch', id: 'hearth_stew', relPath: 'textures/item/hearth_stew.png', width: 16, height: 16, label: 'Hearth Stew' },
  { modId: 'villagewatch', id: 'watch_captain', relPath: 'textures/entity/watch_captain.png', width: 64, height: 64, label: 'Watch Captain Skin (Villager UV)' },
  { modId: 'villagewatch', id: 'innkeeper', relPath: 'textures/entity/innkeeper.png', width: 64, height: 64, label: 'Tavern Innkeeper Skin (Villager UV)' },
];

export type PixelDrawer = (x: number, y: number, color: string, w?: number, h?: number) => void;

export function paintExpansionTexture(id: string, width: number, height: number, px: PixelDrawer, clear: () => void): void {
  const hash = (n: number) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const planks = (y0: number, y1: number, pal: string[], seam: string, seed = 1) => {
    for (let y = y0; y < y1; y++) {
      const rowInPlank = (y - y0) % 4;
      const isSeam = rowInPlank === 3;
      for (let x = 0; x < 16; x++) {
        if (isSeam) {
          px(x, y, seam);
        } else {
          const r = hash(x * 13 + y * 29 + seed);
          let col = pal[Math.floor(r * pal.length)];
          if (rowInPlank === 0 && r > 0.35) col = pal[pal.length - 1];
          else if (rowInPlank === 2 && r < 0.35) col = pal[0];
          px(x, y, col);
        }
      }
      if (!isSeam && rowInPlank === 1) {
        const jx = ((Math.floor((y - y0) / 4) * 7 + 3 + seed) % 14) + 1;
        px(jx, y - 1, seam, 1, 3);
      }
    }
  };
  const cobbleStrip = (y0: number, h: number, seed = 1) => {
    px(0, y0, '#323538', 16, h);
    const mid = ['#63666A', '#73777B', '#808489', '#6B6F73'];
    const hi = ['#9BA0A6', '#A8ADB3'];
    const lo = ['#484B4F', '#4E5256'];
    let x = -(seed % 3);
    let i = 0;
    while (x < 16) {
      const w = 4 + (Math.floor(hash(seed * 11 + i * 19) * 3));
      const sx = Math.max(0, x);
      const sw = Math.min(16, x + w - 1) - sx;
      if (sw > 0 && h > 1) {
        px(sx, y0, mid[Math.floor(hash(seed + i * 7) * mid.length)], sw, h - 1);
        px(sx, y0, hi[Math.floor(hash(seed + i * 13) * hi.length)], sw, 1);
        if (h >= 3) px(sx, y0 + h - 2, lo[Math.floor(hash(seed + i * 17) * lo.length)], sw, 1);
      }
      x += w;
      i++;
    }
  };
  const oak = ['#8F6735', '#A57A42', '#BA8F53', '#CFA56A'];
  const darkOak = ['#362212', '#472D17', '#58391F', '#6B4728'];
  const gold = '#EAB83E';
  const goldHi = '#FFF0A8';
  const goldLo = '#9C6F1B';
  const royal = '#245785';

  clear();

  switch (id) {
    case 'charter_icon': {
      // 64x64 crimson-royal Town Hall crest on beveled brass frame with corner rivets
      px(0, 0, '#132436', 64, 64);
      px(3, 3, '#214468', 58, 58);
      px(3, 3, goldHi, 58, 3); px(3, 58, goldLo, 58, 3); px(3, 3, gold, 3, 58); px(58, 3, goldLo, 3, 58);
      px(4, 4, '#FFFFFF', 2, 2); px(58, 4, goldHi, 2, 2); px(4, 58, gold, 2, 2); px(58, 58, gold, 2, 2);
      px(6, 6, '#27517C', 52, 52);
      for (let g = 14; g < 58; g += 8) px(6, g, '#2E5E8F', 52, 1);
      // Outlined pitched Town Hall roof
      px(12, 21, '#3D1514', 40, 10);
      px(16, 15, '#3D1514', 32, 8);
      px(22, 11, '#3D1514', 20, 6);
      px(14, 22, '#B63A32', 36, 8);
      px(18, 16, '#D14B42', 28, 6);
      px(24, 12, '#E56657', 16, 4);
      px(29, 7, '#593C0F', 6, 5);
      px(30, 8, gold, 4, 4); px(30, 8, goldHi, 2, 2);
      // Outlined limestone walls & fluted columns
      px(15, 30, '#4A3F2F', 34, 22);
      px(16, 30, '#F3E9D2', 32, 20);
      px(16, 30, '#C2B18E', 32, 2);
      px(20, 31, '#C9B895', 4, 19); px(20, 31, '#FFF6E3', 1, 19);
      px(30, 31, '#C9B895', 4, 19); px(30, 31, '#FFF6E3', 1, 19);
      px(40, 31, '#C9B895', 4, 19); px(40, 31, '#FFF6E3', 1, 19);
      // Oak arched doorway & brass handle
      px(26, 39, '#2B170A', 12, 12);
      px(27, 40, '#784624', 10, 10);
      px(34, 45, goldHi, 2, 2);
      // Royal crimson & gold charter ribbon
      px(12, 48, '#3B1212', 40, 7);
      px(14, 49, '#CF3838', 36, 5);
      px(18, 51, gold, 28, 2); px(18, 50, goldHi, 28, 1);
      break;
    }
    case 'world_icon': {
      // 64x64 road + lantern + umbrella + rolling meadow in beveled emerald frame
      px(0, 0, '#142B22', 64, 64);
      px(3, 3, '#2B5744', 58, 58);
      px(3, 3, '#98DEC0', 58, 3); px(3, 58, '#2F6E53', 58, 3); px(3, 3, '#72C9A4', 3, 58); px(58, 3, '#2F6E53', 3, 58);
      px(4, 4, '#E8FFF5', 2, 2); px(58, 4, '#B9F2D9', 2, 2); px(4, 58, '#55A885', 2, 2); px(58, 58, '#55A885', 2, 2);
      // Crisp sky gradient bands
      px(6, 6, '#5094C9', 52, 16);
      px(6, 22, '#73B3DF', 52, 11);
      // Sun with warm halo
      px(40, 10, '#E39A27', 12, 12);
      px(42, 12, '#FFE078', 8, 8);
      px(44, 14, '#FFF9D4', 4, 4);
      // Rolling emerald meadow
      px(6, 33, '#57943A', 52, 25);
      px(6, 30, '#3C6926', 36, 3);
      px(6, 31, '#79BD50', 35, 4);
      px(6, 31, '#98D468', 35, 1);
      // Staggered cobblestone road receding
      px(23, 34, '#41454A', 18, 24);
      px(19, 42, '#41454A', 26, 16);
      px(24, 34, '#8A8F95', 16, 24);
      px(20, 42, '#777C82', 24, 16);
      px(26, 36, '#B8BDC4', 5, 4);
      px(33, 41, '#A4AAB2', 5, 4);
      px(23, 47, '#B8BDC4', 6, 4);
      px(33, 49, '#C6CBD1', 6, 4);
      // Outlined red-and-cream striped umbrella
      px(10, 20, '#3D1514', 20, 9);
      px(12, 18, '#3D1514', 16, 4);
      px(12, 22, '#D94336', 16, 6);
      px(14, 20, '#F26B5E', 12, 2);
      px(16, 22, '#F7EFE0', 3, 6);
      px(21, 22, '#F7EFE0', 3, 6);
      px(18, 28, '#2C180B', 4, 13);
      px(19, 28, '#87552B', 2, 12);
      // Forged iron road lantern post on right
      px(44, 23, '#1C2024', 5, 27);
      px(45, 24, '#3A4148', 3, 25);
      px(41, 21, '#1B1F24', 11, 9);
      px(43, 23, '#FFB833', 7, 5);
      px(45, 24, '#FFF2AE', 3, 3);
      break;
    }
    case 'charter_lectern_top': {
      planks(0, 16, oak, '#5A3D1D', 5);
      px(0, 0, '#3B2510', 16, 1); px(0, 15, '#35200D', 16, 1); px(0, 0, '#3B2510', 1, 16); px(15, 0, '#35200D', 1, 16);
      px(1, 1, '#DDB779', 14, 1);
      px(0, 0, goldLo, 2, 2); px(0, 0, goldHi, 1, 1);
      px(14, 0, goldLo, 2, 2); px(14, 0, goldHi, 1, 1);
      px(0, 14, goldLo, 2, 2); px(0, 14, gold, 1, 1);
      px(14, 14, goldLo, 2, 2); px(14, 14, gold, 1, 1);
      // Outlined crimson velvet mat
      px(2, 2, '#3E1112', 12, 12);
      px(3, 3, '#A82F32', 10, 10);
      px(3, 3, '#C44346', 10, 1);
      // Outlined open parchment charter with wax seal
      px(3, 3, '#57432B', 10, 10);
      px(4, 3, '#F6EED9', 8, 9);
      px(4, 3, '#FFFFFF', 8, 1);
      px(7, 3, '#C5B493', 1, 9);
      px(5, 5, '#3B2818', 2, 1); px(9, 5, '#3B2818', 2, 1);
      px(5, 7, '#3B2818', 2, 1); px(9, 7, '#3B2818', 2, 1);
      px(5, 9, '#C93434', 2, 2); px(5, 9, '#FF7A70', 1, 1);
      px(9, 9, gold, 2, 2); px(9, 9, goldHi, 1, 1);
      break;
    }
    case 'charter_lectern_front': {
      planks(0, 16, darkOak, '#1E1208', 9);
      px(0, 0, '#D4AC6D', 16, 2); px(0, 0, '#EDD096', 16, 1);
      px(0, 2, '#4E3317', 16, 1);
      cobbleStrip(13, 3, 21);
      px(2, 3, '#17283A', 12, 10);
      px(3, 4, goldLo, 10, 8);
      px(4, 5, '#255885', 8, 6);
      px(3, 4, gold, 10, 1); px(3, 11, goldLo, 10, 1); px(3, 4, gold, 1, 8); px(12, 4, goldLo, 1, 8);
      px(7, 6, '#CC3535', 2, 4);
      px(6, 7, '#CC3535', 4, 2);
      px(7, 7, goldHi, 2, 2);
      break;
    }
    case 'charter_lectern_side': {
      planks(0, 16, darkOak, '#1E1208', 13);
      px(0, 0, '#D4AC6D', 16, 2); px(0, 0, '#EDD096', 16, 1);
      px(0, 2, '#4E3317', 16, 1);
      px(2, 4, '#21140A', 12, 8);
      px(3, 5, '#54371D', 10, 6);
      px(3, 5, '#6B4728', 10, 1);
      px(2, 4, gold, 12, 1);
      px(2, 11, goldLo, 12, 1);
      px(3, 5, goldHi, 1, 1); px(12, 5, goldHi, 1, 1); px(3, 10, gold, 1, 1); px(12, 10, gold, 1, 1);
      cobbleStrip(13, 3, 29);
      break;
    }
    case 'house_signpost': {
      planks(0, 16, oak, '#5A3D1D', 21);
      px(0, 0, '#3B2510', 16, 2); px(0, 14, '#35200D', 16, 2);
      px(0, 0, '#3B2510', 1, 16); px(15, 0, '#35200D', 1, 16);
      px(1, 1, goldHi, 1, 1); px(14, 1, goldHi, 1, 1); px(1, 14, gold, 1, 1); px(14, 14, gold, 1, 1);
      px(2, 3, '#57432B', 12, 10);
      px(3, 4, '#F5ECD6', 10, 8);
      px(3, 4, '#FFFFFF', 10, 1);
      // Outlined cottage emblem
      px(5, 5, '#3D1514', 6, 2); px(4, 6, '#C94238', 8, 1); px(5, 5, '#DF574B', 6, 1);
      px(5, 7, '#4A2B14', 6, 4);
      px(6, 8, '#87552B', 4, 3);
      px(7, 8, goldHi, 2, 3);
      break;
    }
    case 'festival_pole': {
      planks(0, 16, ['#D9B472', '#C9A15C', '#B78C4A', '#E3C388'], '#755324', 31);
      for (let y = 2; y < 14; y++) {
        for (let x = 2; x < 14; x++) {
          const band = Math.floor((x + y) / 3) % 3;
          px(x, y, band === 0 ? '#D93838' : band === 1 ? '#F7C93B' : '#267A54');
        }
      }
      px(1, 2, '#2B1B0C', 1, 12); px(14, 2, '#2B1B0C', 1, 12);
      px(0, 0, '#4A2F16', 16, 2); px(1, 0, goldHi, 14, 1);
      px(0, 14, '#4A2F16', 16, 2); px(1, 15, goldLo, 14, 1);
      break;
    }
    case 'oak_table': {
      planks(0, 16, oak, '#5E401F', 41);
      px(0, 0, '#3D2712', 16, 1); px(0, 15, '#35200D', 16, 1);
      px(0, 0, '#3D2712', 1, 16); px(15, 0, '#35200D', 1, 16);
      px(1, 1, '#DDB779', 14, 1);
      px(0, 0, goldHi, 2, 1); px(14, 0, goldHi, 2, 1); px(0, 15, goldLo, 2, 1); px(14, 15, goldLo, 2, 1);
      // Outlined embroidered linen hall runner
      px(4, 0, '#6E5A3E', 8, 16);
      px(5, 0, '#F5ECD6', 6, 16);
      px(5, 0, '#FFFFFF', 1, 16); px(10, 0, '#D4C6A6', 1, 16);
      px(6, 1, '#B9332D', 4, 2); px(6, 13, '#B9332D', 4, 2);
      px(7, 2, goldHi, 2, 1); px(7, 13, goldHi, 2, 1);
      px(6, 6, '#3D1514', 4, 4); px(6, 7, '#CC3535', 4, 2); px(7, 7, goldHi, 2, 2);
      break;
    }
    case 'charter_book': {
      // 1px dark Minecraft outline + royal blue cover + gold clasp + cream page edge
      px(3, 1, '#14171D', 10, 1);
      px(2, 2, '#14171D', 1, 12); px(13, 2, '#14171D', 1, 12);
      px(3, 14, '#14171D', 10, 1);
      px(3, 2, '#13304A', 2, 12); // spine
      px(5, 2, royal, 8, 10);
      px(5, 2, '#3E79B0', 8, 1); // cover highlight
      px(4, 4, goldLo, 1, 1); px(4, 9, goldLo, 1, 1); // spine ribs
      px(6, 4, goldLo, 6, 6);
      px(7, 5, gold, 4, 4);
      px(8, 6, '#CC3535', 2, 2); px(8, 6, '#FF7A70', 1, 1);
      px(5, 11, '#F5ECD6', 8, 3); // cream pages
      px(5, 12, '#CFC09F', 8, 1);
      px(12, 10, '#C93838', 1, 5); // bookmark ribbon
      break;
    }
    case 'border_banner': {
      // Outlined heraldic pennant on oak pole with brass finial
      px(6, 1, '#26180B', 4, 15);
      px(7, 2, '#9E6E3C', 2, 13);
      px(7, 1, goldHi, 2, 1); // finial
      px(3, 2, '#152536', 10, 9); // dark cloth outline
      px(4, 3, royal, 8, 6);
      px(4, 3, gold, 8, 1); px(4, 3, goldHi, 4, 1);
      px(4, 8, '#CC3535', 8, 2);
      px(6, 5, gold, 4, 2); px(7, 5, goldHi, 2, 1);
      px(3, 10, '#152536', 3, 2); px(10, 10, '#152536', 3, 2);
      break;
    }
    case 'claim_key': {
      // Outlined ornate brass house key with bright specular edges
      px(3, 3, '#3D2709', 7, 7);
      px(4, 4, gold, 5, 5);
      px(4, 4, goldHi, 3, 2);
      px(5, 5, '#3D2709', 3, 3); // key ring hole
      px(9, 5, '#3D2709', 6, 4);
      px(9, 6, gold, 5, 2);
      px(9, 6, goldHi, 5, 1);
      px(10, 8, '#3D2709', 5, 3);
      px(10, 8, '#CFA032', 1, 2);
      px(12, 8, '#CFA032', 2, 2);
      break;
    }
    case 'surveyors_post_top': {
      planks(0, 16, ['#787E84', '#8B9299', '#676C72'], '#3F4347', 51);
      px(0, 0, goldLo, 2, 2); px(0, 0, goldHi, 1, 1);
      px(14, 0, goldLo, 2, 2); px(14, 0, goldHi, 1, 1);
      px(0, 14, goldLo, 2, 2); px(0, 14, gold, 1, 1);
      px(14, 14, goldLo, 2, 2); px(14, 14, gold, 1, 1);
      px(2, 2, '#4F3E28', 12, 12);
      px(3, 3, '#F2E8CE', 10, 10);
      px(5, 3, '#C8BC9D', 1, 10); px(10, 3, '#C8BC9D', 1, 10);
      px(3, 5, '#C8BC9D', 10, 1); px(3, 10, '#C8BC9D', 10, 1);
      px(3, 10, '#3C92C4', 4, 2); px(6, 11, '#58B0DE', 4, 2);
      // Outlined compass rose
      px(7, 3, '#D13838', 2, 4); px(7, 3, '#FF7A70', 1, 2);
      px(7, 9, '#2F3F4F', 2, 4);
      px(3, 7, '#B98728', 10, 2);
      px(6, 6, '#18544D', 4, 4);
      px(7, 7, goldHi, 2, 2);
      break;
    }
    case 'surveyors_post_side': {
      planks(0, 16, oak, '#5A3D1D', 59);
      px(0, 0, '#969CA3', 16, 1); px(0, 1, '#686E75', 16, 1);
      px(0, 2, '#3A3E42', 16, 1);
      cobbleStrip(12, 4, 37);
      // Outlined brass compass crest & leather straps
      px(3, 4, '#2E1E0E', 10, 7);
      px(4, 5, gold, 8, 5); px(4, 5, goldHi, 8, 1);
      px(6, 6, '#1B665D', 4, 3);
      px(2, 7, '#3D220F', 2, 5); px(2, 8, '#9C6230', 1, 3);
      px(12, 7, '#3D220F', 2, 5); px(12, 8, '#9C6230', 1, 3);
      break;
    }
    case 'road_lantern': {
      // Forged dark wrought-iron frame with warm candle-flame amber-white core
      px(0, 0, '#1B1F24', 16, 16);
      px(1, 1, '#3B424A', 14, 14);
      px(1, 1, '#6A747E', 2, 1); px(13, 1, '#6A747E', 2, 1);
      px(2, 2, '#C97B18', 12, 12);
      px(3, 3, '#FFA92E', 10, 10);
      px(4, 4, '#FFD766', 8, 8);
      px(5, 4, '#FFF2AE', 6, 6);
      px(6, 5, '#FFFFFF', 4, 4);
      px(7, 1, '#262B31', 2, 14);
      px(1, 7, '#262B31', 14, 2);
      px(7, 7, '#3B424A', 1, 1);
      break;
    }
    case 'directional_signpost': {
      planks(0, 16, oak, '#5A3D1D', 67);
      px(0, 0, '#3D2712', 16, 1); px(0, 15, '#35200D', 16, 1);
      // Outlined right-pointing board
      px(0, 2, '#4A3620', 14, 6); px(14, 3, '#4A3620', 2, 4);
      px(1, 3, '#F5ECD6', 12, 4); px(13, 4, '#F5ECD6', 2, 2);
      px(1, 3, '#FFFFFF', 12, 1);
      px(4, 5, '#3B2816', 7, 1);
      px(2, 4, '#2F343A', 1, 2);
      // Outlined left-pointing board
      px(2, 8, '#4A3620', 14, 6); px(0, 9, '#4A3620', 2, 4);
      px(3, 9, '#F5ECD6', 12, 4); px(1, 10, '#F5ECD6', 2, 2);
      px(3, 9, '#FFFFFF', 12, 1);
      px(6, 11, '#1A6960', 7, 1);
      px(13, 10, '#2F343A', 1, 2);
      break;
    }
    case 'feed_trough_top': {
      planks(0, 16, darkOak, '#211409', 73);
      px(1, 1, '#704B28', 14, 1); px(1, 14, '#2C1A0C', 14, 1);
      for (let y = 2; y < 14; y++) {
        for (let x = 2; x < 14; x++) {
          const r = hash(x * 19 + y * 23);
          px(x, y, r < 0.25 ? '#AD7F1E' : r < 0.65 ? '#D8B243' : '#F2D66E');
        }
      }
      px(3, 4, '#FFF09E', 5, 1);
      px(8, 6, '#966C15', 4, 1);
      px(4, 8, '#FFF09E', 6, 1);
      px(3, 11, '#966C15', 5, 1);
      px(7, 10, '#FFF09E', 5, 1);
      break;
    }
    case 'feed_trough_side': {
      planks(0, 16, oak, '#5A3D1D', 79);
      px(0, 0, '#D8B243', 4, 1); px(6, 0, '#FFF09E', 5, 1); px(13, 0, '#D8B243', 3, 1);
      px(0, 1, '#3D2712', 16, 2);
      px(0, 3, '#7C562C', 16, 1);
      // Forged iron strap bands with bright specular rivets
      px(0, 5, '#25292E', 16, 3);
      px(0, 6, '#50565E', 16, 1);
      px(2, 6, '#DCE4EA', 1, 1); px(7, 6, '#DCE4EA', 1, 1); px(13, 6, '#DCE4EA', 1, 1);
      px(0, 11, '#25292E', 16, 3);
      px(0, 12, '#4A5058', 16, 1);
      px(2, 12, '#C8D0D8', 1, 1); px(13, 12, '#C8D0D8', 1, 1);
      px(0, 14, '#2E1C0D', 16, 2);
      px(0, 0, '#2E3339', 2, 16); px(14, 0, '#2E3339', 2, 16);
      px(1, 2, '#7D858E', 1, 12); px(14, 2, '#7D858E', 1, 12);
      break;
    }
    case 'umbrella': {
      // Outlined red-and-cream striped umbrella with oak handle
      px(3, 2, '#3A1413', 10, 2);
      px(1, 4, '#3A1413', 14, 5);
      px(6, 1, '#3A1413', 4, 2);
      px(2, 5, '#CC3333', 12, 3);
      px(4, 3, '#EB5849', 8, 2);
      px(6, 2, '#F7EFE0', 4, 1);
      px(5, 5, '#FBF5EA', 2, 3);
      px(9, 5, '#FBF5EA', 2, 3);
      px(6, 8, '#2C180B', 4, 7);
      px(7, 8, '#8F592C', 2, 6);
      px(5, 13, '#2C180B', 3, 2);
      px(6, 13, '#8F592C', 2, 1);
      break;
    }
    case 'charter_herald': {
      // Exact 64x64 Minecraft Villager UV — Royal Town Herald (navy coat, crimson-gold crest sash, velvet cap)
      const noise = (x0: number, y0: number, w: number, h: number, pal: string[], seed: number) => {
        for (let dy = 0; dy < h; dy++) {
          for (let dx = 0; dx < w; dx++) {
            const idx = Math.floor(hash((x0 + dx) * 17 + (y0 + dy) * 31 + seed) * pal.length);
            px(x0 + dx, y0 + dy, pal[idx]);
          }
        }
      };
      const skinPal = ['#C49473', '#BC8C6B', '#CC9D7B', '#B58565'];
      const navyPal = ['#23496D', '#1F4162', '#28527A', '#1B3A57'];
      const robePal = ['#1D3E5E', '#183450', '#244A6E', '#152E47'];
      const velvetPal = ['#8E2D2C', '#9E3432', '#7E2625'];
      const bootPal = ['#3F2A1A', '#4A311F', '#352215'];

      // Head 8x10x8 at (0,0)
      noise(8, 0, 8, 8, velvetPal, 1); // top (under cap)
      noise(16, 0, 8, 8, skinPal, 2); // bottom chin
      noise(0, 8, 8, 10, skinPal, 3); // right side
      noise(8, 8, 8, 10, skinPal, 4); // front face
      noise(16, 8, 8, 10, skinPal, 5); // left side
      noise(24, 8, 8, 10, skinPal, 6); // back

      // Crisp dark brown hair/sideburns framing face
      px(0, 8, '#3B281B', 8, 3); px(24, 8, '#3B281B', 8, 5); px(16, 8, '#3B281B', 8, 3);
      px(8, 8, '#3B281B', 8, 2);
      // Warm herald smile/brows/eyes on Front (8..15, 8..17)
      px(9, 11, '#2D1E14', 6, 1); // classic villager brow
      px(9, 12, '#FFFFFF', 2, 1); px(10, 12, '#246B48', 1, 1); // right emerald eye
      px(13, 12, '#FFFFFF', 2, 1); px(13, 12, '#246B48', 1, 1); // left emerald eye
      px(10, 16, '#8F5B3D', 4, 1); // mouth shadow

      // Nose 2x4x2 at (24,0)
      noise(24, 0, 8, 6, ['#CF9F7D', '#C1906F', '#B68564'], 7);
      px(26, 5, '#9F6E4E', 2, 1); // nostril shade

      // Velvet herald beret & gold band on Hat Overlay (32,0) 8x10x8
      noise(40, 0, 8, 8, velvetPal, 11); // top of cap
      px(40, 0, '#E6B23D', 8, 1); px(40, 7, '#E6B23D', 8, 1);
      noise(32, 8, 8, 3, velvetPal, 12);
      noise(40, 8, 8, 3, velvetPal, 13);
      noise(48, 8, 8, 3, velvetPal, 14);
      noise(56, 8, 8, 3, velvetPal, 15);
      px(32, 10, '#E6B23D', 32, 1); // gold band around hat
      px(43, 8, '#F6D164', 2, 2); // gold crest brooch on forehead

      // Legs / Boots 4x12x4 at (0,22)
      noise(0, 22, 16, 16, bootPal, 21);
      px(0, 35, '#25180E', 16, 3); // boot soles
      px(4, 26, '#23496D', 4, 6); // trouser tops

      // Inner Body 8x12x6 at (16,20)
      noise(16, 20, 28, 18, navyPal, 31);
      px(22, 26, '#EFE5CC', 8, 2); // crisp cream collar
      px(24, 28, '#B83933', 4, 10); // crimson herald center stripe
      px(25, 29, '#E6B23D', 2, 2); // gold wax seal button

      // Outer Robe 8x20x6 at (0,38)
      noise(0, 38, 28, 26, robePal, 41);
      // Gold trim & heraldic sash across front (6,44) 8x20
      px(6, 44, '#EFE5CC', 8, 2); // collar
      px(9, 46, '#C93A3A', 2, 16); // crimson tabard stripe
      px(6, 51, '#E6B23D', 8, 2); // gold belt
      px(9, 51, '#FFF1A8', 2, 2); // brass buckle
      px(0, 61, '#E6B23D', 28, 2); // gold hem all around
      px(0, 63, '#12263A', 28, 1);
      // Subtle gold town-hall diamond emblem on back (20,44) 8x20
      px(23, 47, '#E6B23D', 2, 1); px(22, 48, '#E6B23D', 4, 3); px(23, 51, '#E6B23D', 2, 1);
      px(23, 49, '#C93A3A', 2, 1);

      // Arms 4x8x4 at (44,22) + Mid crossed arm 8x4x4 at (40,38)
      noise(44, 22, 16, 12, navyPal, 51);
      px(44, 32, '#E6B23D', 16, 1); // gold sleeve cuffs
      px(44, 33, '#C49473', 16, 1);
      noise(40, 38, 24, 8, navyPal, 52);
      px(44, 42, '#EFE5CC', 8, 2); // folded parchment scroll held in hands!
      px(47, 42, '#C93A3A', 2, 2); // red wax seal on scroll
      break;
    }
    case 'barnkeeper': {
      // Exact 64x64 Minecraft Villager UV — Barnkeeper (pine-green flannel, leather apron, woven straw hat)
      const noise = (x0: number, y0: number, w: number, h: number, pal: string[], seed: number) => {
        for (let dy = 0; dy < h; dy++) {
          for (let dx = 0; dx < w; dx++) {
            const idx = Math.floor(hash((x0 + dx) * 19 + (y0 + dy) * 29 + seed) * pal.length);
            px(x0 + dx, y0 + dy, pal[idx]);
          }
        }
      };
      const skinPal = ['#C89876', '#BD8D6C', '#CFA07E', '#B48464'];
      const flannelPal = ['#2D665B', '#25584F', '#357468', '#1F4B43'];
      const apronPal = ['#87552B', '#7B4C24', '#946033', '#6E431F'];
      const strawPal = ['#DAB65B', '#CFA94B', '#E3C36E', '#C39B3E'];
      const bootPal = ['#4A311C', '#3F2917', '#553821'];

      // Head 8x10x8 at (0,0)
      noise(8, 0, 8, 8, strawPal, 61);
      noise(16, 0, 8, 8, skinPal, 62);
      noise(0, 8, 8, 10, skinPal, 63);
      noise(8, 8, 8, 10, skinPal, 64);
      noise(16, 8, 8, 10, skinPal, 65);
      noise(24, 8, 8, 10, skinPal, 66);

      // Sun-kissed eyebrows, friendly hazel eyes & slight beard stubble
      px(9, 11, '#3D2A1A', 6, 1);
      px(9, 12, '#FFFFFF', 2, 1); px(10, 12, '#4E7A32', 1, 1);
      px(13, 12, '#FFFFFF', 2, 1); px(13, 12, '#4E7A32', 1, 1);
      px(9, 16, '#6E4C32', 6, 2); // warm trimmed beard
      px(11, 16, '#8F5B3D', 2, 1);

      // Nose 2x4x2 at (24,0)
      noise(24, 0, 8, 6, ['#D2A17E', '#C49270', '#B98866'], 67);
      px(26, 5, '#A16F4E', 2, 1);

      // Woven Straw Sunhat Overlay at (32,0) 8x10x8
      noise(40, 0, 8, 8, strawPal, 71);
      noise(32, 8, 8, 3, strawPal, 72);
      noise(40, 8, 8, 3, strawPal, 73);
      noise(48, 8, 8, 3, strawPal, 74);
      noise(56, 8, 8, 3, strawPal, 75);
      px(32, 10, '#2D665B', 32, 1); // teal hat ribbon matching tunic
      px(45, 9, '#C93A3A', 2, 1); // small wildflower tucked into hatband

      // Legs / Sturdy Work Boots 4x12x4 at (0,22)
      noise(0, 22, 16, 16, bootPal, 81);
      px(0, 35, '#2A1B10', 16, 3);
      px(4, 26, '#485A6B', 4, 5); // denim work pants top

      // Inner Body 8x12x6 at (16,20)
      noise(16, 20, 28, 18, flannelPal, 91);
      noise(23, 27, 6, 11, apronPal, 92);
      px(23, 27, '#D9B24C', 1, 2); px(28, 27, '#D9B24C', 1, 2); // brass straps

      // Outer Robe 8x20x6 at (0,38)
      noise(0, 38, 28, 26, flannelPal, 101);
      // Warm brown leather apron across front (6,44) 8x20
      noise(7, 45, 6, 15, apronPal, 102);
      px(7, 44, '#87552B', 1, 3); px(12, 44, '#87552B', 1, 3); // shoulder straps
      px(7, 47, '#E6B23D', 1, 1); px(12, 47, '#E6B23D', 1, 1); // brass clasps
      px(8, 52, '#5E391B', 4, 4); // deep tool pocket
      px(9, 53, '#D8B243', 2, 1); // golden wheat sprig peeking out
      px(6, 59, '#1F4B43', 8, 2); // sturdy dark hem
      // Apron ties on back (20,44)
      px(20, 50, '#7B4C24', 8, 2);
      px(23, 52, '#6E431F', 2, 5);

      // Arms 4x8x4 at (44,22) + Mid crossed arm 8x4x4 at (40,38)
      noise(44, 22, 16, 12, flannelPal, 111);
      px(44, 31, '#E6D6B8', 16, 1); // rolled cream shirt cuffs
      px(44, 32, '#C89876', 16, 2);
      noise(40, 38, 24, 8, flannelPal, 112);
      px(44, 42, '#7B4C24', 8, 2); // leather work gloves
      px(47, 42, '#D8B243', 3, 2); // golden wheat bundle
      break;
    }
    case 'watch_icon': {
      // 64x64 crimson shield + beveled brass frame + glowing hearth ember
      px(0, 0, '#2B0E15', 64, 64);
      px(3, 3, '#5C1E2B', 58, 58);
      px(3, 3, goldHi, 58, 3); px(3, 58, goldLo, 58, 3); px(3, 3, gold, 3, 58); px(58, 3, goldLo, 3, 58);
      px(4, 4, '#FFFFFF', 2, 2); px(58, 4, goldHi, 2, 2); px(4, 58, gold, 2, 2); px(58, 58, gold, 2, 2);
      px(6, 6, '#752938', 52, 52);
      px(12, 12, '#8F3642', 40, 40);
      // Outlined heraldic kite shield
      px(16, 12, '#1E2228', 32, 26);
      px(18, 38, '#1E2228', 28, 8);
      px(22, 46, '#1E2228', 20, 6);
      px(26, 52, '#1E2228', 12, 4);
      px(18, 14, '#CBD3DC', 28, 22); px(18, 14, '#EEF3F7', 28, 2);
      px(20, 36, '#A8B1BC', 24, 8);
      px(24, 44, '#8A94A0', 16, 6);
      px(28, 50, '#707A86', 8, 4);
      // Burgundy inner shield
      px(21, 17, '#7D2837', 22, 18);
      px(23, 35, '#7D2837', 18, 7);
      px(27, 42, '#7D2837', 10, 6);
      // Glowing hearth flame core
      px(27, 20, '#B55312', 10, 15);
      px(28, 21, '#F29F29', 8, 14);
      px(30, 24, '#FFE88A', 4, 8);
      px(31, 18, '#FFD25A', 2, 4);
      px(31, 26, '#FFFFFF', 2, 4);
      // Crossed brass bar
      px(20, 33, '#4F350C', 24, 5);
      px(22, 34, gold, 20, 3); px(22, 34, goldHi, 20, 1);
      break;
    }
    case 'guard_post_top': {
      planks(0, 16, ['#6A7078', '#7F8690', '#585E66'], '#353A40', 121);
      px(0, 0, '#2B2F35', 16, 1); px(0, 15, '#2B2F35', 16, 1); px(0, 0, '#2B2F35', 1, 16); px(15, 0, '#2B2F35', 1, 16);
      px(0, 0, goldLo, 2, 2); px(0, 0, goldHi, 1, 1);
      px(14, 0, goldLo, 2, 2); px(14, 0, goldHi, 1, 1);
      px(0, 14, goldLo, 2, 2); px(0, 14, gold, 1, 1);
      px(14, 14, goldLo, 2, 2); px(14, 14, gold, 1, 1);
      px(2, 2, '#3D151D', 12, 12);
      px(3, 3, '#822C3B', 10, 10);
      px(4, 4, '#A83B4E', 8, 8);
      px(7, 4, gold, 2, 8); px(4, 7, gold, 8, 2);
      px(7, 7, goldHi, 2, 2);
      break;
    }
    case 'guard_post_side': {
      planks(0, 16, darkOak, '#1E1208', 127);
      px(0, 0, '#969CA3', 16, 1); px(0, 1, '#686E75', 16, 1);
      px(0, 2, '#353A40', 16, 1);
      cobbleStrip(13, 3, 43);
      px(1, 3, '#2B2F35', 14, 9);
      px(2, 4, '#C9D2DA', 1, 7); px(13, 4, '#9BA4AE', 1, 7);
      px(3, 4, '#822C3B', 10, 7);
      px(4, 5, '#A83B4E', 8, 5);
      px(7, 5, gold, 2, 5); px(5, 7, gold, 6, 1);
      px(7, 6, goldHi, 2, 1);
      break;
    }
    case 'training_dummy': {
      planks(0, 16, ['#C9AE7E', '#BFA16E', '#D9C092', '#AD8E5C'], '#7E643B', 131);
      px(0, 0, '#4A2F16', 16, 1); px(0, 15, '#4A2F16', 16, 1);
      // Crisp outlined bullseye rings
      px(3, 3, '#3B2816', 10, 10);
      px(4, 4, '#F7EFE0', 8, 8);
      px(5, 5, '#BD2F35', 6, 6);
      px(6, 6, '#F7EFE0', 4, 4);
      px(7, 7, '#BD2F35', 2, 2);
      px(7, 7, '#FF7A70', 1, 1);
      px(0, 11, '#2C180B', 16, 4);
      px(0, 12, '#6E4322', 16, 2);
      px(7, 12, goldHi, 2, 2);
      break;
    }
    case 'hearth_kettle_top': {
      px(0, 0, '#1B1D21', 16, 16);
      px(1, 1, '#434850', 14, 14);
      px(1, 1, '#68707A', 14, 1);
      px(2, 2, '#9E4D1B', 12, 12);
      px(3, 3, '#D87E29', 10, 10);
      px(4, 4, '#F0AE3A', 8, 8);
      px(5, 5, '#44943E', 2, 1); px(9, 8, '#44943E', 2, 1); px(6, 10, '#44943E', 1, 2);
      px(9, 5, '#F0562B', 2, 2); px(4, 8, '#F0562B', 2, 1);
      px(6, 6, '#FFF4C2', 2, 2); px(10, 10, '#FFF4C2', 1, 1);
      break;
    }
    case 'hearth_kettle_side': {
      planks(0, 16, ['#2E3239', '#3B4048', '#25282E', '#495059'], '#1B1D21', 139);
      px(0, 0, '#6B737E', 16, 1); px(0, 1, '#484E57', 16, 1);
      px(0, 4, '#4F350C', 16, 4);
      px(0, 5, '#CFA032', 16, 2);
      px(2, 5, goldHi, 1, 1); px(7, 5, goldHi, 1, 1); px(13, 5, goldHi, 1, 1);
      px(0, 12, '#7D2412', 16, 2);
      px(2, 12, '#D95D24', 12, 2);
      px(4, 13, '#FFA92E', 8, 2);
      px(6, 14, '#FFE88A', 4, 2);
      break;
    }
    case 'notice_board': {
      planks(0, 16, oak, '#5A3D1D', 149);
      px(0, 0, '#3B2510', 16, 2); px(0, 14, '#35200D', 16, 2);
      px(0, 0, '#3B2510', 1, 16); px(15, 0, '#35200D', 1, 16);
      px(2, 2, '#6E5130', 12, 12);
      px(3, 3, '#A68354', 10, 10);
      // Outlined bounty notes & wax pins
      px(2, 2, '#4A3824', 6, 7); px(3, 3, '#F6EED9', 4, 5);
      px(4, 3, '#D13838', 1, 1); px(4, 5, '#4A3622', 2, 1);
      px(8, 2, '#4A3824', 6, 8); px(9, 3, '#EFE3C5', 4, 6);
      px(10, 3, goldHi, 1, 1); px(9, 5, '#4A3622', 3, 1); px(9, 7, '#8A2B3A', 2, 1);
      px(4, 9, '#4A3824', 8, 5); px(5, 10, '#F7EFE0', 6, 3);
      px(7, 10, '#D13838', 1, 1); px(5, 11, '#B65E24', 5, 1);
      break;
    }
    case 'watch_horn': {
      // Outlined curved brass-bound ivory watch horn
      px(1, 8, '#3B2710', 6, 5);
      px(4, 6, '#3B2710', 6, 6);
      px(7, 4, '#3B2710', 6, 6);
      px(10, 2, '#3B2710', 5, 6);
      px(2, 9, gold, 2, 3); px(2, 9, goldHi, 1, 2);
      px(4, 8, '#F2E8D0', 2, 3);
      px(5, 7, '#E8D9B5', 4, 4);
      px(7, 6, '#B98728', 1, 5);
      px(8, 5, '#F2E8D0', 4, 4);
      px(10, 4, gold, 1, 4);
      px(11, 3, '#FFFFFF', 2, 3);
      px(12, 3, goldHi, 2, 2);
      break;
    }
    case 'hearth_stew': {
      // Outlined ceramic tavern bowl with hearty bubbling golden herb stew & steam
      px(2, 7, '#2E1B0E', 12, 6);
      px(3, 12, '#2E1B0E', 10, 3);
      px(4, 6, '#2E1B0E', 8, 2);
      px(3, 8, '#9C6238', 10, 4);
      px(3, 8, '#B8794B', 10, 1);
      px(4, 12, '#6A4024', 8, 2);
      px(4, 7, '#D87E29', 8, 2);
      px(5, 6, '#F5B542', 6, 2);
      px(6, 7, '#44943E', 2, 1); px(9, 7, '#F0562B', 1, 1);
      px(6, 2, '#F7F3EA', 1, 3); px(9, 1, '#F7F3EA', 1, 4); px(11, 3, '#F7F3EA', 1, 2);
      break;
    }
    case 'watch_captain': {
      // Exact 64x64 Minecraft Villager UV — Village Watch Captain (burgundy surcoat, riveted steel plate, feathered iron helm)
      const noise = (x0: number, y0: number, w: number, h: number, pal: string[], seed: number) => {
        for (let dy = 0; dy < h; dy++) {
          for (let dx = 0; dx < w; dx++) {
            const idx = Math.floor(hash((x0 + dx) * 17 + (y0 + dy) * 31 + seed) * pal.length);
            px(x0 + dx, y0 + dy, pal[idx]);
          }
        }
      };
      const skinPal = ['#C49473', '#BC8C6B', '#CC9D7B', '#B58565'];
      const burgundyPal = ['#7F2F3C', '#702733', '#8E3745', '#62212C'];
      const steelPal = ['#9AA3AE', '#8A939E', '#AEB7C2', '#757E8A'];
      const bootPal = ['#3D291A', '#47301E', '#312014'];

      // Head 8x10x8 at (0,0)
      noise(8, 0, 8, 8, steelPal, 161);
      noise(16, 0, 8, 8, skinPal, 162);
      noise(0, 8, 8, 10, skinPal, 163);
      noise(8, 8, 8, 10, skinPal, 164);
      noise(16, 8, 8, 10, skinPal, 165);
      noise(24, 8, 8, 10, skinPal, 166);
      // Sideburns & stern brows
      px(0, 8, '#3B281B', 8, 4); px(24, 8, '#3B281B', 8, 6); px(16, 8, '#3B281B', 8, 4);
      px(8, 8, '#3B281B', 8, 2);
      px(9, 11, '#2D1E14', 6, 1);
      px(9, 12, '#FFFFFF', 2, 1); px(10, 12, '#2B4E75', 1, 1);
      px(13, 12, '#FFFFFF', 2, 1); px(13, 12, '#2B4E75', 1, 1);
      px(10, 16, '#5A3A24', 4, 2); // crisp captain mustache

      // Nose 2x4x2 at (24,0)
      noise(24, 0, 8, 6, ['#CF9F7D', '#C1906F', '#B68564'], 167);
      px(26, 5, '#9F6E4E', 2, 1);

      // Feathered Iron Watch Helm Overlay at (32,0) 8x10x8
      noise(40, 0, 8, 8, steelPal, 171);
      px(43, 1, '#C93A3A', 2, 6); // crimson crest ridge
      px(43, 2, '#E85C54', 2, 3);
      noise(32, 8, 8, 3, steelPal, 172);
      noise(40, 8, 8, 3, steelPal, 173);
      noise(48, 8, 8, 3, steelPal, 174);
      noise(56, 8, 8, 3, steelPal, 175);
      px(32, 10, gold, 32, 1); // brass brow band
      px(43, 8, '#E6B23D', 2, 2); // gold nose-guard rivet

      // Legs / Iron Greaves & Boots 4x12x4 at (0,22)
      noise(0, 22, 16, 16, bootPal, 181);
      px(0, 35, '#22170F', 16, 3);
      noise(0, 28, 16, 5, steelPal, 182); // steel shin guards

      // Inner Body 8x12x6 at (16,20)
      noise(16, 20, 28, 18, steelPal, 191);
      px(22, 26, '#7F2F3C', 8, 12);
      px(25, 28, gold, 2, 4); // chest badge

      // Outer Surcoat / Plate 8x20x6 at (0,38)
      noise(0, 38, 28, 26, burgundyPal, 201);
      // Steel breastplate across upper front (6,44)
      noise(6, 44, 8, 7, steelPal, 202);
      px(9, 45, gold, 2, 4); // gold guard cross
      px(8, 46, gold, 4, 2);
      px(6, 51, '#4A2F18', 8, 2); // leather sword belt
      px(9, 51, gold, 2, 2); // brass buckle
      px(0, 61, gold, 28, 2); // gold hem trim
      // Crimson cloak crest on back (20,44)
      px(23, 47, gold, 2, 1); px(22, 48, gold, 4, 4); px(23, 52, gold, 2, 1);
      px(23, 49, '#E85C54', 2, 2);

      // Arms 4x8x4 at (44,22) + Crossed arm 8x4x4 at (40,38)
      noise(44, 22, 16, 12, burgundyPal, 211);
      noise(44, 22, 16, 4, steelPal, 212); // steel pauldrons
      px(44, 32, gold, 16, 1);
      px(44, 33, '#5A3A24', 16, 1); // gauntlets
      noise(40, 38, 24, 8, burgundyPal, 213);
      px(44, 42, '#C5CCD4', 8, 2); // iron bracer
      px(47, 42, gold, 2, 2); // watch horn clasp
      break;
    }
    case 'innkeeper': {
      // Exact 64x64 Minecraft Villager UV — Tavern Innkeeper (warm amber vest, cream linen apron, burgundy neckerchief)
      const noise = (x0: number, y0: number, w: number, h: number, pal: string[], seed: number) => {
        for (let dy = 0; dy < h; dy++) {
          for (let dx = 0; dx < w; dx++) {
            const idx = Math.floor(hash((x0 + dx) * 23 + (y0 + dy) * 37 + seed) * pal.length);
            px(x0 + dx, y0 + dy, pal[idx]);
          }
        }
      };
      const skinPal = ['#D0A080', '#C49473', '#D9AB8C', '#BC8C6B'];
      const vestPal = ['#A45C2E', '#945025', '#B46938', '#86461F'];
      const apronPal = ['#EFE5CC', '#E4D8BB', '#F5ECD8', '#D9CBA9'];
      const hairPal = ['#6E3F23', '#5E341C', '#7D492A'];
      const bootPal = ['#4A311C', '#3F2917', '#553821'];

      // Head 8x10x8 at (0,0)
      noise(8, 0, 8, 8, hairPal, 221);
      noise(16, 0, 8, 8, skinPal, 222);
      noise(0, 8, 8, 10, skinPal, 223);
      noise(8, 8, 8, 10, skinPal, 224);
      noise(16, 8, 8, 10, skinPal, 225);
      noise(24, 8, 8, 10, skinPal, 226);
      // Warm braided hair & rosy tavern cheeks
      px(0, 8, '#5E341C', 8, 4); px(24, 8, '#5E341C', 8, 6); px(16, 8, '#5E341C', 8, 4);
      px(8, 8, '#5E341C', 8, 2);
      px(9, 11, '#4A2B18', 6, 1);
      px(9, 12, '#FFFFFF', 2, 1); px(10, 12, '#6E4C28', 1, 1);
      px(13, 12, '#FFFFFF', 2, 1); px(13, 12, '#6E4C28', 1, 1);
      px(8, 14, '#D98E78', 2, 1); px(14, 14, '#D98E78', 2, 1); // rosy cheeks
      px(10, 16, '#8F5B3D', 4, 1);

      // Nose 2x4x2 at (24,0)
      noise(24, 0, 8, 6, ['#D9AB8C', '#CC9D7B', '#C0906E'], 227);
      px(26, 5, '#A16F4E', 2, 1);

      // Woven Cream Tavern Cap Overlay at (32,0) 8x10x8
      noise(40, 0, 8, 8, apronPal, 231);
      noise(32, 8, 8, 3, apronPal, 232);
      noise(40, 8, 8, 3, apronPal, 233);
      noise(48, 8, 8, 3, apronPal, 234);
      noise(56, 8, 8, 3, apronPal, 235);
      px(32, 10, '#7F2F3C', 32, 1); // burgundy ribbon band
      px(45, 9, gold, 2, 1);

      // Legs / Sturdy Leather Boots 4x12x4 at (0,22)
      noise(0, 22, 16, 16, bootPal, 241);
      px(0, 35, '#2A1B10', 16, 3);
      px(4, 26, '#5E341C', 4, 5);

      // Inner Body 8x12x6 at (16,20)
      noise(16, 20, 28, 18, vestPal, 251);
      px(22, 26, '#7F2F3C', 8, 2); // burgundy neckerchief
      px(25, 28, '#7F2F3C', 2, 3);

      // Outer Vest & Crisp Linen Apron 8x20x6 at (0,38)
      noise(0, 38, 28, 26, vestPal, 261);
      px(6, 44, '#7F2F3C', 8, 2); // neckerchief trim
      noise(7, 46, 6, 15, apronPal, 262); // front linen apron
      px(6, 51, '#7F2F3C', 8, 2); // burgundy waist sash
      px(9, 51, gold, 2, 2); // brass ladle ring
      px(8, 55, '#D4C4A2', 4, 3); // apron pocket
      px(0, 61, '#6E3F23', 28, 2);
      // Apron bow on back
      px(20, 51, '#EFE5CC', 8, 2);
      px(23, 53, '#E4D8BB', 2, 4);

      // Arms 4x8x4 at (44,22) + Crossed arm 8x4x4 at (40,38)
      noise(44, 22, 16, 12, apronPal, 271); // rolled cream linen sleeves
      px(44, 31, '#A45C2E', 16, 1);
      px(44, 32, '#D0A080', 16, 2);
      noise(40, 38, 24, 8, apronPal, 272);
      px(45, 42, '#8C5834', 6, 2); // warm wooden stew bowl held in hands!
      px(46, 42, '#E8A53A', 4, 1);
      break;
    }
    default: {
      px(0, 0, '#888888', width, height);
    }
  }
}

export function renderExpansionTextureCanvas(id: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const spec = [...CHARTER_TEXTURE_SPECS, ...WORLD_TEXTURE_SPECS, ...WATCH_TEXTURE_SPECS].find((s) => s.id === id);
  if (!spec) return null;
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paintExpansionTexture(
    spec.id,
    spec.width,
    spec.height,
    (x, y, color, w = 1, h = 1) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    },
    () => ctx.clearRect(0, 0, spec.width, spec.height),
  );
  return canvas;
}

export function renderExpansionTextureDataUrl(spec: ExpansionTextureSpec): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paintExpansionTexture(
    spec.id,
    spec.width,
    spec.height,
    (x, y, color, w = 1, h = 1) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    },
    () => ctx.clearRect(0, 0, spec.width, spec.height),
  );
  return canvas.toDataURL('image/png');
}
