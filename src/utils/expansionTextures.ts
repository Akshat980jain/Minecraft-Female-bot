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
      for (let x = 0; x < 16; x++) {
        if ((y - y0) % 4 === 3) px(x, y, seam);
        else px(x, y, pal[Math.floor(hash(x * 13 + y * 29 + seed) * pal.length)]);
      }
    }
  };
  const oak = ['#9E743D', '#AD834A', '#BC9259', '#C89F66'];
  const darkOak = ['#432B17', '#52351C', '#614023', '#362212'];
  const gold = '#E6B23D';
  const royal = '#24527A';

  clear();

  switch (id) {
    case 'charter_icon': {
      // 64x64 crimson-royal Town Hall crest on golden cream border
      px(0, 0, '#1D3550', 64, 64);
      px(4, 4, '#29507A', 56, 56);
      px(4, 4, gold, 56, 3); px(4, 57, gold, 56, 3); px(4, 4, gold, 3, 56); px(57, 4, gold, 3, 56);
      // Roof
      px(14, 22, '#B63E35', 36, 8);
      px(18, 16, '#CF4F45', 28, 6);
      px(24, 12, '#DF6456', 16, 4);
      px(30, 8, gold, 4, 4);
      // Walls & columns
      px(16, 30, '#EFE4CC', 32, 22);
      px(20, 30, '#C7B593', 4, 22);
      px(30, 30, '#C7B593', 4, 22);
      px(40, 30, '#C7B593', 4, 22);
      // Door
      px(27, 40, '#6B3E21', 10, 12);
      px(34, 46, gold, 2, 2);
      // Charter ribbon
      px(14, 50, '#C93A3A', 36, 5);
      px(18, 51, gold, 28, 2);
      break;
    }
    case 'world_icon': {
      // 64x64 road + lantern + umbrella + green hill emblem
      px(0, 0, '#224136', 64, 64);
      px(4, 4, '#3B6F56', 56, 56);
      px(4, 4, '#79C1A0', 56, 3); px(4, 57, '#79C1A0', 56, 3); px(4, 4, '#79C1A0', 3, 56); px(57, 4, '#79C1A0', 3, 56);
      // Sky half
      px(7, 7, '#64A2CF', 50, 26);
      // Sun / lantern glow
      px(42, 12, '#FFE078', 8, 8);
      px(44, 14, '#FFF6C8', 4, 4);
      // Rolling meadow
      px(7, 33, '#6AA64A', 50, 24);
      px(7, 31, '#7DB856', 34, 4);
      // Cobble road receding
      px(24, 34, '#8E9296', 16, 23);
      px(20, 42, '#7D8186', 24, 15);
      px(27, 38, '#B8BCC0', 4, 4);
      px(34, 46, '#B8BCC0', 5, 4);
      // Umbrella on left
      px(12, 22, '#DF5446', 16, 6);
      px(14, 20, '#EE7061', 12, 2);
      px(19, 28, '#6B4223', 2, 12);
      // Lantern post on right
      px(45, 25, '#4A3A2A', 3, 24);
      px(43, 23, '#FFD966', 7, 5);
      break;
    }
    case 'charter_lectern_top': {
      // Rich dark-oak rimmed lectern slope with crimson velvet mat, stitched gold border & royal parchment charter
      planks(0, 16, oak, '#6E4C24', 5);
      px(0, 0, '#4A2F16', 16, 1); px(0, 15, '#4A2F16', 16, 1); px(0, 0, '#4A2F16', 1, 16); px(15, 0, '#4A2F16', 1, 16);
      px(1, 1, '#D3AC68', 14, 1); // top bevel highlight
      px(0, 0, gold, 2, 2); px(14, 0, gold, 2, 2); px(0, 14, gold, 2, 2); px(14, 14, gold, 2, 2); // brass corners
      // Crimson velvet mat
      px(2, 2, '#7D2224', 12, 12);
      px(3, 3, '#A23032', 10, 10);
      // Open parchment charter with inked calligraphy & wax seal
      px(4, 3, '#F4EBD6', 8, 10);
      px(4, 3, '#DFD2B6', 1, 10); // page shadow along gutter
      px(7, 3, '#C7B695', 1, 10);
      px(5, 5, '#44301E', 2, 1); px(9, 5, '#44301E', 2, 1);
      px(5, 7, '#44301E', 2, 1); px(9, 7, '#44301E', 2, 1);
      px(5, 9, '#C93A3A', 2, 2); px(6, 9, '#F05B4F', 1, 1); // glossy wax seal
      px(9, 9, gold, 2, 2); // gold crest stamp
      break;
    }
    case 'charter_lectern_front': {
      // Dark oak carved pedestal front with royal slate tabard panel, gold filigree & beveled molding
      planks(0, 16, darkOak, '#26170B', 9);
      px(0, 0, '#C69A5B', 16, 2); // upper oak molding
      px(0, 2, '#6E4C24', 16, 1);
      px(0, 13, '#6F7378', 16, 3); // carved stone base plinth
      px(0, 13, '#9BA0A6', 16, 1);
      px(3, 4, '#1B3B59', 10, 8); // deep royal slate inset
      px(4, 5, '#26547C', 8, 6);
      px(3, 4, gold, 10, 1); px(3, 11, gold, 10, 1); px(3, 4, gold, 1, 8); px(12, 4, gold, 1, 8);
      // Crimson herald diamond + gold core
      px(7, 6, '#C93A3A', 2, 4);
      px(6, 7, '#C93A3A', 4, 2);
      px(7, 7, '#F5D26A', 2, 2);
      break;
    }
    case 'charter_lectern_side': {
      // Dark oak recessed side panel with brass rivets & stone base plinth
      planks(0, 16, darkOak, '#26170B', 13);
      px(0, 0, '#C69A5B', 16, 2);
      px(0, 2, '#6E4C24', 16, 1);
      px(2, 4, '#362212', 12, 8); // recessed box
      px(3, 5, '#4A2F18', 10, 6);
      px(2, 4, '#B98728', 12, 1);
      px(2, 11, '#B98728', 12, 1);
      px(3, 5, gold, 1, 1); px(12, 5, gold, 1, 1); px(3, 10, gold, 1, 1); px(12, 10, gold, 1, 1);
      px(0, 13, '#6F7378', 16, 3);
      px(0, 13, '#9BA0A6', 16, 1);
      break;
    }
    case 'house_signpost': {
      // Carved oak signboard with dark frame, brass corner pins, parchment nameplate & hearth emblem
      planks(0, 16, oak, '#6E4C24', 21);
      px(0, 0, '#4A2F16', 16, 2); px(0, 14, '#4A2F16', 16, 2);
      px(0, 0, '#4A2F16', 1, 16); px(15, 0, '#4A2F16', 1, 16);
      px(1, 1, gold, 1, 1); px(14, 1, gold, 1, 1); px(1, 14, gold, 1, 1); px(14, 14, gold, 1, 1);
      px(2, 3, '#EFE5CC', 12, 10);
      px(2, 3, '#D1C2A0', 12, 1);
      // Tiny pitched roof + cottage icon
      px(5, 5, '#B63E35', 6, 2); px(4, 6, '#C94E43', 8, 1);
      px(5, 7, '#6B4223', 6, 4);
      px(7, 8, gold, 2, 3);
      break;
    }
    case 'festival_pole': {
      // Turned timber festival post with crisp diagonal crimson/gold/pine bunting bands & brass collars
      planks(0, 16, ['#D9B472', '#C9A15C', '#B78C4A', '#E3C388'], '#8C6730', 31);
      for (let y = 2; y < 14; y++) {
        for (let x = 2; x < 14; x++) {
          const band = Math.floor((x + y) / 3) % 3;
          px(x, y, band === 0 ? '#D93D3D' : band === 1 ? '#F2BE32' : '#287551');
        }
      }
      px(0, 0, '#5E3F20', 16, 2); px(1, 0, gold, 14, 1);
      px(0, 14, '#5E3F20', 16, 2); px(1, 15, gold, 14, 1);
      break;
    }
    case 'oak_table': {
      // Polished oak plank tabletop with brass corner plates & woven cream/crimson runner
      planks(0, 16, oak, '#7D5A30', 41);
      px(0, 0, '#57391C', 16, 1); px(0, 15, '#57391C', 16, 1);
      px(0, 0, '#57391C', 1, 16); px(15, 0, '#57391C', 1, 16);
      px(1, 1, '#D9B273', 14, 1);
      px(0, 0, gold, 2, 1); px(14, 0, gold, 2, 1); px(0, 15, gold, 2, 1); px(14, 15, gold, 2, 1);
      // Embroidered linen hall runner
      px(5, 0, '#EDE2C8', 6, 16);
      px(5, 0, '#D4C6A6', 1, 16); px(10, 0, '#D4C6A6', 1, 16);
      px(6, 1, '#B93E36', 4, 2); px(6, 13, '#B93E36', 4, 2);
      px(7, 2, gold, 2, 1); px(7, 13, gold, 2, 1);
      px(6, 7, '#C93A3A', 4, 2); px(7, 7, gold, 2, 2);
      break;
    }
    case 'charter_book': {
      px(3, 2, '#1A1C20', 10, 12);
      px(4, 3, royal, 8, 10);
      px(4, 3, '#173754', 2, 10);
      px(6, 5, gold, 4, 4);
      px(7, 6, '#C93A3A', 2, 2);
      px(5, 11, '#EFE5CC', 7, 2);
      break;
    }
    case 'border_banner': {
      px(7, 2, '#6B4822', 2, 13);
      px(4, 2, '#24527A', 8, 8);
      px(4, 2, gold, 8, 1);
      px(4, 9, '#C93A3A', 8, 2);
      px(7, 5, gold, 2, 2);
      break;
    }
    case 'claim_key': {
      px(4, 4, '#5E4014', 5, 5);
      px(5, 5, '#F0C44B', 3, 3);
      px(6, 6, '#5E4014', 1, 1);
      px(8, 6, '#E2B23E', 5, 2);
      px(11, 8, '#C99629', 2, 2);
      px(9, 8, '#C99629', 1, 2);
      break;
    }
    case 'surveyors_post_top': {
      // Slate-rimmed cartographer's compass table with parchment map grid & brass cardinal rose
      planks(0, 16, ['#787E84', '#868C92', '#6C7177'], '#505458', 51);
      px(0, 0, gold, 2, 2); px(14, 0, gold, 2, 2); px(0, 14, gold, 2, 2); px(14, 14, gold, 2, 2);
      px(2, 2, '#EDE2C6', 12, 12);
      // Faint map grid lines
      px(5, 2, '#C8BC9D', 1, 12); px(10, 2, '#C8BC9D', 1, 12);
      px(2, 5, '#C8BC9D', 12, 1); px(2, 10, '#C8BC9D', 12, 1);
      // Tiny river blue ribbon across corner
      px(2, 11, '#4C9AC9', 5, 2); px(6, 12, '#4C9AC9', 4, 2);
      // Crisp compass rose
      px(7, 3, '#C93A3A', 2, 4); // North needle
      px(7, 9, '#3A4A5A', 2, 4); // South needle
      px(3, 7, '#B98728', 10, 2);
      px(6, 6, '#1F6F65', 4, 4);
      px(7, 7, '#F5D26A', 2, 2);
      break;
    }
    case 'surveyors_post_side': {
      // Oak surveyor pedestal with cobblestone footing, brass plaque & leather tool strap
      planks(0, 16, oak, '#6E4C24', 59);
      px(0, 0, '#6F7378', 16, 2); // stone table collar
      px(0, 2, '#4E5256', 16, 1);
      px(0, 12, '#6E7378', 16, 4); // cobble footing
      px(0, 12, '#999EA4', 16, 1);
      px(3, 14, '#54585C', 4, 1); px(10, 13, '#54585C', 4, 2);
      // Brass compass crest plate & teal surveyor ribbon
      px(4, 5, '#3E2B16', 8, 6);
      px(5, 6, gold, 6, 4);
      px(6, 7, '#1F6F65', 4, 2);
      px(2, 8, '#87552B', 2, 4); // leather pouch strap
      px(12, 8, '#87552B', 2, 4);
      break;
    }
    case 'road_lantern': {
      // Forged wrought-iron frame with warm candle-flame amber-white core
      px(0, 0, '#2B2F35', 16, 16);
      px(1, 1, '#464C54', 14, 14);
      px(2, 2, '#D99329', 12, 12);
      px(3, 3, '#FFC94A', 10, 10);
      px(4, 4, '#FFF0A8', 8, 7);
      px(6, 5, '#FFFFFF', 4, 4);
      // Crossed iron mullion cage
      px(7, 1, '#343940', 2, 14);
      px(1, 7, '#343940', 14, 2);
      px(1, 1, '#5F6670', 2, 1); px(13, 1, '#5F6670', 2, 1);
      break;
    }
    case 'directional_signpost': {
      // Weathered oak post with carved cream/slate trail arrow boards & iron bolt studs
      planks(0, 16, oak, '#6E4C24', 67);
      px(0, 0, '#4A2F16', 16, 1); px(0, 15, '#4A2F16', 16, 1);
      px(1, 3, '#EFE5CC', 12, 4);
      px(13, 4, '#EFE5CC', 2, 2);
      px(1, 3, '#C7B894', 12, 1);
      px(3, 9, '#EFE5CC', 12, 4);
      px(1, 10, '#EFE5CC', 2, 2);
      px(3, 9, '#C7B894', 12, 1);
      px(4, 5, '#3B2816', 7, 1);
      px(6, 11, '#1F6F65', 7, 1);
      px(2, 4, '#43484E', 1, 2); px(13, 10, '#43484E', 1, 2);
      break;
    }
    case 'feed_trough_top': {
      // Dark-oak plank rim framing lush golden hay & scattered oats inside
      planks(0, 16, darkOak, '#2E1E10', 73);
      px(1, 1, '#5F3F20', 14, 1); px(1, 14, '#3B2512', 14, 1);
      for (let y = 2; y < 14; y++) {
        for (let x = 2; x < 14; x++) {
          const r = hash(x * 19 + y * 23);
          px(x, y, r < 0.25 ? '#B88925' : r < 0.65 ? '#D8B243' : '#EDD06A');
        }
      }
      // Crisp golden straw blades & darker grain shadow hollows
      px(3, 4, '#F5DD82', 5, 1);
      px(8, 6, '#A3771D', 4, 1);
      px(4, 8, '#F5DD82', 6, 1);
      px(3, 11, '#A3771D', 5, 1);
      px(7, 10, '#F5DD82', 5, 1);
      px(5, 5, '#C4952C', 3, 2);
      break;
    }
    case 'feed_trough_side': {
      // Weathered oak slats strapped with riveted wrought-iron bands & golden hay peeking over lip
      planks(0, 16, oak, '#6E4C24', 79);
      px(0, 0, '#D8B243', 4, 1); px(6, 0, '#EDD06A', 5, 1); px(13, 0, '#D8B243', 3, 1); // hay wisps
      px(0, 1, '#4A2F16', 16, 2); // thick dark oak lip
      px(0, 3, '#6F4D27', 16, 1); // highlight beneath lip
      // Forged iron strap bands with bright steel rivets
      px(0, 6, '#43484E', 16, 2);
      px(0, 6, '#6E757D', 16, 1);
      px(2, 6, '#B8C0C8', 1, 1); px(7, 6, '#B8C0C8', 1, 1); px(13, 6, '#B8C0C8', 1, 1);
      px(0, 12, '#3D4248', 16, 2);
      px(2, 12, '#A0A8B0', 1, 1); px(13, 12, '#A0A8B0', 1, 1);
      px(0, 14, '#362212', 16, 2);
      // Corner iron post trims
      px(0, 0, '#43484E', 2, 16); px(14, 0, '#43484E', 2, 16);
      px(1, 2, '#7E868F', 1, 12); px(14, 2, '#7E868F', 1, 12);
      break;
    }
    case 'umbrella': {
      // Cozy red-and-cream striped umbrella
      px(2, 5, '#C93A3A', 12, 3);
      px(4, 3, '#DF5446', 8, 2);
      px(6, 2, '#E9DFC9', 4, 1);
      px(5, 5, '#F5ECE0', 2, 3);
      px(9, 5, '#F5ECE0', 2, 3);
      px(7, 8, '#6B4223', 2, 6);
      px(6, 13, '#6B4223', 2, 1);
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
      // 64x64 crimson shield + crossed steel halberd + golden hearth ember
      px(0, 0, '#3D1720', 64, 64);
      px(4, 4, '#6A2431', 56, 56);
      px(4, 4, gold, 56, 3); px(4, 57, gold, 56, 3); px(4, 4, gold, 3, 56); px(57, 4, gold, 3, 56);
      // Warm glowing arch behind shield
      px(12, 12, '#8F3642', 40, 40);
      // Heraldic kite shield
      px(18, 14, '#C5CCD4', 28, 22);
      px(20, 36, '#A8B1BC', 24, 8);
      px(24, 44, '#8A94A0', 16, 6);
      px(28, 50, '#707A86', 8, 4);
      // Burgundy inner shield + gold trim
      px(21, 17, '#7F2F3C', 22, 18);
      px(23, 35, '#7F2F3C', 18, 7);
      px(27, 42, '#7F2F3C', 10, 6);
      // Golden hearth flame core
      px(28, 21, '#E6A23C', 8, 14);
      px(30, 24, '#FFE27D', 4, 8);
      px(31, 18, '#FFD25A', 2, 4);
      // Horizontal steel crossbar
      px(22, 34, gold, 20, 3);
      break;
    }
    case 'guard_post_top': {
      // Forged slate & iron rimmed watch deck with burgundy heraldic banner inlay
      planks(0, 16, ['#6A7078', '#777D86', '#5D636B'], '#454A50', 121);
      px(0, 0, '#3C4046', 16, 1); px(0, 15, '#3C4046', 16, 1); px(0, 0, '#3C4046', 1, 16); px(15, 0, '#3C4046', 1, 16);
      px(0, 0, gold, 2, 2); px(14, 0, gold, 2, 2); px(0, 14, gold, 2, 2); px(14, 14, gold, 2, 2);
      px(3, 3, '#7F2F3C', 10, 10);
      px(4, 4, '#9E3949', 8, 8);
      px(7, 4, gold, 2, 8); px(4, 7, gold, 8, 2);
      px(7, 7, '#FFE28A', 2, 2);
      break;
    }
    case 'guard_post_side': {
      // Stone plinth + riveted iron straps + oak weapon rack panel + crimson shield stripe
      planks(0, 16, darkOak, '#26170B', 127);
      px(0, 0, '#6B7178', 16, 2);
      px(0, 2, '#454A50', 16, 1);
      px(0, 13, '#6F7378', 16, 3);
      px(0, 13, '#9BA0A6', 16, 1);
      px(2, 4, '#7F2F3C', 12, 8);
      px(3, 5, '#9E3949', 10, 6);
      px(2, 4, '#C5CCD4', 1, 8); px(13, 4, '#C5CCD4', 1, 8);
      px(7, 5, gold, 2, 6); px(5, 7, gold, 6, 2);
      break;
    }
    case 'training_dummy': {
      // Stitched burlap torso with painted crimson bullseye & crossed leather belt
      planks(0, 16, ['#C9AE7E', '#BFA16E', '#D4BB8C', '#B09261'], '#8F7448', 131);
      px(0, 0, '#6B4822', 16, 1); px(0, 15, '#6B4822', 16, 1);
      // Bullseye rings
      px(4, 4, '#EFE5CC', 8, 8);
      px(5, 5, '#B23338', 6, 6);
      px(6, 6, '#EFE5CC', 4, 4);
      px(7, 7, '#B23338', 2, 2);
      // Leather belt across base
      px(0, 12, '#5E3A1E', 16, 2);
      px(7, 12, gold, 2, 2);
      break;
    }
    case 'hearth_kettle_top': {
      // Cast-iron cauldron rim bubbling with hearty golden herb stew
      px(0, 0, '#2B2E34', 16, 16);
      px(1, 1, '#434850', 14, 14);
      px(2, 2, '#B65E24', 12, 12);
      px(3, 3, '#D8802C', 10, 10);
      px(4, 4, '#E8A53A', 8, 8);
      // Herb flecks, carrots & steaming cream bubbles
      px(5, 5, '#4A8E44', 2, 1); px(9, 8, '#4A8E44', 2, 1); px(6, 10, '#4A8E44', 1, 2);
      px(9, 5, '#F05B32', 2, 2); px(4, 8, '#F05B32', 2, 1);
      px(6, 6, '#FFF0B8', 2, 2); px(10, 10, '#FFF0B8', 1, 1);
      break;
    }
    case 'hearth_kettle_side': {
      // Hammered dark cast-iron kettle wall with brass rivet band & warm ember glow underneath
      planks(0, 16, ['#34383F', '#3F444C', '#2B2E34', '#4A5058'], '#22252A', 139);
      px(0, 0, '#59606A', 16, 2); // kettle rim highlight
      px(0, 5, '#B98728', 16, 2);
      px(2, 5, gold, 1, 1); px(7, 5, gold, 1, 1); px(13, 5, gold, 1, 1);
      // Ember glow reflection across lower belly
      px(1, 12, '#A8381D', 14, 2);
      px(3, 13, '#E8702A', 10, 2);
      px(5, 14, '#FFC84A', 6, 2);
      break;
    }
    case 'notice_board': {
      // Cork & oak village bulletin board pinned with parchment bounties & red wax seals
      planks(0, 16, oak, '#6E4C24', 149);
      px(0, 0, '#4A2F16', 16, 2); px(0, 14, '#4A2F16', 16, 2);
      px(0, 0, '#4A2F16', 1, 16); px(15, 0, '#4A2F16', 1, 16);
      px(2, 2, '#9C7A4D', 12, 12); // cork backing
      // Left bounty parchment
      px(3, 3, '#F2E8D0', 4, 5);
      px(4, 3, '#C93A3A', 1, 1);
      px(4, 5, '#4A3622', 2, 1);
      // Right duty roster parchment
      px(8, 3, '#ECE0C2', 5, 6);
      px(10, 3, gold, 1, 1);
      px(9, 5, '#4A3622', 3, 1); px(9, 7, '#7F2F3C', 2, 1);
      // Bottom tavern special card
      px(4, 9, '#F5ECD8', 7, 4);
      px(7, 9, '#C93A3A', 1, 1);
      px(5, 11, '#B65E24', 5, 1);
      break;
    }
    case 'watch_horn': {
      // Curved brass-bound ivory watch horn
      px(3, 8, '#EFE5CC', 3, 4);
      px(5, 7, '#E6D6B0', 4, 4);
      px(8, 5, '#DFCC9D', 4, 4);
      px(11, 3, '#F2E8D0', 2, 3);
      // Brass mouthpiece & band rings
      px(2, 9, gold, 2, 3);
      px(7, 6, '#B98728', 1, 5);
      px(10, 4, gold, 1, 4);
      px(12, 3, '#FFE28A', 2, 2);
      break;
    }
    case 'hearth_stew': {
      // Steaming ceramic tavern bowl filled with golden herb stew
      px(3, 8, '#8C5834', 10, 4);
      px(4, 12, '#6A4024', 8, 2);
      px(4, 7, '#D8802C', 8, 2);
      px(5, 6, '#F2AC3E', 6, 2);
      px(6, 7, '#4A8E44', 2, 1); px(9, 7, '#F05B32', 1, 1);
      // Subtle steam wisps
      px(6, 3, '#EFEAE0', 1, 2); px(9, 2, '#EFEAE0', 1, 3); px(11, 4, '#EFEAE0', 1, 1);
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
