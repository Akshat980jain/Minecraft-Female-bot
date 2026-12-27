import type {
  BuilderSubTab,
  BuildSubTab,
  StudioSubTab,
  StudioTab,
  TopLevelTab,
} from '../types/mod';

export interface ResolvedNavigation {
  topTab: TopLevelTab;
  studioSubTab?: StudioSubTab;
  buildSubTab?: BuildSubTab;
  builderSubTab?: BuilderSubTab;
}

export const TOP_NAV_ITEMS: { id: TopLevelTab; label: string; shortLabel: string; specialty: string }[] = [
  { id: 'overview', label: 'Home', shortLabel: 'Home', specialty: 'Village Hub' },
  { id: 'studio', label: 'Villager Gender', shortLabel: 'Villagers', specialty: '♂/♀ Models & UV' },
  { id: 'golem', label: 'Golem Family', shortLabel: 'Golems', specialty: '3-Golem Trio' },
  { id: 'builder', label: 'Builder Villager', shortLabel: 'Builders', specialty: 'Crew & Blueprints' },
  { id: 'architect', label: 'Grand Architect', shortLabel: 'Architect', specialty: 'Megastructures' },
  { id: 'workforce', label: 'Village Workforce', shortLabel: 'Workforce', specialty: '18 Guild Jobs' },
  { id: 'relations', label: 'Villager Relations', shortLabel: 'Relations', specialty: 'Marriage & Mayor' },
  { id: 'charter', label: 'Village Charter & Life', shortLabel: 'Charter', specialty: 'Town Hall & Festivals' },
  { id: 'world', label: 'Village World & Weather', shortLabel: 'World', specialty: 'Roads, Pets & Weather' },
  { id: 'watch', label: 'Village Watch & Hearth', shortLabel: 'Watch', specialty: 'Guards & Tavern' },
  { id: 'builderkit', label: "Builder's Field Kit", shortLabel: 'FieldKit', specialty: 'Measure & Lights' },
  { id: 'trailkit', label: 'Trail & Camp Kit', shortLabel: 'TrailKit', specialty: 'Tools & Camp' },
];

export interface NavGroup {
  id: 'villagers' | 'building' | 'world';
  label: string;
  items: { id: TopLevelTab; label: string; shortLabel: string; specialty: string }[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'villagers',
    label: 'Villagers',
    items: TOP_NAV_ITEMS.filter((i) =>
      i.id === 'studio' || i.id === 'golem' || i.id === 'relations' || i.id === 'charter' || i.id === 'watch',
    ),
  },
  {
    id: 'building',
    label: 'Work & Build',
    items: TOP_NAV_ITEMS.filter((i) =>
      i.id === 'builder' || i.id === 'architect' || i.id === 'workforce',
    ),
  },
  {
    id: 'world',
    label: 'World & Kits',
    items: TOP_NAV_ITEMS.filter((i) =>
      i.id === 'world' || i.id === 'builderkit' || i.id === 'trailkit',
    ),
  },
];

export const STUDIO_SUB_TABS: { id: StudioSubTab; label: string }[] = [
  { id: 'overview', label: 'Overview & Plan' },
  { id: 'inspector', label: '3D Inspector' },
  { id: 'uv', label: 'UV Converter' },
  { id: 'features', label: 'Features' },
  { id: 'code', label: 'Code & Mixins' },
  { id: 'simulator', label: 'Simulator' },
];

export const BUILD_SUB_TABS: { id: BuildSubTab; label: string }[] = [
  { id: 'features', label: 'Features' },
  { id: 'code', label: 'Code & Mixins' },
  { id: 'simulator', label: 'Simulator' },
];

export const BUILDER_SUB_TABS: { id: BuilderSubTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'preview', label: '3D Preview' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'roster', label: 'Roster' },
  { id: 'guide', label: 'Guide Book' },
  { id: 'skins', label: 'Skins' },
  { id: 'code', label: 'Code & Mixins' },
];

export function resolveStudioTarget(target: StudioTab): ResolvedNavigation {
  switch (target) {
    case 'overview':
      return { topTab: 'overview' };
    case 'inspector':
      return { topTab: 'studio', studioSubTab: 'inspector' };
    case 'uv':
      return { topTab: 'studio', studioSubTab: 'uv' };
    case 'features':
      return { topTab: 'studio', studioSubTab: 'features', buildSubTab: 'features' };
    case 'code':
      return { topTab: 'studio', studioSubTab: 'code', buildSubTab: 'code' };
    case 'simulator':
      return { topTab: 'studio', studioSubTab: 'simulator', buildSubTab: 'simulator' };
    case 'golem':
      return { topTab: 'golem' };
    case 'builder':
      return { topTab: 'builder', builderSubTab: 'overview' };
    case 'architect':
      return { topTab: 'architect' };
    case 'workforce':
      return { topTab: 'workforce' };
    case 'relations':
      return { topTab: 'relations' };
    case 'charter':
      return { topTab: 'charter' };
    case 'world':
      return { topTab: 'world' };
    case 'watch':
      return { topTab: 'watch' };
    case 'builderkit':
      return { topTab: 'builderkit' };
    case 'trailkit':
      return { topTab: 'trailkit' };
  }
}

export function getTabActionLabel(target: StudioTab, targetFile?: string): string {
  if (targetFile) return `Open ${targetFile}`;
  switch (target) {
    case 'overview':
      return 'Open Overview';
    case 'inspector':
      return 'Open 3D Inspector';
    case 'uv':
      return 'Open UV Converter';
    case 'features':
      return 'Open Features';
    case 'code':
      return 'Open Code & Mixins';
    case 'simulator':
      return 'Open Simulator';
    case 'golem':
      return 'Open Golem Mod';
    case 'builder':
      return 'Open Builder Mod';
    case 'architect':
      return 'Open Grand Architect';
    case 'workforce':
      return 'Open Village Workforce';
    case 'relations':
      return 'Open Villager Relations';
    case 'charter':
      return 'Open Charter Mod';
    case 'world':
      return 'Open World Mod';
    case 'watch':
      return 'Open Watch Mod';
    case 'builderkit':
      return 'Open Field Kit';
    case 'trailkit':
      return 'Open Trail Kit';
  }
}
