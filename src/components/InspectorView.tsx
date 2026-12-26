import { useState } from 'react';
import type { ModConfig, NametagMode, ProfessionOverlay, RenderStrategy } from '../types/mod';
import { PaletteCustomizer } from './PaletteCustomizer';
import { VillagerViewer3D, type VillagerViewMode } from './VillagerViewer3D';

interface InspectorViewProps {
  config: ModConfig;
  onUpdateConfig: (patch: Partial<ModConfig>) => void;
  customTextureUrl: string | null;
  customBabyMaleUrl: string | null;
  customBabyFemaleUrl: string | null;
  darkMode: boolean;
}

const STRATEGIES: { value: RenderStrategy; label: string; hint: string }[] = [
  {
    value: 'vanilla_converted',
    label: 'Classic Villager Body (Recommended)',
    hint: 'Keeps the authentic vanilla VillagerModel silhouette (robe, folded arms, nose) with your converted 64×64 villager UV map — ready to refine in Blockbench.',
  },
  {
    value: 'humanoid',
    label: 'Humanoid Rig (Player Shape)',
    hint: 'Uses FemaleVillagerModel.java so your uploaded player-skin PNG renders pixel-for-pixel without reshaping into a villager.',
  },
  {
    value: 'vanilla_asis',
    label: 'Vanilla As-Is (See Bug)',
    hint: 'Shows what actually happens in-game if you drop the unmodified player-skin PNG onto the vanilla VillagerModel without converting UVs.',
  },
];

const PROFESSIONS: { value: ProfessionOverlay; label: string }[] = [
  { value: 'none', label: 'None (Base)' },
  { value: 'farmer', label: 'Farmer' },
  { value: 'librarian', label: 'Librarian' },
  { value: 'blacksmith', label: 'Blacksmith' },
  { value: 'cleric', label: 'Cleric' },
];

const NAMETAG_MODES: { value: NametagMode; label: string }[] = [
  { value: 'hover', label: 'On Hover' },
  { value: 'always', label: 'Always Visible' },
  { value: 'hidden', label: 'Hidden' },
];

const CAMERAS: { value: 'threeQuarter' | 'front' | 'back' | 'closeup'; label: string }[] = [
  { value: 'threeQuarter', label: '3/4 View' },
  { value: 'front', label: 'Front' },
  { value: 'back', label: 'Back' },
  { value: 'closeup', label: 'Face Close-Up' },
];

const VIEW_MODES: { value: VillagerViewMode; label: string }[] = [
  { value: 'adults', label: 'Adults' },
  { value: 'babies', label: 'Babies' },
  { value: 'family', label: 'Full Family' },
  { value: 'female', label: 'Female Only' },
];

export function InspectorView({
  config,
  onUpdateConfig,
  customTextureUrl,
  customBabyMaleUrl,
  customBabyFemaleUrl,
  darkMode,
}: InspectorViewProps) {
  const [profession, setProfession] = useState<ProfessionOverlay>('none');
  const [viewMode, setViewMode] = useState<VillagerViewMode>('family');
  const [cameraPreset, setCameraPreset] = useState<'threeQuarter' | 'front' | 'back' | 'closeup'>(
    'threeQuarter',
  );

  const activeStrategy = STRATEGIES.find((s) => s.value === config.renderStrategy)!;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            3D Model &amp; Texture Inspector
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Compare your female villager texture against vanilla male villagers, test UV strategies, and check profession overlay layering.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {CAMERAS.map((cam) => (
            <button
              key={cam.value}
              type="button"
              onClick={() => setCameraPreset(cam.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cameraPreset === cam.value
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 3D Viewport */}
      <VillagerViewer3D
        renderStrategy={config.renderStrategy}
        profession={profession}
        nametagMode={config.nametagMode}
        maleSymbol={config.maleSymbol}
        femaleSymbol={config.femaleSymbol}
        viewMode={viewMode}
        customTextureUrl={customTextureUrl}
        customBabyMaleUrl={customBabyMaleUrl}
        customBabyFemaleUrl={customBabyFemaleUrl}
        hideFemaleProfessionOverlays={config.hideFemaleProfessionOverlays}
        skinPalette={config.skinPalette}
        heightClass="h-[440px] sm:h-[500px]"
        cameraPreset={cameraPreset}
        darkMode={darkMode}
      />

      {/* Consolidated Control Strip Below Viewport (Zero Viewport Occlusion) */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Render Strategy Selector */}
          <div className="space-y-2 lg:col-span-2">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Female Model &amp; UV Strategy (updates exported mod code)
            </label>
            <div className="flex flex-wrap gap-2">
              {STRATEGIES.map((st) => (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => onUpdateConfig({ renderStrategy: st.value })}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    config.renderStrategy === st.value
                      ? 'bg-pine-700 text-white border-pine-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{activeStrategy.hint}</p>
          </div>

          {/* Viewport View Mode */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Viewport Comparison
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {VIEW_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => setViewMode(mode.value)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === mode.value
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
          {/* Profession Overlay Test */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Test Vanilla Profession Overlay
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PROFESSIONS.map((prof) => (
                <button
                  key={prof.value}
                  type="button"
                  onClick={() => setProfession(prof.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    profession === prof.value
                      ? 'bg-pine-700 text-white border-pine-700'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {prof.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 pt-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={config.hideFemaleProfessionOverlays}
                onChange={(e) =>
                  onUpdateConfig({ hideFemaleProfessionOverlays: e.target.checked })
                }
                className="rounded border-slate-300 accent-pine-700 cursor-pointer"
              />
              <span>Hide vanilla profession overlays on females (updates VillagerProfessionLayerMixin)</span>
            </label>
          </div>

          {/* Nametag Display Test */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Nametag Visibility (Step 7)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {NAMETAG_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => onUpdateConfig({ nametagMode: mode.value })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    config.nametagMode === mode.value
                      ? 'bg-pine-700 text-white border-pine-700'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing <span className="font-mono">{config.maleSymbol}</span> for males and{' '}
              <span className="font-mono">{config.femaleSymbol}</span> for females. Change symbols inside Code &amp; Mixins.
            </p>
          </div>
        </div>

        {/* Live Female Base Color Customizer */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
          <PaletteCustomizer
            palette={config.skinPalette}
            onChange={(skinPalette) => onUpdateConfig({ skinPalette })}
          />
        </div>
      </div>
    </div>
  );
}
