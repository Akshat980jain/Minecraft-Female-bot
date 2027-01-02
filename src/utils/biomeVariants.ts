import type { FemaleSkinPalette } from '../types/mod';

export type VillagerBiomeId =
  | 'plains'
  | 'desert'
  | 'jungle'
  | 'savanna'
  | 'snow'
  | 'swamp'
  | 'taiga';

export interface BiomeVariantSpec {
  id: VillagerBiomeId;
  label: string;
  clothColor: string;
  skinColor: string;
  bootColor: string;
  summary: string;
}

export const BIOME_VARIANT_SPECS: BiomeVariantSpec[] = [
  {
    id: 'plains',
    label: 'Plains',
    clothColor: '#6d4c33',
    skinColor: '#bd8b72',
    bootColor: '#3d281a',
    summary: 'Classic warm brown wool robe matching vanilla plains villagers.',
  },
  {
    id: 'desert',
    label: 'Desert',
    clothColor: '#c7b183',
    skinColor: '#ab7b61',
    bootColor: '#6e4e2e',
    summary: 'Sandstone-woven wrap with warm brown desert trim.',
  },
  {
    id: 'jungle',
    label: 'Jungle',
    clothColor: '#7a6b38',
    skinColor: '#b58062',
    bootColor: '#3b2d1b',
    summary: 'Leafy olive-tan cloth styled for jungle villages.',
  },
  {
    id: 'savanna',
    label: 'Savanna',
    clothColor: '#a65434',
    skinColor: '#b37e62',
    bootColor: '#3b2419',
    summary: 'Sunbaked terracotta tunic matching savanna robes.',
  },
  {
    id: 'snow',
    label: 'Snow',
    clothColor: '#b8c4cf',
    skinColor: '#c79a82',
    bootColor: '#4a5568',
    summary: 'Frosted pale wool coat with slate winter trim.',
  },
  {
    id: 'swamp',
    label: 'Swamp',
    clothColor: '#4e5d3a',
    skinColor: '#aa7e67',
    bootColor: '#2f3324',
    summary: 'Moss-green cloak inspired by vanilla swamp villagers.',
  },
  {
    id: 'taiga',
    label: 'Taiga',
    clothColor: '#46584b',
    skinColor: '#bc8a71',
    bootColor: '#2f241d',
    summary: 'Spruce-slate heavy robe matching taiga villages.',
  },
];

/**
 * Produces a FemaleSkinPalette tailored to a specific vanilla Minecraft villager biome,
 * while preserving the user's hair customization choice.
 */
export function buildBiomePalette(
  basePalette: FemaleSkinPalette,
  biome: BiomeVariantSpec,
): FemaleSkinPalette {
  return {
    enabled: true,
    presetId: 'custom',
    skinColor: biome.skinColor,
    clothColor: biome.clothColor,
    bootColor: biome.bootColor,
    hairColor: basePalette.hairColor,
    recolorHair: basePalette.recolorHair,
  };
}

/**
 * Paints authentic, richly detailed 64×64 Minecraft Biome Villager uniform textures
 * (dithered weave, shaded folds, tapestry patterns, fur tufts, ocelot rosettes, laced boots,
 * cuffs, and hats/crowns) directly onto a Villager UV overlay canvas context.
 */
export function paintBiomeVillagerOverlay(
  ctx: CanvasRenderingContext2D,
  biome: BiomeVariantSpec,
): void {
  ctx.clearRect(0, 0, 64, 64);

  const px = (x: number, y: number, col: string, w = 1, h = 1) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  // Deterministic dithered weave fill so robes have real fabric grain rather than flat fills
  const fillWeave = (
    x0: number,
    y0: number,
    w: number,
    h: number,
    pal: readonly string[],
    seed = 17,
  ) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        const n = ((x * 37 + y * 91 + seed * 13) ^ (x * y + seed)) >>> 0;
        px(x, y, pal[n % pal.length]);
      }
    }
  };

  const addFoldsAndBoots = (bootDark: string, bootMid: string, bootHi: string, foldAlpha = 0.2) => {
    for (const x of [3, 9, 16, 23]) {
      ctx.fillStyle = `rgba(12,8,5,${foldAlpha})`;
      ctx.fillRect(x, 44, 1, 14);
      ctx.fillStyle = 'rgba(255,250,235,0.12)';
      ctx.fillRect(x + 1, 45, 1, 12);
    }
    // Detailed boots with sole, toe highlight & lace pixels
    fillWeave(0, 58, 28, 4, [bootMid, bootDark, bootMid]);
    px(0, 62, bootDark, 28, 2);
    px(6, 58, bootHi, 8, 1);
    px(8, 59, '#e7d9b8', 1, 2);
    px(11, 59, '#e7d9b8', 1, 2);
  };

  const paintCap = (
    crownPal: readonly string[],
    bandDark: string,
    bandLight: string,
    browH = 3,
    jewel?: string,
  ) => {
    fillWeave(32, 0, 32, 8, crownPal, 31);
    fillWeave(32, 8, 32, browH, crownPal, 47);
    const bandY = 8 + browH - 1;
    px(32, bandY, bandDark, 32, 1);
    px(32, bandY - 1, bandLight, 32, 1);
    if (jewel) {
      px(42, 8, bandDark, 4, 3);
      px(43, 9, jewel, 2, 2);
      px(43, 9, '#ffffff', 1, 1);
    }
  };

  switch (biome.id) {
    case 'desert': {
      // Woven sandstone linen wrap + crimson/gold/lapis geometric tapestry & embroidered hem
      fillWeave(16, 20, 28, 18, ['#ebe1c8', '#dfd2b5', '#f3ead3'], 11);
      fillWeave(0, 38, 28, 20, ['#dfd2b5', '#d4c39d', '#ebe1c8'], 23);
      // Crimson, gold & lapis geometric collar tapestry
      px(6, 44, '#991b1b', 8, 4);
      px(7, 45, '#eab308', 6, 2);
      px(8, 44, '#1d4ed8', 4, 2);
      px(9, 45, '#38bdf8', 2, 1);
      // Diamond embroidered desert sash across waist
      px(0, 50, '#7f1d1d', 28, 4);
      px(0, 51, '#eab308', 28, 2);
      for (let x = 1; x < 28; x += 3) {
        px(x, 51, '#1d4ed8', 1, 2);
        px(x, 52, '#fef08a', 1, 1);
      }
      // Embroidered skirt hem border
      px(0, 56, '#b91c1c', 28, 2);
      px(0, 57, '#eab308', 28, 1);
      addFoldsAndBoots('#593a1e', '#7c532e', '#9e6e42', 0.16);
      // Sleeves & gold-braided cuffs
      fillWeave(44, 22, 16, 12, ['#dfd2b5', '#d4c39d', '#ebe1c8'], 5);
      px(44, 31, '#b91c1c', 16, 1);
      px(44, 32, '#eab308', 16, 2);
      fillWeave(40, 38, 20, 8, ['#dfd2b5', '#d4c39d', '#ebe1c8'], 9);
      px(40, 42, '#b91c1c', 20, 1);
      px(40, 43, '#eab308', 20, 1);
      px(46, 42, '#f5deb3', 4, 4);
      // Gold-banded desert headscarf turban + cyan jewel + cheek drape
      paintCap(['#f5eedc', '#e8dec2', '#fff8e7'], '#b45309', '#facc15', 3, '#06b6d4');
      fillWeave(32, 8, 8, 8, ['#d4c39d', '#c7b58e'], 3);
      fillWeave(48, 8, 16, 8, ['#d4c39d', '#c7b58e'], 7);
      px(38, 10, '#eab308', 2, 6);
      px(48, 10, '#eab308', 2, 6);
      break;
    }

    case 'jungle': {
      // Mottled olive rainforest cloth + spotted jaguar/ocelot shoulder pelt + tribal beads + vine leaf skirt
      fillWeave(16, 20, 28, 18, ['#856442', '#755738', '#916e49'], 19);
      fillWeave(0, 38, 28, 20, ['#7a6b38', '#6a5d2f', '#897942'], 29);
      // Tribal carved bone, ruby & turquoise bead necklace
      px(7, 44, '#f5f0e1', 6, 1);
      px(7, 45, '#ef4444', 1, 1);
      px(9, 45, '#38bdf8', 2, 1);
      px(12, 45, '#eab308', 1, 1);
      // Detailed diagonal ocelot-spotted fur pelt (amber w/ dark rings & light edge)
      for (let i = 0; i < 8; i++) {
        const y = 44 + Math.floor(i * 0.75);
        px(6 + i, y, '#d99b38', 3, 3);
        px(6 + i, y, '#f5c258', 1, 1);
        if (i % 2 === 0) {
          px(7 + i, y + 1, '#3b210b', 2, 1);
          px(6 + i, y + 2, '#6b3e18', 1, 1);
        }
      }
      fillWeave(20, 44, 7, 7, ['#d99b38', '#c78829', '#4a2e12'], 41);
      // Layered serrated jungle leaf-vine skirt belt
      px(0, 50, '#365314', 28, 3);
      for (let x = 0; x < 28; x += 2) {
        px(x, 51, '#65a30d', 1, 2);
        px(x, 53, '#84cc16', 1, 1);
      }
      addFoldsAndBoots('#2c1f12', '#3b2d1b', '#57422a', 0.22);
      // Sleeves + mossy & ocelot cuffs
      fillWeave(44, 22, 16, 12, ['#6d5e31', '#5f5129', '#7d6c39'], 13);
      px(44, 31, '#365314', 16, 1);
      px(44, 32, '#84cc16', 16, 2);
      fillWeave(40, 38, 20, 8, ['#6d5e31', '#5f5129'], 17);
      px(40, 42, '#d99b38', 20, 2);
      px(46, 42, '#4a2e12', 1, 1);
      px(49, 43, '#4a2e12', 1, 1);
      // Lush leaf-vine headband crown w/ tropical blossom accent
      paintCap(['#3f6212', '#365314', '#4d7c0f'], '#1a2e05', '#84cc16', 3, '#facc15');
      px(41, 8, '#84cc16', 2, 2);
      px(45, 9, '#f97316', 2, 1);
      break;
    }

    case 'savanna': {
      // Sunbaked hand-loomed terracotta tunic + turquoise/gold/coral diamond chest bib & chevron sash
      fillWeave(16, 20, 28, 18, ['#b55f3b', '#a35130', '#c46a44'], 31);
      fillWeave(0, 38, 28, 20, ['#9f3b26', '#8d3320', '#b1462e'], 37);
      // Vibrant tribal woven collar (turquoise, gold & ivory diamond accents)
      px(6, 44, '#0e7490', 8, 4);
      px(7, 44, '#06b6d4', 6, 3);
      px(8, 45, '#eab308', 4, 2);
      px(9, 45, '#f8fafc', 2, 1);
      // Multi-band woven waist tapestry with geometric studs
      px(0, 49, '#7c2d12', 28, 5);
      px(0, 50, '#eab308', 28, 1);
      px(0, 51, '#06b6d4', 28, 2);
      for (let x = 0; x < 28; x += 2) {
        px(x, 51, '#f97316', 1, 1);
        px(x + 1, 52, '#fef08a', 1, 1);
      }
      px(0, 56, '#eab308', 28, 2);
      addFoldsAndBoots('#2b1810', '#3b2419', '#573626', 0.18);
      // Sleeves & gold/turquoise cuffs
      fillWeave(44, 22, 16, 12, ['#9f3b26', '#8d3320', '#b1462e'], 41);
      px(44, 31, '#06b6d4', 16, 1);
      px(44, 32, '#eab308', 16, 2);
      fillWeave(40, 38, 20, 8, ['#9f3b26', '#8d3320'], 43);
      px(40, 42, '#06b6d4', 20, 2);
      px(40, 44, '#eab308', 20, 1);
      // Acacia leaf & marigold garland cap
      paintCap(['#7c2d12', '#6b250e', '#9a3412'], '#431407', '#eab308', 3, '#06b6d4');
      px(41, 9, '#84cc16', 2, 2);
      px(45, 9, '#f97316', 2, 2);
      break;
    }

    case 'snow': {
      // Quilted padded frost-slate arctic parka + thick jagged 3-tone snow-white fox-fur hood, toggles & mukluk boots
      fillWeave(16, 20, 28, 18, ['#64748b', '#55657a', '#73849c'], 53);
      fillWeave(0, 38, 28, 20, ['#475569', '#3b4859', '#526278'], 59);
      // Quilted seam lines across parka chest
      px(6, 48, '#334155', 8, 1);
      px(6, 54, '#334155', 8, 1);
      // Thick 3-tone fluffy white fur collar, center zipper placket w/ silver toggles & fur hem
      fillWeave(6, 44, 8, 2, ['#ffffff', '#e2e8f0', '#f8fafc'], 7);
      px(9, 44, '#f8fafc', 2, 13);
      px(9, 47, '#94a3b8', 2, 1);
      px(9, 51, '#cbd5e1', 2, 1);
      px(9, 54, '#94a3b8', 2, 1);
      fillWeave(0, 55, 28, 3, ['#ffffff', '#e2e8f0', '#f1f5f9'], 13);
      px(0, 51, '#1e293b', 28, 2);
      px(8, 51, '#cbd5e1', 4, 2);
      addFoldsAndBoots('#0f172a', '#1e293b', '#334155', 0.14);
      // Quilted frost-blue parka sleeves + fluffy fur mittens/cuffs
      fillWeave(44, 22, 16, 12, ['#64748b', '#55657a'], 29);
      fillWeave(44, 30, 16, 4, ['#ffffff', '#e2e8f0', '#f8fafc'], 33);
      fillWeave(40, 38, 20, 8, ['#64748b', '#55657a'], 37);
      fillWeave(40, 42, 20, 4, ['#ffffff', '#e2e8f0', '#f8fafc'], 41);
      // Fur-trimmed slate parka hood framing forehead, cheeks & back
      paintCap(['#475569', '#3b4859', '#526278'], '#cbd5e1', '#ffffff', 4);
      fillWeave(32, 8, 8, 9, ['#475569', '#526278'], 5);
      fillWeave(48, 8, 16, 9, ['#475569', '#526278'], 9);
      fillWeave(39, 9, 2, 8, ['#ffffff', '#e2e8f0'], 11);
      fillWeave(47, 9, 2, 8, ['#ffffff', '#e2e8f0'], 17);
      break;
    }

    case 'swamp': {
      // Mottled damp bog-moss cloak + trailing purple moss shawl + vine waist pouch + lotus lily-pad crown
      fillWeave(16, 20, 28, 18, ['#3a4d39', '#30402f', '#445a43'], 61);
      fillWeave(0, 38, 28, 20, ['#4e5d3a', '#414f30', '#5a6b44'], 67);
      // Ragged purple moss shoulder drape w/ shaded fringe
      fillWeave(6, 44, 8, 4, ['#581c87', '#6b21a8', '#4c1d95'], 71);
      for (let x = 6; x < 14; x += 2) px(x, 48, '#6b21a8', 1, 2);
      // Bog mud speckles + purple moss border along skirt hem
      fillWeave(0, 54, 28, 4, ['#4c1d95', '#581c87', '#2f3324'], 73);
      px(0, 51, '#262b1c', 28, 2);
      px(8, 51, '#4ade80', 4, 2);
      px(6, 52, '#38bdf8', 1, 2); // potion bottle pixel
      px(13, 52, '#c084fc', 1, 2);
      addFoldsAndBoots('#1c1f16', '#292c1f', '#414732', 0.24);
      // Mossy sleeves + glowing spore trim
      fillWeave(44, 22, 16, 12, ['#4e5d3a', '#414f30'], 79);
      px(44, 31, '#581c87', 16, 2);
      px(44, 33, '#4ade80', 16, 1);
      fillWeave(40, 38, 20, 8, ['#4e5d3a', '#414f30'], 83);
      px(40, 42, '#581c87', 20, 2);
      // Veined emerald lily-pad crown + blooming pink lotus flower
      paintCap(['#16a34a', '#15803d', '#22c55e'], '#14532d', '#4ade80', 3, '#f472b6');
      px(44, 8, '#fbcfe8', 2, 1);
      break;
    }

    case 'taiga': {
      // Heavy spruce-pine mountain wool coat + 3-tone cream sheepskin collar + crimson Fair Isle Nordic trim
      fillWeave(16, 20, 28, 18, ['#364d3e', '#2c4033', '#3f5948'], 89);
      fillWeave(0, 38, 28, 20, ['#2e473b', '#24382e', '#385446'], 97);
      // Plush cream sheepskin shearling V-collar & vest
      fillWeave(6, 44, 8, 4, ['#ede7d9', '#f7f3e8', '#dfd7c5'], 13);
      fillWeave(8, 48, 4, 3, ['#ede7d9', '#dfd7c5'], 17);
      px(9, 45, '#7c2d12', 2, 5); // leather collar lacings
      // Crimson Fair Isle diamond patterned winter belt sash
      px(0, 50, '#7f1d1d', 28, 4);
      px(0, 51, '#991b1b', 28, 2);
      for (let x = 0; x < 28; x += 2) {
        px(x, 51, '#ede7d9', 1, 1);
        px(x + 1, 52, '#f59e0b', 1, 1);
      }
      px(8, 50, '#b45309', 4, 4);
      px(9, 51, '#fde047', 2, 2);
      addFoldsAndBoots('#211712', '#2f241d', '#5c4232', 0.2);
      // Sleeves + Fair Isle wool bands + warm shearling cuffs
      fillWeave(44, 22, 16, 12, ['#2e473b', '#24382e'], 101);
      px(44, 29, '#991b1b', 16, 2);
      fillWeave(44, 31, 16, 3, ['#ede7d9', '#f7f3e8'], 103);
      fillWeave(40, 38, 20, 8, ['#2e473b', '#24382e'], 107);
      px(40, 42, '#991b1b', 20, 1);
      fillWeave(40, 43, 20, 2, ['#ede7d9', '#f7f3e8'], 109);
      // Knitted crimson winter beanie w/ snowflake specks & sheepskin brim
      paintCap(['#991b1b', '#7f1d1d', '#b91c1c'], '#dfd7c5', '#f7f3e8', 4);
      px(41, 8, '#f8fafc', 1, 2);
      px(43, 9, '#f8fafc', 1, 1);
      px(45, 8, '#f8fafc', 1, 2);
      break;
    }

    default: {
      // Plains: rich textured warm brown villager wool tunic w/ dark apron & emerald merchant badge
      fillWeave(16, 20, 28, 18, ['#7c583c', '#6d4c33', '#8a6445'], 3);
      fillWeave(0, 38, 28, 20, ['#6d4c33', '#5f412b', '#7a573b'], 7);
      px(8, 44, '#563b26', 4, 6);
      px(9, 45, '#d6b48a', 2, 1);
      px(0, 50, '#3d281a', 28, 3);
      px(8, 50, '#047857', 4, 3);
      px(9, 51, '#34d399', 2, 1);
      addFoldsAndBoots('#2b1a10', '#3d281a', '#5e402b', 0.18);
      fillWeave(44, 22, 16, 12, ['#6d4c33', '#5f412b'], 11);
      px(44, 32, '#8a6445', 16, 2);
      fillWeave(40, 38, 20, 8, ['#6d4c33', '#5f412b'], 13);
      px(40, 42, '#563b26', 20, 2);
      break;
    }
  }
}

