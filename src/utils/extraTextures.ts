import type { FemaleSkinPalette, RenderStrategy } from '../types/mod';
import {
  createConvertedVillagerDataUrl,
  createMaleVillagerTextureCanvas,
  createRecoloredSkinCanvas,
} from './proceduralTextures';

export interface GeneratedTextureAsset {
  id: string;
  label: string;
  summary: string;
  canvas: HTMLCanvasElement;
  dataUrl: string;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  return [canvas, ctx];
}

function renderWithStrategy(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette: FemaleSkinPalette,
  renderStrategy: RenderStrategy,
): { canvas: HTMLCanvasElement; dataUrl: string } {
  if (renderStrategy === 'vanilla_converted') {
    const out = createConvertedVillagerDataUrl(rgba, width, height, palette);
    return { canvas: out.canvas, dataUrl: out.dataUrl };
  }
  const out = createRecoloredSkinCanvas(rgba, width, height, palette);
  return { canvas: out.canvas, dataUrl: out.dataUrl };
}

/**
 * Generates 4 distinct 64x64 female villager skin variants (blonde, chestnut, auburn, espresso hair + subtle dress tints).
 */
export function createFemaleVariantAssets(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  basePalette: FemaleSkinPalette,
  renderStrategy: RenderStrategy,
): GeneratedTextureAsset[] {
  const specs = [
    {
      id: 'female_1',
      label: 'Variant 1 — Honey Blonde',
      summary: 'Warm vanilla robe with golden blonde hair',
      clothColor: basePalette.clothColor,
      hairColor: '#e6c27a',
      bootColor: basePalette.bootColor,
    },
    {
      id: 'female_2',
      label: 'Variant 2 — Chestnut',
      summary: 'Muted sage-brown dress with chestnut hair',
      clothColor: '#69533d',
      hairColor: '#7a4a2b',
      bootColor: '#3a2619',
    },
    {
      id: 'female_3',
      label: 'Variant 3 — Auburn',
      summary: 'Warm terracotta robe with copper-auburn hair',
      clothColor: '#7e4e39',
      hairColor: '#9b4a2f',
      bootColor: '#3d2419',
    },
    {
      id: 'female_4',
      label: 'Variant 4 — Espresso',
      summary: 'Deep walnut robe with dark espresso hair',
      clothColor: '#543c2c',
      hairColor: '#36231a',
      bootColor: '#291a12',
    },
  ];

  return specs.map((spec) => {
    const variantPalette: FemaleSkinPalette = {
      ...basePalette,
      enabled: true,
      recolorHair: true,
      clothColor: spec.clothColor,
      hairColor: spec.hairColor,
      bootColor: spec.bootColor,
    };
    const { canvas, dataUrl } = renderWithStrategy(
      rgba,
      width,
      height,
      variantPalette,
      renderStrategy,
    );
    return {
      id: spec.id,
      label: spec.label,
      summary: spec.summary,
      canvas,
      dataUrl,
    };
  });
}

/**
 * Generates 3 distinct 64x64 vanilla-UV male villager variants (classic, graying elder, warm olive robe).
 */
export function createMaleVariantAssets(): GeneratedTextureAsset[] {
  const specs = [
    {
      id: 'male_1',
      label: 'Male 1 — Classic',
      summary: 'Vanilla brunette robe with trimmed brow',
      robe: null as string | null,
      beard: '#5a3a26',
      brow: '#473022',
    },
    {
      id: 'male_2',
      label: 'Male 2 — Elder',
      summary: 'Warm slate robe with silver-gray beard',
      robe: '#5c5852',
      beard: '#a8a29e',
      brow: '#85807c',
    },
    {
      id: 'male_3',
      label: 'Male 3 — Traveler',
      summary: 'Umber cloak with dark stubble',
      robe: '#5c4b34',
      beard: '#3d291c',
      brow: '#342216',
    },
  ];

  return specs.map((spec) => {
    const canvas = createMaleVillagerTextureCanvas();
    const ctx = canvas.getContext('2d')!;
    if (spec.robe) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = spec.robe;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(0, 22, 64, 42);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    // Brow tweak
    ctx.fillStyle = spec.brow;
    ctx.fillRect(9, 12, 6, 1);
    // Subtle chin beard / mustache accents on front face (u=8..15, v=15..17)
    ctx.fillStyle = spec.beard;
    ctx.fillRect(9, 16, 2, 1);
    ctx.fillRect(13, 16, 2, 1);
    ctx.fillRect(10, 17, 4, 1);
    return {
      id: spec.id,
      label: spec.label,
      summary: spec.summary,
      canvas,
      dataUrl: canvas.toDataURL('image/png'),
    };
  });
}

/**
 * Generates 5 distinct 64x64 translucent custom female profession overlay sheets.
 */
export function createFemaleProfessionOutfitAssets(): GeneratedTextureAsset[] {
  const outfits: {
    id: string;
    label: string;
    summary: string;
    paint: (ctx: CanvasRenderingContext2D) => void;
  }[] = [
    {
      id: 'farmer',
      label: 'Farmer Outfit',
      summary: 'Straw sunhat brim, woven cream apron, and red sash',
      paint: (ctx) => {
        ctx.fillStyle = '#dec060';
        ctx.fillRect(32, 8, 32, 3);
        ctx.fillStyle = '#b54e37';
        ctx.fillRect(32, 11, 32, 1);
        ctx.fillStyle = '#e6d3a7';
        ctx.fillRect(6, 47, 8, 13);
        ctx.fillStyle = '#6c4828';
        ctx.fillRect(0, 52, 28, 2);
      },
    },
    {
      id: 'librarian',
      label: 'Librarian Outfit',
      summary: 'Crimson shawl, parchment scarf, and brass spectacles',
      paint: (ctx) => {
        ctx.fillStyle = '#8e2d34';
        ctx.fillRect(40, 0, 8, 8);
        ctx.fillStyle = '#f2e8d5';
        ctx.fillRect(8, 44, 4, 14);
        ctx.fillStyle = '#d4a644';
        ctx.fillRect(40, 12, 8, 1);
        ctx.fillStyle = 'rgba(180,225,255,0.55)';
        ctx.fillRect(40, 13, 3, 2);
        ctx.fillRect(45, 13, 3, 2);
      },
    },
    {
      id: 'cleric',
      label: 'Cleric Outfit',
      summary: 'Royal plum mantle with embroidered gold hem',
      paint: (ctx) => {
        ctx.fillStyle = '#5c2c7a';
        ctx.fillRect(32, 8, 32, 3);
        ctx.fillRect(6, 44, 8, 18);
        ctx.fillStyle = '#e0ad42';
        ctx.fillRect(9, 44, 2, 18);
        ctx.fillRect(0, 59, 28, 2);
      },
    },
    {
      id: 'blacksmith',
      label: 'Blacksmith Outfit',
      summary: 'Heavy charcoal apron, iron buckles, and headband',
      paint: (ctx) => {
        ctx.fillStyle = '#363b42';
        ctx.fillRect(32, 10, 32, 2);
        ctx.fillStyle = '#433128';
        ctx.fillRect(6, 45, 8, 17);
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(6, 46, 2, 2);
        ctx.fillRect(12, 46, 2, 2);
      },
    },
    {
      id: 'fletcher',
      label: 'Fletcher Outfit',
      summary: 'Forest feather cap and leather arrow quiver belt',
      paint: (ctx) => {
        ctx.fillStyle = '#355c3c';
        ctx.fillRect(40, 0, 8, 8);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(49, 6, 2, 5);
        ctx.fillStyle = '#734b2a';
        ctx.fillRect(2, 46, 3, 12);
        ctx.fillStyle = '#5c3c22';
        ctx.fillRect(0, 52, 28, 2);
      },
    },
  ];

  return outfits.map((o) => {
    const [canvas, ctx] = makeCanvas(64, 64);
    o.paint(ctx);
    return {
      id: o.id,
      label: o.label,
      summary: o.summary,
      canvas,
      dataUrl: canvas.toDataURL('image/png'),
    };
  });
}

/**
 * Generates a dedicated 64x64 soft pastel child/baby female villager robe sheet.
 */
export function createBabyFemaleAsset(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  basePalette: FemaleSkinPalette,
  renderStrategy: RenderStrategy,
): GeneratedTextureAsset {
  const babyPalette: FemaleSkinPalette = {
    ...basePalette,
    enabled: true,
    clothColor: '#9c785c',
    skinColor: '#c99c84',
    bootColor: '#5c402c',
  };
  const { canvas, dataUrl } = renderWithStrategy(
    rgba,
    width,
    height,
    babyPalette,
    renderStrategy,
  );
  return {
    id: 'baby',
    label: 'Female Baby / Child Texture',
    summary: 'Softer lighter robe routed automatically when state.isBaby is true',
    canvas,
    dataUrl,
  };
}

/**
 * Generates a crisp 128x128 Fabric mod icon.png (emerald diamond frame + stylized villager face).
 */
export function createModIconAsset(palette: FemaleSkinPalette): GeneratedTextureAsset {
  const [canvas, ctx] = makeCanvas(128, 128);
  // Rich pine gradient backdrop
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#0f3d2e');
  grad.addColorStop(1, '#1b6b4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle pixel frame
  ctx.fillStyle = '#34d399';
  ctx.fillRect(4, 4, 120, 4);
  ctx.fillRect(4, 120, 120, 4);
  ctx.fillRect(4, 4, 4, 120);
  ctx.fillRect(120, 4, 4, 120);

  // Stylized pixel villager bust centered in icon
  const skin = palette.skinColor || '#bd8b72';
  const cloth = palette.clothColor || '#6d4c33';
  const hair = palette.recolorHair ? palette.hairColor : '#edcc87';

  // Robe shoulders
  ctx.fillStyle = cloth;
  ctx.fillRect(28, 86, 72, 34);
  ctx.fillStyle = '#3d281a';
  ctx.fillRect(28, 102, 72, 10);

  // Head
  ctx.fillStyle = skin;
  ctx.fillRect(36, 26, 56, 62);

  // Hair cap + side locks
  ctx.fillStyle = hair;
  ctx.fillRect(32, 18, 64, 18);
  ctx.fillRect(32, 34, 10, 42);
  ctx.fillRect(86, 34, 10, 42);

  // Eyes (emerald accents)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(46, 54, 12, 8);
  ctx.fillRect(70, 54, 12, 8);
  ctx.fillStyle = '#1ca04f';
  ctx.fillRect(52, 54, 6, 8);
  ctx.fillRect(70, 54, 6, 8);

  // Subtle nose
  ctx.fillStyle = '#9c6e58';
  ctx.fillRect(60, 62, 8, 14);

  return {
    id: 'icon',
    label: 'Mod Icon (icon.png)',
    summary: '128×128 Fabric launcher & Modrinth icon matching your active palette',
    canvas,
    dataUrl: canvas.toDataURL('image/png'),
  };
}
