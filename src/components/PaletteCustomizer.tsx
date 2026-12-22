import { RotateCcw } from 'lucide-react';
import type { FemaleSkinPalette } from '../types/mod';
import { BIOME_VARIANT_SPECS, buildBiomePalette } from '../utils/biomeVariants';
import { DEFAULT_SKIN_PALETTE, SKIN_PALETTE_PRESETS } from '../utils/skinRecolor';

interface PaletteCustomizerProps {
  palette: FemaleSkinPalette;
  onChange: (next: FemaleSkinPalette) => void;
  compact?: boolean;
}

const HAIR_SWATCHES = [
  { label: 'Blonde', hex: '#edcc87' },
  { label: 'Chestnut', hex: '#6e472b' },
  { label: 'Auburn', hex: '#8f472c' },
  { label: 'Espresso', hex: '#3d281a' },
];

export function PaletteCustomizer({
  palette,
  onChange,
  compact = false,
}: PaletteCustomizerProps) {
  const applyPreset = (id: (typeof SKIN_PALETTE_PRESETS)[number]['id']) => {
    const preset = SKIN_PALETTE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    onChange({
      enabled: preset.enabled,
      presetId: preset.id,
      skinColor: preset.skinColor,
      clothColor: preset.clothColor,
      bootColor: preset.bootColor,
      hairColor: preset.hairColor,
      recolorHair: preset.recolorHair,
    });
  };

  const updateColor = (
    key: 'skinColor' | 'clothColor' | 'bootColor' | 'hairColor',
    value: string,
  ) => {
    onChange({
      ...palette,
      enabled: true,
      presetId: 'custom',
      [key]: value,
      ...(key === 'hairColor' ? { recolorHair: true } : {}),
    });
  };

  const activePreset = SKIN_PALETTE_PRESETS.find((p) => p.id === palette.presetId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
            Female Base Skin &amp; Clothes Palette
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Recolor dress, skin, and boots to match vanilla villagers — applied live to 3D preview, UV downloads, and exported ZIP.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_SKIN_PALETTE })}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3 h-3" /> Reset Vanilla Match
        </button>
      </div>

      {/* Preset row */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Palette presets">
        {SKIN_PALETTE_PRESETS.map((preset) => {
          const active = palette.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-pine-700 text-white border-pine-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <span className="inline-flex items-center -space-x-1" aria-hidden="true">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/80"
                  style={{ backgroundColor: preset.skinColor }}
                />
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/80"
                  style={{ backgroundColor: preset.clothColor }}
                />
              </span>
              {preset.label}
            </button>
          );
        })}
      </div>

      {activePreset && !compact && (
        <p className="text-xs text-slate-500 dark:text-slate-400">{activePreset.description}</p>
      )}

      {/* Preview any of the 7 exported biome robe sheets */}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
          Preview biome sheet:
        </span>
        {BIOME_VARIANT_SPECS.map((biome) => {
          const isMatch =
            palette.enabled &&
            palette.clothColor.toLowerCase() === biome.clothColor.toLowerCase() &&
            palette.skinColor.toLowerCase() === biome.skinColor.toLowerCase();
          return (
            <button
              key={biome.id}
              type="button"
              title={biome.summary}
              onClick={() => onChange(buildBiomePalette(palette, biome))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                isMatch
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-sm border border-black/20"
                style={{ backgroundColor: biome.clothColor }}
                aria-hidden="true"
              />
              {biome.label}
            </button>
          );
        })}
      </div>

      {/* Fine-grained color pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        <ColorField
          id="palette-skin-color"
          label="Skin Tone"
          hint="Vanilla: #bd8b72"
          value={palette.skinColor}
          disabled={!palette.enabled}
          onChange={(v) => updateColor('skinColor', v)}
          onQuickPick={() => updateColor('skinColor', '#bd8b72')}
        />
        <ColorField
          id="palette-cloth-color"
          label="Clothes / Robe"
          hint="Vanilla: #6d4c33"
          value={palette.clothColor}
          disabled={!palette.enabled}
          onChange={(v) => updateColor('clothColor', v)}
          onQuickPick={() => updateColor('clothColor', '#6d4c33')}
        />
        <ColorField
          id="palette-boot-color"
          label="Belt &amp; Boots"
          hint="Vanilla: #3d281a"
          value={palette.bootColor}
          disabled={!palette.enabled}
          onChange={(v) => updateColor('bootColor', v)}
          onQuickPick={() => updateColor('bootColor', '#3d281a')}
        />

        <div className="flex flex-col justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="palette-recolor-hair"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <input
                id="palette-recolor-hair"
                type="checkbox"
                checked={palette.enabled && palette.recolorHair}
                onChange={(e) =>
                  onChange({
                    ...palette,
                    enabled: true,
                    presetId: 'custom',
                    recolorHair: e.target.checked,
                  })
                }
                className="rounded border-slate-300 accent-pine-700 cursor-pointer"
              />
              Recolor Hair
            </label>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {palette.recolorHair ? palette.hairColor : 'Original'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="color"
              aria-label="Hair color picker"
              value={palette.hairColor}
              onChange={(e) => updateColor('hairColor', e.target.value)}
              className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 bg-transparent p-0 cursor-pointer shrink-0"
            />
            <div className="flex items-center gap-1">
              {HAIR_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  title={sw.label}
                  aria-label={`Set hair color to ${sw.label}`}
                  onClick={() => updateColor('hairColor', sw.hex)}
                  className="w-5 h-5 rounded border border-slate-300 dark:border-slate-600 cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ColorFieldProps {
  id: string;
  label: string;
  hint: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onQuickPick: () => void;
}

function ColorField({
  id,
  label,
  hint,
  value,
  disabled,
  onChange,
  onQuickPick,
}: ColorFieldProps) {
  return (
    <div
      className={`flex flex-col justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 ${
        disabled ? 'opacity-65' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-700 dark:text-slate-200">
          {label}
        </label>
        <button
          type="button"
          onClick={onQuickPick}
          className="text-[11px] text-pine-700 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          Match
        </button>
      </div>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 bg-transparent p-0 cursor-pointer shrink-0"
        />
        <div className="min-w-0">
          <div className="font-mono text-xs text-slate-800 dark:text-slate-100 uppercase">
            {value}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{hint}</div>
        </div>
      </div>
    </div>
  );
}
