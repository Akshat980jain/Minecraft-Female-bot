export type Direction = 'N' | 'S' | 'E' | 'W';

export type CommandMode = 'solo' | 'group';

export type GameMode = 'survival' | 'creative';

export type BlueprintTier = 'Small' | 'Medium' | 'Large';

export type BuilderState =
  | 'Idle'
  | 'Traveling'
  | 'Building'
  | 'Blocked'
  | 'Retrying'
  | 'Abandoned';

export type MaterialId =
  | 'oak_planks'
  | 'oak_log'
  | 'spruce_planks'
  | 'cobblestone'
  | 'stone_bricks'
  | 'glass_pane'
  | 'oak_door'
  | 'dark_oak_stairs'
  | 'farmland'
  | 'water_bucket'
  | 'wheat_seeds'
  | 'torch'
  | 'hay_block'
  | 'fence'
  | 'iron_bars'
  | 'dirt';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BoundingBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface MaterialMeta {
  id: MaterialId;
  name: string;
  color: string;
  accentColor?: string;
  kind: 'block' | 'trim' | 'liquid' | 'crop' | 'light';
}

export interface MaterialCost {
  material: MaterialId;
  required: number;
}

export interface BlueprintBlock {
  x: number;
  y: number;
  z: number;
  material: MaterialId;
  growthStage?: number;
  hydrated?: boolean;
}

export interface PlacedWorldBlock extends BlueprintBlock {
  placed: boolean;
  zoneIndex: number;
  validated?: boolean;
}

export interface Blueprint {
  id: string;
  displayName: string;
  category: string;
  tier: BlueprintTier;
  width: number;
  length: number;
  height: number;
  frontFacing: Direction;
  description: string;
  isFarm: boolean;
  blocks: BlueprintBlock[];
  materials: MaterialCost[];
}

export interface FarmValidationReport {
  ran: boolean;
  farmlandChecked: number;
  hydratedCount: number;
  repairedHydration: number;
  cropsNormalized: number;
  summary: string;
}

export interface ChecklistRow {
  material: MaterialId;
  name: string;
  required: number;
  depositedRaw: number;
  depositedCapped: number;
  surplus: number;
  satisfied: boolean;
}

export interface LocationValidationResult {
  valid: boolean;
  reason: string | null;
  checkFailed: 'range' | 'footprint' | 'overlap' | null;
  rotatedWidth: number;
  rotatedLength: number;
  box: BoundingBox;
  distanceFromAnchor: number;
}

export interface BuildZone {
  index: number;
  box: BoundingBox;
  color: string;
  assignedWorkerId: string | null;
  assignedWorkerName: string | null;
  workerAlive: boolean;
  blockIndices: number[];
  placedCount: number;
  complete: boolean;
  abandoned: boolean;
}

export interface ReservationEntry {
  orderId: string;
  ownerName: string;
  ownerUuid: string;
  blueprintName: string;
  box: BoundingBox;
  createdAt: number;
  state: 'active' | 'released';
}

export interface ActiveBuildOrder {
  id: string;
  mode: CommandMode;
  gameMode: GameMode;
  ownerUuid: string;
  ownerName: string;
  playerName: string;
  blueprintId: string;
  blueprintName: string;
  tier: BlueprintTier;
  isFarm: boolean;
  origin: Vec3;
  direction: Direction;
  box: BoundingBox;
  zones: BuildZone[];
  blocks: PlacedWorldBlock[];
  recommendedWorkers: number;
  dispatchedWorkers: string[];
  skippedWorkers: Array<{ name: string; reason: string }>;
  status: 'Active' | 'Paused' | 'Complete' | 'Failed';
  reservedMaterials: Partial<Record<MaterialId, number>>;
  farmValidation: FarmValidationReport | null;
  startedAt: number;
  completedAt: number | null;
  tickProgress: number;
}

export interface LeaderEntity {
  uuid: string;
  name: string;
  position: Vec3;
  rotationY: number;
  alive: boolean;
  roster: string[];
  assignedPlayerName: string | null;
  inventory: Partial<Record<MaterialId, number>>;
  reservedPool: Partial<Record<MaterialId, number>>;
  deskPos: Vec3;
}

export interface BuilderEntity {
  uuid: string;
  name: string;
  position: Vec3;
  rotationY: number;
  alive: boolean;
  linkedLeaderId: string | null;
  assignedPlayerName: string | null;
  chunkLoaded: boolean;
  inventory: Partial<Record<MaterialId, number>>;
  reservedPool: Partial<Record<MaterialId, number>>;
  buildState: BuilderState;
  activeOrderId: string | null;
  assignedZoneIndex: number | null;
  targetPos: Vec3 | null;
  blockedTicks: number;
  retryCount: number;
  maxRetries: number;
  homePos: Vec3;
  busyLabel: string | null;
}

export interface DroppedItemStack {
  id: string;
  material: MaterialId;
  count: number;
  position: Vec3;
  reason: string;
  createdAt: number;
}

export interface SimLogEntry {
  id: string;
  timestamp: string;
  kind: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export interface SimulationState {
  leaders: LeaderEntity[];
  builders: BuilderEntity[];
  activeOrders: ActiveBuildOrder[];
  completedOrders: ActiveBuildOrder[];
  reservations: ReservationEntry[];
  droppedItems: DroppedItemStack[];
  logs: SimLogEntry[];
  hasCompletedSoloBuild: boolean;
  selectedLeaderId: string;
  selectedBuilderId: string;
  activePlayerName: string;
  playerPosition: Vec3;
  tick: number;
}
