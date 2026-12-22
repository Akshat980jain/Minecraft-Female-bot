import type { BuildSubTab, StudioSubTab, StudioTab, TopLevelTab } from '../types/mod';

export interface ResolvedNavigation {
  topTab: TopLevelTab;
  studioSubTab?: StudioSubTab;
  buildSubTab?: BuildSubTab;
}

export const TOP_NAV_ITEMS: { id: TopLevelTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'studio', label: 'Studio' },
  { id: 'build', label: 'Build & Code' },
  { id: 'golem', label: 'Golem Mod' },
];

export const STUDIO_SUB_TABS: { id: StudioSubTab; label: string }[] = [
  { id: 'inspector', label: '3D Inspector' },
  { id: 'uv', label: 'UV Converter' },
];

export const BUILD_SUB_TABS: { id: BuildSubTab; label: string }[] = [
  { id: 'features', label: 'Features' },
  { id: 'code', label: 'Code & Mixins' },
  { id: 'simulator', label: 'Simulator' },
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
      return { topTab: 'build', buildSubTab: 'features' };
    case 'code':
      return { topTab: 'build', buildSubTab: 'code' };
    case 'simulator':
      return { topTab: 'build', buildSubTab: 'simulator' };
    case 'golem':
      return { topTab: 'golem' };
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
  }
}
