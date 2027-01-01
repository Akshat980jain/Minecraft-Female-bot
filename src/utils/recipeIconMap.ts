export type ModRecipeVisual =
  | {
      kind: 'cube';
      topUrl: string;
      sideUrl: string;
      frontUrl?: string;
    }
  | {
      kind: 'sprite';
      url: string;
    }
  | {
      kind: 'double_bed';
      colorHex: string;
      colorDark: string;
    };

export const BED_DYE_HEX: Readonly<Record<string, { main: string; dark: string }>> = {
  white: { main: '#f0f0f0', dark: '#c9c9c9' },
  orange: { main: '#f07613', dark: '#b8500a' },
  magenta: { main: '#bd44b3', dark: '#882b80' },
  light_blue: { main: '#3aafd9', dark: '#247fa0' },
  yellow: { main: '#f8c627', dark: '#be9112' },
  lime: { main: '#70b919', dark: '#4c820f' },
  pink: { main: '#ed8dac', dark: '#bc5f7d' },
  gray: { main: '#3e4447', dark: '#25292b' },
  light_gray: { main: '#8e8e86', dark: '#63635d' },
  cyan: { main: '#158991', dark: '#0d5e64' },
  purple: { main: '#792aac', dark: '#521a77' },
  blue: { main: '#35399d', dark: '#22246a' },
  brown: { main: '#724728', dark: '#4d2e18' },
  green: { main: '#546d1b', dark: '#394b11' },
  red: { main: '#a12722', dark: '#721814' },
  black: { main: '#1d1d21', dark: '#0e0e11' },
};

const MOD_CUBE_BLOCKS: Readonly<Record<string, { top: string; side: string; front?: string }>> = {
  'builder_villager:builders_workbench': {
    top: 'builders_workbench_top.png',
    side: 'builders_workbench_side.png',
    front: 'builders_workbench_front.png',
  },
  'builder_villager:foremans_desk': {
    top: 'foremans_desk_top.png',
    side: 'foremans_desk_side.png',
    front: 'foremans_desk_front.png',
  },
  'grandarchitect:drafting_table': {
    top: 'drafting_table_top.png',
    side: 'drafting_table_side.png',
  },
  'grandarchitect:supply_depot': {
    top: 'supply_depot_top.png',
    side: 'supply_depot_side.png',
  },
  'villagecharter:charter_lectern': {
    top: 'charter_lectern_top.png',
    side: 'charter_lectern_side.png',
    front: 'charter_lectern_front.png',
  },
  'villagerrelations:altar_stand': {
    top: 'altar_stand_top.png',
    side: 'altar_stand_side.png',
  },
  'villagerrelations:registry_board': {
    top: 'registry_board_top.png',
    side: 'registry_board_side.png',
  },
  'villagewatch:guard_post': {
    top: 'guard_post_top.png',
    side: 'guard_post_side.png',
  },
  'villagewatch:hearth_kettle': {
    top: 'hearth_kettle_top.png',
    side: 'hearth_kettle_side.png',
  },
  'villageworld:feed_trough': {
    top: 'feed_trough_top.png',
    side: 'feed_trough_side.png',
  },
  'villageworld:surveyors_post': {
    top: 'surveyors_post_top.png',
    side: 'surveyors_post_side.png',
  },
  // All 18 Village Workforce workstation blocks
  'villageworkforce:apiary_rack': { top: 'apiary_rack_top.png', side: 'apiary_rack_side.png' },
  'villageworkforce:arcane_lectern': { top: 'arcane_lectern_top.png', side: 'arcane_lectern_side.png' },
  'villageworkforce:ballista_anvil': { top: 'ballista_anvil_top.png', side: 'ballista_anvil_side.png' },
  'villageworkforce:brick_oven': { top: 'brick_oven_top.png', side: 'brick_oven_side.png' },
  'villageworkforce:chopping_block': { top: 'chopping_block_top.png', side: 'chopping_block_side.png' },
  'villageworkforce:drydock_table': { top: 'drydock_table_top.png', side: 'drydock_table_side.png' },
  'villageworkforce:drying_rack': { top: 'drying_rack_top.png', side: 'drying_rack_side.png' },
  'villageworkforce:grading_table': { top: 'grading_table_top.png', side: 'grading_table_side.png' },
  'villageworkforce:ledger_chest': { top: 'ledger_chest_top.png', side: 'ledger_chest_side.png' },
  'villageworkforce:mail_rack': { top: 'mail_rack_top.png', side: 'mail_rack_side.png' },
  'villageworkforce:map_stand': { top: 'map_stand_top.png', side: 'map_stand_side.png' },
  'villageworkforce:potting_bench': { top: 'potting_bench_top.png', side: 'potting_bench_side.png' },
  'villageworkforce:quarry_bench': { top: 'quarry_bench_top.png', side: 'quarry_bench_side.png' },
  'villageworkforce:scriptorium_desk': { top: 'scriptorium_desk_top.png', side: 'scriptorium_desk_side.png' },
  'villageworkforce:survey_desk': { top: 'survey_desk_top.png', side: 'survey_desk_side.png' },
  'villageworkforce:tackle_bench': { top: 'tackle_bench_top.png', side: 'tackle_bench_side.png' },
  'villageworkforce:vault_counter': { top: 'vault_counter_top.png', side: 'vault_counter_side.png' },
  'villageworkforce:wiring_bench': { top: 'wiring_bench_top.png', side: 'wiring_bench_side.png' },
};

const MOD_SPRITE_OVERRIDES: Readonly<Record<string, string>> = {
  'villagerrelations:cradle': 'cradle_wood.png',
};

export function resolveModRecipeVisual(rawId: string): ModRecipeVisual | null {
  if (!rawId.includes(':') || rawId.startsWith('minecraft:') || rawId.startsWith('#minecraft:')) {
    return null;
  }
  const [modId, itemPath] = rawId.split(':');
  if (!modId || !itemPath) return null;

  if (modId === 'villagerrelations' && itemPath.endsWith('_double_bed')) {
    const colorKey = itemPath.replace(/_double_bed$/, '');
    const swatch = BED_DYE_HEX[colorKey] ?? BED_DYE_HEX.red;
    return {
      kind: 'double_bed',
      colorHex: swatch.main,
      colorDark: swatch.dark,
    };
  }

  const cube = MOD_CUBE_BLOCKS[rawId];
  if (cube) {
    return {
      kind: 'cube',
      topUrl: `/assets/recipes/${modId}/${cube.top}`,
      sideUrl: `/assets/recipes/${modId}/${cube.side}`,
      frontUrl: cube.front ? `/assets/recipes/${modId}/${cube.front}` : undefined,
    };
  }

  const override = MOD_SPRITE_OVERRIDES[rawId];
  return {
    kind: 'sprite',
    url: `/assets/recipes/${modId}/${override ?? `${itemPath}.png`}`,
  };
}
