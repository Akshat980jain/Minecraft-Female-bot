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
