import type {
  BuildReservation,
  CardinalDirection,
  GolemBlueprint,
  LocationCheckResult,
  SimulatedGolem,
} from '../types/golemMod';

export function getRotatedFootprint(
  width: number,
  length: number,
  direction: CardinalDirection,
): { rotatedWidth: number; rotatedLength: number } {
  if (direction === 'EAST' || direction === 'WEST') {
    return { rotatedWidth: length, rotatedLength: width };
  }
  return { rotatedWidth: width, rotatedLength: length };
}

export function rectsOverlap(
  a: { minX: number; minZ: number; maxX: number; maxZ: number },
  b: { minX: number; minZ: number; maxX: number; maxZ: number },
): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
}

export function validateBuildLocation(params: {
  blueprint: GolemBlueprint;
  targetX: number;
  targetZ: number;
  builderX: number;
  builderZ: number;
  direction: CardinalDirection;
  maxRange: number;
  reservations: BuildReservation[];
}): LocationCheckResult {
  const { rotatedWidth, rotatedLength } = getRotatedFootprint(
    params.blueprint.width,
    params.blueprint.length,
    params.direction,
  );
  const dx = params.targetX - params.builderX;
  const dz = params.targetZ - params.builderZ;
  const distanceFromBuilder = Math.round(Math.hypot(dx, dz) * 10) / 10;

  const bounds = {
    minX: params.targetX,
    minZ: params.targetZ,
    maxX: params.targetX + rotatedWidth - 1,
    maxZ: params.targetZ + rotatedLength - 1,
  };

  if (distanceFromBuilder > params.maxRange) {
    return {
      valid: false,
      reason: `Out of range (${distanceFromBuilder} blocks > max ${params.maxRange}).`,
      distanceFromBuilder,
      rotatedWidth,
      rotatedLength,
      bounds,
      overlapsWith: null,
    };
  }

  const overlapsWith =
    params.reservations.find((res) => rectsOverlap(bounds, res)) ?? null;

  if (overlapsWith) {
    return {
      valid: false,
      reason: `Overlaps active order "${overlapsWith.blueprintName}" (${overlapsWith.owner}).`,
      distanceFromBuilder,
      rotatedWidth,
      rotatedLength,
      bounds,
      overlapsWith,
    };
  }

  return {
    valid: true,
    reason: `Clear ${rotatedWidth}×${rotatedLength} footprint facing ${params.direction}.`,
    distanceFromBuilder,
    rotatedWidth,
    rotatedLength,
    bounds,
    overlapsWith: null,
  };
}

/**
 * Known Flaw #6 fix: Checklist progress never exceeds 100% / required amount.
 */
export function getCappedChecklistEntry(deposited: number, required: number): {
  shown: number;
  required: number;
  pct: number;
  met: boolean;
} {
  const safeReq = Math.max(1, Math.round(required));
  const safeDep = Math.max(0, Math.round(deposited));
  const shown = Math.min(safeDep, safeReq);
  const pct = Math.min(100, Math.round((shown / safeReq) * 100));
  return { shown, required: safeReq, pct, met: safeDep >= safeReq };
}

export function canStartBuildOrder(params: {
  locationValid: boolean;
  isCreative: boolean;
  checklistAllMet: boolean;
  lockedByOtherPlayer: boolean;
}): boolean {
  if (!params.locationValid || params.lockedByOtherPlayer) return false;
  return params.isCreative || params.checklistAllMet;
}

export function areCloseRelatives(a: SimulatedGolem, b: SimulatedGolem): boolean {
  if (a.id === b.id) return true;
  // Direct parent/child
  if (a.parentAId === b.id || a.parentBId === b.id) return true;
  if (b.parentAId === a.id || b.parentBId === a.id) return true;
  // Share a parent (siblings)
  const parentsA = [a.parentAId, a.parentBId].filter(Boolean);
  const parentsB = [b.parentAId, b.parentBId].filter(Boolean);
  return parentsA.some((p) => parentsB.includes(p));
}

export function canGolemsBreed(params: {
  a: SimulatedGolem;
  b: SimulatedGolem;
  avoidInbreeding: boolean;
  ironCost: number;
  ironInLedger: number;
  useIronEconomy: boolean;
}): { allowed: boolean; reason: string } {
  const { a, b, avoidInbreeding, ironCost, ironInLedger, useIronEconomy } = params;
  if (a.stage !== 'ADULT' || b.stage !== 'ADULT') {
    return { allowed: false, reason: 'Both golems must be adults.' };
  }
  if (a.gender === b.gender) {
    return { allowed: false, reason: 'Offer poppies to one Male and one Female golem.' };
  }
  if (!a.hasPoppy || !b.hasPoppy) {
    return { allowed: false, reason: 'Both golems must be holding a poppy first.' };
  }
  const mother = a.gender === 'FEMALE' ? a : b;
  if (mother.pregnantTicksRemaining > 0) {
    return { allowed: false, reason: `${mother.name} is already pregnant.` };
  }
  if (avoidInbreeding && areCloseRelatives(a, b)) {
    return { allowed: false, reason: 'Blocked: close relatives cannot breed (inbreeding prevention).' };
  }
  if (useIronEconomy && ironInLedger < ironCost) {
    return {
      allowed: false,
      reason: `Need ${ironCost} iron ingots in shared ledger (have ${ironInLedger}).`,
    };
  }
  return { allowed: true, reason: `${mother.name} can begin gestation.` };
}

export function createSeedGolems(): SimulatedGolem[] {
  return [
    {
      id: 'g-1',
      name: 'Bramwell',
      gender: 'MALE',
      stage: 'ADULT',
      familyId: 'Oakridge',
      familyTint: '#7a9e7e',
      mutationTrait: null,
      parentAId: null,
      parentBId: null,
      hasPoppy: false,
      pregnantTicksRemaining: 0,
      ageTicks: 32000,
      maxHealth: 100,
    },
    {
      id: 'g-2',
      name: 'Marigold',
      gender: 'FEMALE',
      stage: 'ADULT',
      familyId: 'Oakridge',
      familyTint: '#d89aa6',
      mutationTrait: 'Blossom Crown',
      parentAId: null,
      parentBId: null,
      hasPoppy: false,
      pregnantTicksRemaining: 0,
      ageTicks: 29000,
      maxHealth: 100,
    },
    {
      id: 'g-3',
      name: 'Pebble',
      gender: 'MALE',
      stage: 'BABY',
      familyId: 'Oakridge',
      familyTint: '#7a9e7e',
      mutationTrait: null,
      parentAId: 'g-1',
      parentBId: 'g-2',
      hasPoppy: false,
      pregnantTicksRemaining: 0,
      ageTicks: 4000,
      maxHealth: 45,
    },
    {
      id: 'g-4',
      name: 'Thorn',
      gender: 'MALE',
      stage: 'ELDER',
      familyId: 'Oakridge',
      familyTint: '#8b8d80',
      mutationTrait: 'Mossy Plate',
      parentAId: null,
      parentBId: null,
      hasPoppy: false,
      pregnantTicksRemaining: 0,
      ageTicks: 118000,
      maxHealth: 80,
    },
  ];
}
