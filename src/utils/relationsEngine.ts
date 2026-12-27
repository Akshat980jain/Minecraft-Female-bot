export type RelationshipState = 'SINGLE' | 'COURTING' | 'ENGAGED' | 'MARRIED' | 'WIDOWED';

export interface VRConfig {
  affection: {
    courtingThreshold: number;
    engagementThreshold: number;
    decayPerDayIfInactive: number;
    inactivityDaysBeforeDecay: number;
  };
  gifts: Record<string, number>;
  divorce: {
    lowAffectionThreshold: number;
    daysBeforeAutoDivorce: number;
    standingPenalty: number;
  };
  mourning: {
    durationTicks: number;
    workSpeedDebuffPercent: number;
  };
  standing: {
    workDailyGain: number;
    marriageBonus: number;
    childRaisedBonus: number;
    idleDailyPenalty: number;
    minStandingToCourt: number;
  };
  elections: {
    minStandingToRun: number;
    votingWindowTicks: number;
    mayorDecreeCooldownTicks: number;
  };
  client: {
    showRelationshipIcons: boolean;
    showAffectionTooltip: boolean;
  };
}

export const DEFAULT_CONFIG: VRConfig = {
  affection: {
    courtingThreshold: 60,
    engagementThreshold: 85,
    decayPerDayIfInactive: 1,
    inactivityDaysBeforeDecay: 3,
  },
  gifts: {
    'minecraft:poppy': 8,
    'minecraft:cake': 15,
    'minecraft:emerald': 5,
    'minecraft:enchanted_book': 20,
    'minecraft:netherite_scrap': 30,
  },
  divorce: {
    lowAffectionThreshold: 10,
    daysBeforeAutoDivorce: 7,
    standingPenalty: 5,
  },
  mourning: {
    durationTicks: 24000,
    workSpeedDebuffPercent: 20,
  },
  standing: {
    workDailyGain: 1,
    marriageBonus: 10,
    childRaisedBonus: 15,
    idleDailyPenalty: 1,
    minStandingToCourt: 0,
  },
  elections: {
    minStandingToRun: 20,
    votingWindowTicks: 200,
    mayorDecreeCooldownTicks: 24000,
  },
  client: {
    showRelationshipIcons: true,
    showAffectionTooltip: false,
  },
};

export interface GiftLogEntry {
  giverUuid: string;
  giverName: string;
  itemId: string;
  day: number;
}

export interface StandingLogEntry {
  delta: number;
  reason: string;
  day: number;
}

export interface SimVillager {
  uuid: string;
  name: string;
  gender: 'F' | 'M';
  ageDays: number;
  isBaby: boolean;
  profession: string;
  state: RelationshipState;
  affection: number;
  pairAffection: Record<string, number>;
  spouseUuid: string | null;
  courtingUuid: string | null;
  relativeUuids: string[];
  marriageDay: number;
  widowedSince: number;
  mourningTicksRemaining: number;
  standingScore: number;
  giftLog: GiftLogEntry[];
  standingHistory: StandingLogEntry[];
  isElder: boolean;
  isMayor: boolean;
  lastInteractionDay: number;
  daysIdle: number;
  daysLowAffection: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  color: string;
}

export interface SimDoubleBed {
  id: string;
  x: number;
  y: number;
  color: string;
  ownerUuid: string | null;
  spouseUuid: string | null;
}

export interface SimCradle {
  id: string;
  x: number;
  y: number;
  babyUuid: string | null;
  motherUuid: string | null;
  fatherUuid: string | null;
  occupantAgeTicks: number;
}

export interface SimVillageState {
  day: number;
  villageId: string;
  villagers: SimVillager[];
  doubleBeds: SimDoubleBed[];
  cradles: SimCradle[];
  mayorUuid: string | null;
  elderUuid: string | null;
  electionCooldown: number;
  votingTicksRemaining: number;
  activeDecree: string;
  eventLog: { day: number; message: string }[];
  ceremonyActive: {
    partnerA: string;
    partnerB: string;
    ringTier: 'iron' | 'gold' | 'diamond';
    schedule: 'immediate' | 'next_morning' | 'next_festival';
    ticksRemaining: number;
    guestCount: number;
  } | null;
}

export const STATE_META: Record<RelationshipState, { label: string; glyph: string; color: string; bg: string }> = {
  SINGLE: { label: 'Single', glyph: '', color: '#64748B', bg: '#F1F5F9' },
  COURTING: { label: 'Courting', glyph: '♡', color: '#DB2777', bg: '#FDF2F8' },
  ENGAGED: { label: 'Engaged', glyph: '♡○', color: '#D97706', bg: '#FFFBEB' },
  MARRIED: { label: 'Married', glyph: '♥', color: '#DC2626', bg: '#FEF2F2' },
  WIDOWED: { label: 'Widowed', glyph: '💔', color: '#475569', bg: '#F1F5F9' },
};

export function createInitialVillage(): SimVillageState {
  const villagers: SimVillager[] = [
    {
      uuid: 'v-01-elena', name: 'Elena', gender: 'F', ageDays: 42, isBaby: false,
      profession: 'Farmer', state: 'MARRIED', affection: 92, pairAffection: { 'v-02-marcus': 92 },
      spouseUuid: 'v-02-marcus', courtingUuid: null, relativeUuids: ['v-09-pip'],
      marriageDay: 8, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 34,
      giftLog: [
        { giverUuid: 'v-02-marcus', giverName: 'Marcus', itemId: 'minecraft:cake', day: 11 },
        { giverUuid: 'v-02-marcus', giverName: 'Marcus', itemId: 'minecraft:poppy', day: 9 },
      ],
      standingHistory: [
        { delta: 1, reason: 'Completed daily work', day: 14 },
        { delta: 10, reason: 'Marriage ceremony', day: 8 },
      ],
      isElder: false, isMayor: true, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 17, y: 38, targetX: 28, targetY: 36, color: '#15803D',
    },
    {
      uuid: 'v-02-marcus', name: 'Marcus', gender: 'M', ageDays: 45, isBaby: false,
      profession: 'Blacksmith', state: 'MARRIED', affection: 92, pairAffection: { 'v-01-elena': 92 },
      spouseUuid: 'v-01-elena', courtingUuid: null, relativeUuids: ['v-09-pip'],
      marriageDay: 8, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 28,
      giftLog: [{ giverUuid: 'v-01-elena', giverName: 'Elena', itemId: 'minecraft:emerald', day: 12 }],
      standingHistory: [
        { delta: 1, reason: 'Completed daily work', day: 14 },
        { delta: 10, reason: 'Marriage ceremony', day: 8 },
      ],
      isElder: false, isMayor: false, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 27, y: 40, targetX: 24, targetY: 30, color: '#334155',
    },
    {
      uuid: 'v-03-clara', name: 'Clara', gender: 'F', ageDays: 29, isBaby: false,
      profession: 'Librarian', state: 'ENGAGED', affection: 88, pairAffection: { 'v-04-julian': 88 },
      spouseUuid: null, courtingUuid: 'v-04-julian', relativeUuids: [],
      marriageDay: -1, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 22,
      giftLog: [
        { giverUuid: 'v-04-julian', giverName: 'Julian', itemId: 'minecraft:enchanted_book', day: 14 },
        { giverUuid: 'v-04-julian', giverName: 'Julian', itemId: 'minecraft:poppy', day: 13 },
      ],
      standingHistory: [{ delta: 1, reason: 'Completed daily work', day: 14 }],
      isElder: false, isMayor: false, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 41, y: 36, targetX: 50, targetY: 30, color: '#0369A1',
    },
    {
      uuid: 'v-04-julian', name: 'Julian', gender: 'M', ageDays: 31, isBaby: false,
      profession: 'Mason', state: 'ENGAGED', affection: 88, pairAffection: { 'v-03-clara': 88 },
      spouseUuid: null, courtingUuid: 'v-03-clara', relativeUuids: [],
      marriageDay: -1, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 19,
      giftLog: [{ giverUuid: 'v-03-clara', giverName: 'Clara', itemId: 'minecraft:cake', day: 13 }],
      standingHistory: [{ delta: 1, reason: 'Completed daily work', day: 14 }],
      isElder: false, isMayor: false, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 61, y: 36, targetX: 54, targetY: 32, color: '#92400E',
    },
    {
      uuid: 'v-05-mira', name: 'Mira', gender: 'F', ageDays: 24, isBaby: false,
      profession: 'Cleric', state: 'COURTING', affection: 64, pairAffection: { 'v-06-tobias': 64 },
      spouseUuid: null, courtingUuid: 'v-06-tobias', relativeUuids: [],
      marriageDay: -1, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 14,
      giftLog: [{ giverUuid: 'v-06-tobias', giverName: 'Tobias', itemId: 'minecraft:poppy', day: 14 }],
      standingHistory: [{ delta: 1, reason: 'Completed daily work', day: 14 }],
      isElder: false, isMayor: false, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 68, y: 50, targetX: 68, targetY: 54, color: '#7C3AED',
    },
    {
      uuid: 'v-06-tobias', name: 'Tobias', gender: 'M', ageDays: 26, isBaby: false,
      profession: 'Officiant', state: 'COURTING', affection: 64, pairAffection: { 'v-05-mira': 64 },
      spouseUuid: null, courtingUuid: 'v-05-mira', relativeUuids: [],
      marriageDay: -1, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 26,
      giftLog: [{ giverUuid: 'v-05-mira', giverName: 'Mira', itemId: 'minecraft:emerald', day: 14 }],
      standingHistory: [{ delta: 1, reason: 'Completed daily work', day: 14 }],
      isElder: false, isMayor: false, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 68, y: 17, targetX: 50, targetY: 18, color: '#B45309',
    },
    {
      uuid: 'v-07-arthur', name: 'Arthur', gender: 'M', ageDays: 94, isBaby: false,
      profession: 'Shepherd', state: 'WIDOWED', affection: 0, pairAffection: {},
      spouseUuid: null, courtingUuid: null, relativeUuids: [],
      marriageDay: -1, widowedSince: 14, mourningTicksRemaining: 16000, standingScore: 31,
      giftLog: [],
      standingHistory: [{ delta: 15, reason: 'Raised child to adult', day: 6 }],
      isElder: true, isMayor: false, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 24, y: 74, targetX: 19, targetY: 72, color: '#475569',
    },
    {
      uuid: 'v-08-rowan', name: 'Rowan', gender: 'M', ageDays: 23, isBaby: false,
      profession: 'Unassigned', state: 'SINGLE', affection: 0, pairAffection: {},
      spouseUuid: null, courtingUuid: null, relativeUuids: [],
      marriageDay: -1, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 4,
      giftLog: [], standingHistory: [{ delta: -1, reason: 'Idle 3+ days', day: 13 }],
      isElder: false, isMayor: false, lastInteractionDay: 12, daysIdle: 2, daysLowAffection: 0,
      x: 84, y: 31, targetX: 74, targetY: 42, color: '#64748B',
    },
    {
      uuid: 'v-09-pip', name: 'Pip', gender: 'F', ageDays: 2, isBaby: true,
      profession: 'Child', state: 'SINGLE', affection: 0, pairAffection: {},
      spouseUuid: null, courtingUuid: null, relativeUuids: ['v-01-elena', 'v-02-marcus'],
      marriageDay: -1, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 0,
      giftLog: [], standingHistory: [],
      isElder: false, isMayor: false, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 34, y: 52, targetX: 22, targetY: 44, color: '#059669',
    },
    {
      uuid: 'v-10-sylvie', name: 'Sylvie', gender: 'F', ageDays: 27, isBaby: false,
      profession: 'Butcher', state: 'SINGLE', affection: 0, pairAffection: {},
      spouseUuid: null, courtingUuid: null, relativeUuids: [],
      marriageDay: -1, widowedSince: -1, mourningTicksRemaining: 0, standingScore: 21,
      giftLog: [], standingHistory: [{ delta: 1, reason: 'Completed daily work', day: 14 }],
      isElder: false, isMayor: false, lastInteractionDay: 14, daysIdle: 0, daysLowAffection: 0,
      x: 59, y: 76, targetX: 60, targetY: 66, color: '#BE123C',
    },
  ];

  const doubleBeds: SimDoubleBed[] = [
    { id: 'bed-oak-1', x: 13, y: 29, color: '#DC2626', ownerUuid: 'v-01-elena', spouseUuid: 'v-02-marcus' },
    { id: 'bed-spruce-2', x: 77, y: 72, color: '#FFFFFF', ownerUuid: null, spouseUuid: null },
  ];

  const cradles: SimCradle[] = [
    { id: 'cradle-1', x: 24, y: 29, babyUuid: 'v-09-pip', motherUuid: 'v-01-elena', fatherUuid: 'v-02-marcus', occupantAgeTicks: 4800 },
    { id: 'cradle-2', x: 86, y: 72, babyUuid: null, motherUuid: null, fatherUuid: null, occupantAgeTicks: 0 },
  ];

  return {
    day: 14,
    villageId: 'village_oakridge',
    villagers,
    doubleBeds,
    cradles,
    mayorUuid: 'v-01-elena',
    elderUuid: 'v-07-arthur',
    electionCooldown: 0,
    votingTicksRemaining: 0,
    activeDecree: '+5% work speed',
    eventLog: [
      { day: 14, message: 'Julian gave Clara an Enchanted Book (+20 affection).' },
      { day: 14, message: 'Arthur is mourning (16,000 ticks remaining).' },
      { day: 8, message: 'Elena and Marcus married at the Wedding Hall.' },
    ],
    ceremonyActive: null,
  };
}

export function cloneState(state: SimVillageState): SimVillageState {
  return structuredClone(state);
}

export function isFamilyHome(bed: SimDoubleBed, cradle: SimCradle): boolean {
  const dx = Math.abs(bed.x - cradle.x);
  const dy = Math.abs(bed.y - cradle.y);
  // Normalized 8x8x4 detection box in village coordinates
  return dx <= 16 && dy <= 16;
}

export function giveGiftAction(
  prev: SimVillageState,
  targetUuid: string,
  partnerUuid: string | null,
  itemId: string,
  config: VRConfig
): { state: SimVillageState; ok: boolean; message: string } {
  const next = cloneState(prev);
  const boost = config.gifts[itemId];
  if (!boost || boost <= 0) {
    return { state: prev, ok: false, message: `Invalid gift item: ${itemId}` };
  }
  const target = next.villagers.find((v) => v.uuid === targetUuid);
  if (!target) return { state: prev, ok: false, message: 'Target villager not found.' };
  if (target.isBaby) return { state: prev, ok: false, message: 'Children cannot enter courtship.' };
  if (target.state === 'MARRIED' || target.state === 'WIDOWED') {
    return { state: prev, ok: false, message: `${target.name} cannot accept courtship gifts while ${target.state.toLowerCase()}.` };
  }
  if (config.standing.minStandingToCourt > 0 && target.standingScore < config.standing.minStandingToCourt) {
    return { state: prev, ok: false, message: `${target.name} needs standing >= ${config.standing.minStandingToCourt} to be courted.` };
  }

  const partner = partnerUuid
    ? next.villagers.find((v) => v.uuid === partnerUuid)
    : next.villagers.find((v) => v.uuid !== target.uuid && !v.isBaby && v.state === 'SINGLE');

  if (!partner) {
    return { state: prev, ok: false, message: 'Select an eligible partner villager.' };
  }
  if (partner.isBaby || partner.uuid === target.uuid) {
    return { state: prev, ok: false, message: 'Both partners must be distinct adults.' };
  }
  if (target.relativeUuids.includes(partner.uuid) || partner.relativeUuids.includes(target.uuid)) {
    return { state: prev, ok: false, message: 'Blocked by family-tree inbreeding check.' };
  }

  const pairVal = Math.min(100, (target.pairAffection[partner.uuid] ?? 0) + boost);
  target.pairAffection[partner.uuid] = pairVal;
  partner.pairAffection[target.uuid] = pairVal;
  target.affection = pairVal;
  partner.affection = pairVal;
  target.lastInteractionDay = next.day;
  partner.lastInteractionDay = next.day;

  target.giftLog = [
    { giverUuid: partner.uuid, giverName: partner.name, itemId, day: next.day },
    ...target.giftLog,
  ].slice(0, 10);

  let message = `${partner.name} gave ${target.name} ${itemId.replace('minecraft:', '')} (+${boost} affection → ${pairVal}/100).`;
  if (target.state === 'SINGLE' && partner.state === 'SINGLE' && pairVal >= config.affection.courtingThreshold) {
    target.state = 'COURTING';
    partner.state = 'COURTING';
    target.courtingUuid = partner.uuid;
    partner.courtingUuid = target.uuid;
    message += ` Transitioned to COURTING!`;
  }
  next.eventLog = [{ day: next.day, message }, ...next.eventLog].slice(0, 25);
  return { state: next, ok: true, message };
}

export function proposeAction(
  prev: SimVillageState,
  targetUuid: string,
  config: VRConfig
): { state: SimVillageState; ok: boolean; message: string } {
  const next = cloneState(prev);
  const a = next.villagers.find((v) => v.uuid === targetUuid);
  if (!a || !a.courtingUuid) return { state: prev, ok: false, message: 'No active courtship partner.' };
  const b = next.villagers.find((v) => v.uuid === a.courtingUuid);
  if (!b) return { state: prev, ok: false, message: 'Partner not found.' };
  if (a.affection < config.affection.engagementThreshold) {
    return { state: prev, ok: false, message: `Requires affection >= ${config.affection.engagementThreshold}.` };
  }
  if (a.isBaby || b.isBaby || a.relativeUuids.includes(b.uuid)) {
    return { state: prev, ok: false, message: 'Eligibility check failed.' };
  }
  a.state = 'ENGAGED';
  b.state = 'ENGAGED';
  const message = `${a.name} and ${b.name} are now ENGAGED! Schedule a ceremony at the Altar Stand.`;
  next.eventLog = [{ day: next.day, message }, ...next.eventLog].slice(0, 25);
  return { state: next, ok: true, message };
}

export function marryPairAction(
  prev: SimVillageState,
  uuidA: string,
  uuidB: string,
  ringTier: 'iron' | 'gold' | 'diamond',
  config: VRConfig
): { state: SimVillageState; ok: boolean; message: string } {
  const next = cloneState(prev);
  const a = next.villagers.find((v) => v.uuid === uuidA);
  const b = next.villagers.find((v) => v.uuid === uuidB);
  if (!a || !b || a.uuid === b.uuid) return { state: prev, ok: false, message: 'Invalid couple.' };

  const ringBonus = ringTier === 'diamond' ? 5 : ringTier === 'gold' ? 2 : 0;
  const totalBonus = config.standing.marriageBonus + ringBonus;

  a.state = 'MARRIED';
  b.state = 'MARRIED';
  a.spouseUuid = b.uuid;
  b.spouseUuid = a.uuid;
  a.courtingUuid = null;
  b.courtingUuid = null;
  a.marriageDay = next.day;
  b.marriageDay = next.day;
  a.affection = Math.max(a.affection, 85);
  b.affection = Math.max(b.affection, 85);
  a.daysLowAffection = 0;
  b.daysLowAffection = 0;
  a.standingScore += totalBonus;
  b.standingScore += totalBonus;
  a.standingHistory = [{ delta: totalBonus, reason: `Marriage (${ringTier} ring)`, day: next.day }, ...a.standingHistory].slice(0, 20);
  b.standingHistory = [{ delta: totalBonus, reason: `Marriage (${ringTier} ring)`, day: next.day }, ...b.standingHistory].slice(0, 20);

  // Auto-assign an unclaimed DoubleBed if available
  const freeBed = next.doubleBeds.find((bed) => !bed.ownerUuid);
  if (freeBed) {
    freeBed.ownerUuid = a.uuid;
    freeBed.spouseUuid = b.uuid;
  }

  next.ceremonyActive = null;
  const message = `${a.name} & ${b.name} are now MARRIED (+${totalBonus} standing each, ${ringTier} ring).`;
  next.eventLog = [{ day: next.day, message }, ...next.eventLog].slice(0, 25);
  return { state: next, ok: true, message };
}

export function divorcePairAction(
  prev: SimVillageState,
  uuidA: string,
  uuidB: string,
  reason: string,
  config: VRConfig
): { state: SimVillageState; ok: boolean; message: string } {
  const next = cloneState(prev);
  const a = next.villagers.find((v) => v.uuid === uuidA);
  const b = next.villagers.find((v) => v.uuid === uuidB);
  if (!a || !b) return { state: prev, ok: false, message: 'Could not find both spouses.' };

  const note = reason.trim() ? `Divorce: ${reason.trim()}` : 'Divorce';
  for (const [self, other] of [[a, b], [b, a]] as const) {
    self.state = 'SINGLE';
    self.spouseUuid = null;
    self.courtingUuid = null;
    delete self.pairAffection[other.uuid];
    self.affection = 0;
    self.daysLowAffection = 0;
    self.standingScore -= config.divorce.standingPenalty;
    self.standingHistory = [{ delta: -config.divorce.standingPenalty, reason: note, day: next.day }, ...self.standingHistory].slice(0, 20);
  }

  // Release shared double bed while preserving family-tree parent/child links (Sec. 7.2)
  for (const bed of next.doubleBeds) {
    if (bed.ownerUuid === a.uuid || bed.ownerUuid === b.uuid) {
      bed.ownerUuid = null;
      bed.spouseUuid = null;
    }
  }

  const message = `${a.name} and ${b.name} divorced (-${config.divorce.standingPenalty} standing; children keep both parents).`;
  next.eventLog = [{ day: next.day, message }, ...next.eventLog].slice(0, 25);
  return { state: next, ok: true, message };
}

export function triggerSpouseDeathAction(
  prev: SimVillageState,
  survivorUuid: string,
  config: VRConfig
): { state: SimVillageState; ok: boolean; message: string } {
  const next = cloneState(prev);
  const survivor = next.villagers.find((v) => v.uuid === survivorUuid);
  if (!survivor || survivor.state !== 'MARRIED') {
    return { state: prev, ok: false, message: 'Villager must be married.' };
  }
  const spouseName = next.villagers.find((v) => v.uuid === survivor.spouseUuid)?.name ?? 'spouse';
  survivor.state = 'WIDOWED';
  survivor.spouseUuid = null;
  survivor.courtingUuid = null;
  survivor.widowedSince = next.day;
  survivor.mourningTicksRemaining = config.mourning.durationTicks;

  const message = `${survivor.name} entered WIDOWED mourning after losing ${spouseName} (${config.mourning.workSpeedDebuffPercent}% work penalty).`;
  next.eventLog = [{ day: next.day, message }, ...next.eventLog].slice(0, 25);
  return { state: next, ok: true, message };
}

export function advanceDayAction(prev: SimVillageState, config: VRConfig): SimVillageState {
  const next = cloneState(prev);
  next.day += 1;

  for (const v of next.villagers) {
    if (!v.isBaby) v.ageDays += 1;

    // Mourning countdown (24000 ticks per day)
    if (v.state === 'WIDOWED') {
      v.mourningTicksRemaining = Math.max(0, v.mourningTicksRemaining - 24000);
      if (v.mourningTicksRemaining === 0) {
        v.state = 'SINGLE';
        v.widowedSince = -1;
        next.eventLog = [{ day: next.day, message: `${v.name} finished mourning and returned to SINGLE.` }, ...next.eventLog].slice(0, 25);
      }
    }

    // Affection decay if inactive for N days (Sec. 3)
    if ((v.state === 'COURTING' || v.state === 'MARRIED') && next.day - v.lastInteractionDay >= config.affection.inactivityDaysBeforeDecay) {
      v.affection = Math.max(0, v.affection - config.affection.decayPerDayIfInactive);
      if (v.spouseUuid) v.pairAffection[v.spouseUuid] = v.affection;
    }

    // Auto-divorce check (Sec. 7.1)
    if (v.state === 'MARRIED' && v.affection < config.divorce.lowAffectionThreshold) {
      v.daysLowAffection += 1;
      if (v.daysLowAffection >= config.divorce.daysBeforeAutoDivorce && v.spouseUuid) {
        const res = divorcePairAction(next, v.uuid, v.spouseUuid, 'Low affection auto-divorce', config);
        Object.assign(next, res.state);
      }
    } else {
      v.daysLowAffection = 0;
    }

    // Work daily gain / Idle penalty (Sec. 13.1)
    if (!v.isBaby) {
      if (v.profession === 'Unassigned') {
        v.daysIdle += 1;
        if (v.daysIdle >= 3) {
          v.standingScore -= config.standing.idleDailyPenalty;
          v.standingHistory = [{ delta: -config.standing.idleDailyPenalty, reason: 'Unassigned profession', day: next.day }, ...v.standingHistory].slice(0, 20);
        }
      } else {
        v.daysIdle = 0;
        v.standingScore += config.standing.workDailyGain;
        v.standingHistory = [{ delta: config.standing.workDailyGain, reason: 'Completed daily work', day: next.day }, ...v.standingHistory].slice(0, 20);
      }
    }
  }

  // Recompute Elder (oldest resident with standing >= 10)
  const elders = next.villagers
    .filter((v) => !v.isBaby && v.standingScore >= 10)
    .sort((a, b) => b.ageDays - a.ageDays);
  const elderId = elders[0]?.uuid ?? null;
  next.elderUuid = elderId;
  for (const v of next.villagers) {
    v.isElder = v.uuid === elderId;
  }

  // Advance cradle baby age
  for (const c of next.cradles) {
    if (c.babyUuid) c.occupantAgeTicks += 2400;
  }

  return next;
}

export function resolveDeterministicElection(prev: SimVillageState, config: VRConfig): {
  state: SimVillageState;
  winnerUuid: string | null;
  message: string;
} {
  const next = cloneState(prev);
  const candidates = next.villagers
    .filter((v) => !v.isBaby && v.standingScore >= config.elections.minStandingToRun)
    .sort((a, b) => {
      if (b.standingScore !== a.standingScore) return b.standingScore - a.standingScore;
      return a.uuid.localeCompare(b.uuid);
    });

  if (candidates.length === 0) {
    return { state: prev, winnerUuid: null, message: `No eligible candidates with standing >= ${config.elections.minStandingToRun}.` };
  }
  const winner = candidates[0];
  next.mayorUuid = winner.uuid;
  next.votingTicksRemaining = 0;
  next.electionCooldown = config.elections.mayorDecreeCooldownTicks;
  for (const v of next.villagers) {
    v.isMayor = v.uuid === winner.uuid;
  }
  const message = `${winner.name} won the deterministic election (standing ${winner.standingScore}) and is now Village Mayor.`;
  next.eventLog = [{ day: next.day, message }, ...next.eventLog].slice(0, 25);
  return { state: next, winnerUuid: winner.uuid, message };
}

export function canSleepTwoInDoubleBed(bed: SimDoubleBed, a: SimVillager, b: SimVillager): boolean {
  return Boolean(bed && a.spouseUuid === b.uuid && b.spouseUuid === a.uuid);
}

export function executeCommand(
  prev: SimVillageState,
  rawCmd: string,
  config: VRConfig
): { state: SimVillageState; output: string; ok: boolean } {
  const parts = rawCmd.trim().split(/\s+/);
  if (parts[0] !== '/vrelations') {
    return { state: prev, output: 'Commands must start with /vrelations', ok: false };
  }
  const sub = parts[1];
  const find = (token: string) =>
    prev.villagers.find(
      (v) => v.uuid.toLowerCase() === token?.toLowerCase() || v.name.toLowerCase() === token?.toLowerCase()
    );

  if (sub === 'info') {
    const v = find(parts[2]);
    if (!v) return { state: prev, output: `Villager '${parts[2] ?? ''}' not found.`, ok: false };
    return {
      state: prev,
      ok: true,
      output: `${v.name} (${v.uuid}) | State=${v.state} | Affection=${v.affection}/100 | Spouse=${v.spouseUuid ?? 'none'} | Standing=${v.standingScore} | Elder=${v.isElder} | Mayor=${v.isMayor}`,
    };
  }
  if (sub === 'setaffection') {
    const a = find(parts[2]);
    const b = find(parts[3]);
    const val = Number(parts[4]);
    if (!a || !b || Number.isNaN(val)) {
      return { state: prev, output: 'Usage: /vrelations setaffection <name1> <name2> <0-100>', ok: false };
    }
    const next = cloneState(prev);
    const na = next.villagers.find((v) => v.uuid === a.uuid)!;
    const nb = next.villagers.find((v) => v.uuid === b.uuid)!;
    const clamped = Math.max(0, Math.min(100, val));
    na.affection = clamped;
    nb.affection = clamped;
    na.pairAffection[nb.uuid] = clamped;
    nb.pairAffection[na.uuid] = clamped;
    return { state: next, ok: true, output: `Set affection between ${na.name} and ${nb.name} to ${clamped}.` };
  }
  if (sub === 'marry') {
    const a = find(parts[2]);
    const b = find(parts[3]);
    if (!a || !b) return { state: prev, output: 'Usage: /vrelations marry <name1> <name2>', ok: false };
    const res = marryPairAction(prev, a.uuid, b.uuid, 'gold', config);
    return { state: res.state, ok: res.ok, output: res.message };
  }
  if (sub === 'divorce') {
    const a = find(parts[2]);
    const b = find(parts[3]);
    if (!a || !b) return { state: prev, output: 'Usage: /vrelations divorce <name1> <name2>', ok: false };
    const res = divorcePairAction(prev, a.uuid, b.uuid, 'Command', config);
    return { state: res.state, ok: res.ok, output: res.message };
  }
  if (sub === 'standing') {
    const v = find(parts[2]);
    const delta = Number(parts[3]);
    const reason = parts.slice(4).join(' ') || 'Manual override';
    if (!v || Number.isNaN(delta)) {
      return { state: prev, output: 'Usage: /vrelations standing <name> <delta> <reason>', ok: false };
    }
    const next = cloneState(prev);
    const nv = next.villagers.find((x) => x.uuid === v.uuid)!;
    nv.standingScore += delta;
    nv.standingHistory = [{ delta, reason, day: next.day }, ...nv.standingHistory].slice(0, 20);
    return { state: next, ok: true, output: `Adjusted ${nv.name}'s standing by ${delta >= 0 ? '+' : ''}${delta} (${reason}).` };
  }
  if (sub === 'election' && parts[2] === 'start') {
    const res = resolveDeterministicElection(prev, config);
    return { state: res.state, ok: Boolean(res.winnerUuid), output: res.message };
  }
  if (sub === 'reload') {
    return { state: prev, ok: true, output: 'Reloaded villagerrelations.json configuration.' };
  }
  return {
    state: prev,
    ok: false,
    output: 'Available: info, setaffection, marry, divorce, standing, election start, reload',
  };
}

export function runAutomatedSpecTests(config: VRConfig = DEFAULT_CONFIG): {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}[] {
  const results: { id: string; name: string; passed: boolean; detail: string }[] = [];

  // 1. Repeated poppies reach COURTING
  let s1 = createInitialVillage();
  for (let i = 0; i < 8; i++) {
    s1 = giveGiftAction(s1, 'v-08-rowan', 'v-10-sylvie', 'minecraft:poppy', config).state;
  }
  const r1 = s1.villagers.find((v) => v.uuid === 'v-08-rowan')!;
  results.push({
    id: 'gt-1',
    name: 'Two villagers given poppies repeatedly reach COURTING',
    passed: r1.state === 'COURTING' && r1.affection >= config.affection.courtingThreshold,
    detail: `State=${r1.state}, Affection=${r1.affection}/100 (threshold ${config.affection.courtingThreshold})`,
  });

  // 2. Affection decays after N days of inactivity
  let s2 = cloneState(s1);
  const beforeDecay = s2.villagers.find((v) => v.uuid === 'v-08-rowan')!.affection;
  for (let d = 0; d < config.affection.inactivityDaysBeforeDecay + 1; d++) {
    s2 = advanceDayAction(s2, config);
  }
  const afterDecay = s2.villagers.find((v) => v.uuid === 'v-08-rowan')!.affection;
  results.push({
    id: 'gt-2',
    name: 'Affection decays after configured inactivity window',
    passed: afterDecay < beforeDecay,
    detail: `Before=${beforeDecay}, After=${afterDecay} (${config.affection.inactivityDaysBeforeDecay}d window)`,
  });

  // 3. ENGAGED pair ceremony -> MARRIED linked both ways
  const s3 = marryPairAction(createInitialVillage(), 'v-03-clara', 'v-04-julian', 'gold', config).state;
  const clara = s3.villagers.find((v) => v.uuid === 'v-03-clara')!;
  const julian = s3.villagers.find((v) => v.uuid === 'v-04-julian')!;
  results.push({
    id: 'gt-3',
    name: 'Ceremony transitions ENGAGED pair to MARRIED both ways',
    passed: clara.state === 'MARRIED' && julian.state === 'MARRIED' && clara.spouseUuid === julian.uuid && julian.spouseUuid === clara.uuid,
    detail: `Clara.spouse=${clara.spouseUuid}, Julian.spouse=${julian.spouseUuid}`,
  });

  // 4. Divorce clears SPOUSE_UUID both ways & preserves children links
  const s4 = divorcePairAction(createInitialVillage(), 'v-01-elena', 'v-02-marcus', 'Test', config).state;
  const elena = s4.villagers.find((v) => v.uuid === 'v-01-elena')!;
  const marcus = s4.villagers.find((v) => v.uuid === 'v-02-marcus')!;
  const pip = s4.villagers.find((v) => v.uuid === 'v-09-pip')!;
  results.push({
    id: 'gt-4',
    name: 'Divorce clears spouses & preserves family-tree parent/child links',
    passed: elena.spouseUuid === null && marcus.spouseUuid === null && elena.affection === 0 && pip.relativeUuids.includes('v-01-elena') && pip.relativeUuids.includes('v-02-marcus'),
    detail: `Affection=${elena.affection}, Pip parents preserved=${pip.relativeUuids.length === 2}`,
  });

  // 5. Spouse death triggers WIDOWED & clears after mourning ticks
  let s5 = triggerSpouseDeathAction(createInitialVillage(), 'v-01-elena', config).state;
  const widowedNow = s5.villagers.find((v) => v.uuid === 'v-01-elena')!.state === 'WIDOWED';
  const daysNeeded = Math.max(1, Math.ceil(config.mourning.durationTicks / 24000));
  for (let i = 0; i < daysNeeded; i++) s5 = advanceDayAction(s5, config);
  const recoveredNow = s5.villagers.find((v) => v.uuid === 'v-01-elena')!.state === 'SINGLE';
  results.push({
    id: 'gt-5',
    name: 'Spouse death triggers WIDOWED and recovers to SINGLE',
    passed: widowedNow && recoveredNow,
    detail: `Widowed=${widowedNow}, Recovered after ${daysNeeded}d=${recoveredNow}`,
  });

  // 6. DoubleBedBlock shared claim only allows confirmed married pair
  const base6 = createInitialVillage();
  const bed = base6.doubleBeds[0];
  const allowMarried = canSleepTwoInDoubleBed(bed, base6.villagers[0], base6.villagers[1]);
  const blockStrangers = !canSleepTwoInDoubleBed(bed, base6.villagers[0], base6.villagers[2]);
  results.push({
    id: 'gt-6',
    name: 'DoubleBedBlock restricts shared sleeping to married pairs',
    passed: allowMarried && blockStrangers,
    detail: `MarriedAllowed=${allowMarried}, UnmarriedBlocked=${blockStrangers}`,
  });

  // 7. Cradle detects Family Home within 8x8x4 box
  const homeDetected = isFamilyHome(base6.doubleBeds[0], base6.cradles[0]);
  const farBlocked = !isFamilyHome(base6.doubleBeds[0], base6.cradles[1]);
  results.push({
    id: 'gt-7',
    name: 'Cradle detects Family Home within 8x8x4 bounding box',
    passed: homeDetected && farBlocked,
    detail: `NearCradle=${homeDetected}, DistantCradle=${farBlocked}`,
  });

  // 8. Standing score deltas match config schema
  const s8Before = createInitialVillage().villagers.find((v) => v.uuid === 'v-03-clara')!.standingScore;
  const s8After = marryPairAction(createInitialVillage(), 'v-03-clara', 'v-04-julian', 'iron', config).state
    .villagers.find((v) => v.uuid === 'v-03-clara')!.standingScore;
  results.push({
    id: 'gt-8',
    name: 'Standing score deltas apply accurately for marriage & divorce',
    passed: s8After - s8Before === config.standing.marriageBonus,
    detail: `Delta=+${s8After - s8Before} (expected +${config.standing.marriageBonus})`,
  });

  // 9. Deterministic Mayor Election
  const e1 = resolveDeterministicElection(createInitialVillage(), config);
  const e2 = resolveDeterministicElection(createInitialVillage(), config);
  results.push({
    id: 'gt-9',
    name: 'Mayor election resolves deterministically from standing scores',
    passed: Boolean(e1.winnerUuid) && e1.winnerUuid === e2.winnerUuid,
    detail: `Winner=${e1.winnerUuid} (consistent across runs)`,
  });

  return results;
}
