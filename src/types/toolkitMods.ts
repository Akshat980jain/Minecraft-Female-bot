export type SymmetryMode = 'off' | 'mirror_x' | 'mirror_z' | 'mirror_xz' | 'circle';
export type MossBrushMode = 'mossify' | 'weather' | 'scrub';
export type StencilLabel = 'ORE' | 'WOOD' | 'FOOD' | 'TOOLS' | 'REDSTONE' | 'MISC';

export interface BuilderKitConfig {
  modId: string;
  modName: string;
  packageName: string;
  modVersion: string;
  minecraftVersion: string;
  targetMcVersion: '26.2';
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  javaTarget: '25';

  // Symmetry Wand & Tape Measure
  enableSymmetryWand: boolean;
  enableTapeMeasure: boolean;
  enableScaffoldLadders: boolean;
  maxMeasureBlocks: number;

  // Chalk, Stamps & Floor Markers
  enableChalkArrows: boolean;
  enableBreadcrumbDots: boolean;
  enableCrateStencils: boolean;

  // Moss Brush & Ivy Shears
  enableMossBrush: boolean;
  enableCopperWeathering: boolean;
  enableScrubClean: boolean;
  brushRadius: number;

  // Torch Launcher & Lantern Pole Kit
  enableTorchLauncher: boolean;
  enableLanternPoles: boolean;
  torchLaunchRange: number;
  maxPoleHeight: number;
}

export const DEFAULT_BUILDER_KIT_CONFIG: BuilderKitConfig = {
  modId: 'builderkit',
  modName: "Builder's Field Kit",
  packageName: 'com.example.builderkit',
  modVersion: '1.0.0',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',

  enableSymmetryWand: true,
  enableTapeMeasure: true,
  enableScaffoldLadders: true,
  maxMeasureBlocks: 64,

  enableChalkArrows: true,
  enableBreadcrumbDots: true,
  enableCrateStencils: true,

  enableMossBrush: true,
  enableCopperWeathering: true,
  enableScrubClean: true,
  brushRadius: 2,

  enableTorchLauncher: true,
  enableLanternPoles: true,
  torchLaunchRange: 20,
  maxPoleHeight: 8,
};

export interface TrailKitConfig {
  modId: string;
  modName: 'Trail & Camp Kit';
  packageName: string;
  modVersion: string;
  minecraftVersion: string;
  targetMcVersion: '26.2';
  fabricLoaderVersion: string;
  fabricApiVersion: string;
  loomVersion: string;
  javaTarget: '25';

  // Toolbelt & Quick-Swap Pouch
  enableToolbelt: boolean;
  enableLowDurabilitySwap: boolean;
  lowDurabilityThreshold: number;

  // Timber Saw & Leaf Sweeper
  enableTimberSaw: boolean;
  enableAutoReplant: boolean;
  enableLeafRake: boolean;
  maxLogsPerFell: number;

  // Pocket Satchel & Sorting Chests
  enablePocketSatchel: boolean;
  enableMagnetRing: boolean;
  enableDepositLectern: boolean;
  magnetRadius: number;

  // Campfire Cooking & Picnic Blankets
  enablePicnicBlanket: boolean;
  enableRoastingStick: boolean;
  enableThermosFlask: boolean;
  enableStarryNightBonus: boolean;
}

export const DEFAULT_TRAIL_KIT_CONFIG: TrailKitConfig = {
  modId: 'trailkit',
  modName: 'Trail & Camp Kit',
  packageName: 'com.example.trailkit',
  modVersion: '1.0.0',
  minecraftVersion: '26.2',
  targetMcVersion: '26.2',
  fabricLoaderVersion: '0.19.5',
  fabricApiVersion: '0.161.2+26.2',
  loomVersion: '1.17.1',
  javaTarget: '25',

  enableToolbelt: true,
  enableLowDurabilitySwap: true,
  lowDurabilityThreshold: 5,

  enableTimberSaw: true,
  enableAutoReplant: true,
  enableLeafRake: true,
  maxLogsPerFell: 96,

  enablePocketSatchel: true,
  enableMagnetRing: true,
  enableDepositLectern: true,
  magnetRadius: 6,

  enablePicnicBlanket: true,
  enableRoastingStick: true,
  enableThermosFlask: true,
  enableStarryNightBonus: true,
};

export interface MeasureResult {
  dx: number;
  dy: number;
  dz: number;
  manhattan: number;
  euclidean: number;
  symmetryHint: string;
}

export function computeMeasure(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  mode: SymmetryMode,
): MeasureResult {
  const dx = Math.abs(bx - ax);
  const dy = Math.abs(by - ay);
  const dz = Math.abs(bz - az);
  const manhattan = dx + dy + dz;
  const euclidean = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const symmetryHint =
    mode === 'mirror_x'
      ? `Mirror across X=${ax} (${dx} blocks either side)`
      : mode === 'mirror_z'
        ? `Mirror across Z=${az} (${dz} blocks either side)`
        : mode === 'mirror_xz'
          ? `4-way quadrant symmetry centered at (${ax}, ${az})`
          : mode === 'circle'
            ? `Circle guide radius ${Math.max(1, Math.round(Math.hypot(dx, dz)))} blocks`
            : 'Symmetry guide off — tape measure only';
  return { dx, dy, dz, manhattan, euclidean, symmetryHint };
}

export const MOSS_BRUSH_RECIPES: Record<MossBrushMode, { label: string; swaps: { from: string; to: string }[] }> = {
  mossify: {
    label: 'Mossify',
    swaps: [
      { from: 'Cobblestone', to: 'Mossy Cobblestone' },
      { from: 'Stone Bricks', to: 'Mossy Stone Bricks' },
      { from: 'Stone Brick Wall', to: 'Mossy Stone Brick Wall' },
    ],
  },
  weather: {
    label: 'Weather & Crack',
    swaps: [
      { from: 'Stone Bricks', to: 'Cracked Stone Bricks' },
      { from: 'Copper Block', to: 'Weathered Copper' },
      { from: 'Weathered Copper', to: 'Oxidized Copper' },
    ],
  },
  scrub: {
    label: 'Scrub Clean',
    swaps: [
      { from: 'Mossy Cobblestone', to: 'Cobblestone' },
      { from: 'Cracked / Mossy Bricks', to: 'Stone Bricks' },
      { from: 'Oxidized / Weathered Copper', to: 'Fresh Copper Block' },
    ],
  },
};

export interface ToolbeltSimOutcome {
  swapped: boolean;
  message: string;
}

export function evaluateDurabilitySwap(
  currentRemaining: number,
  threshold: number,
  hasBackupPick: boolean,
): ToolbeltSimOutcome {
  if (currentRemaining > threshold) {
    return { swapped: false, message: `Tool safe (${currentRemaining} uses left).` };
  }
  if (!hasBackupPick) {
    return { swapped: false, message: `Low durability (${currentRemaining} left) — no backup pick in pouch.` };
  }
  return {
    swapped: true,
    message: `Auto-swapped at ${currentRemaining} durability! Damaged tool moved safely into Toolbelt.`,
  };
}
