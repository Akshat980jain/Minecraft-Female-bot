import type { TopLevelTab } from './mod';

export type GuideChapterId =
  | 'intro'
  | 'villagergender'
  | 'golemfamily'
  | 'builder_villager'
  | 'grandarchitect'
  | 'villageworkforce'
  | 'villagerrelations'
  | 'villagecharter'
  | 'villageworld'
  | 'villagewatch'
  | 'builderkit'
  | 'trailkit';

export interface GuideJobStep {
  step: number;
  title: string;
  detail: string;
}

export interface GuideProfessionEntry {
  name: string;
  professionId: string;
  workstationName: string;
  workstationId: string;
  poiId: string;
  claimRule: string;
  roleSummary: string;
  recipeId?: string;
}

export interface GuideCommandEntry {
  syntax: string;
  description: string;
}

export interface GuideFeatureSection {
  title: string;
  points: string[];
}

export interface GuideInGameBookInfo {
  title: string;
  howToGet: string;
  itemOrCommand: string;
  pageCount: number;
  status: 'custom_screen' | 'written_book';
}

export interface GuideChapter {
  id: GuideChapterId;
  chapterNumber: string;
  modId: string;
  title: string;
  shortTitle: string;
  tagline: string;
  overview: string;
  workspaceTab?: TopLevelTab;
  category: 'overview' | 'villagers' | 'building' | 'world';
  hasCustomProfessions: boolean;
  jobClaimHeading: string;
  jobClaimIntro: string;
  jobClaimSteps: GuideJobStep[];
  professions: GuideProfessionEntry[];
  features: GuideFeatureSection[];
  commands: GuideCommandEntry[];
  troubleshooting: { problem: string; fix: string }[];
  inGameBook: GuideInGameBookInfo;
}
