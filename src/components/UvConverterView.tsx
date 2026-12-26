import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import type { ModConfig, UvAnalysisResult } from '../types/mod';
import {
  analyzeTextureUv,
  buildConversionMappingSummary,
  PLAYER_UV_REGIONS,
  VILLAGER_UV_REGIONS,
} from '../utils/uvAnalyzer';
import {
  createBlockbenchVillagerGuideCanvas,
  createConvertedVillagerDataUrl,
  extractRgbaFromImage,
  loadImageFromUrl,
} from '../utils/proceduralTextures';
import { FEMALE_BASE_TEXTURE_URL } from '../utils/planData';
import { PaletteCustomizer } from './PaletteCustomizer';
import { BabyVillagerSkinsSection } from './BabyVillagerSkinsSection';

interface UvConverterViewProps {
  config: ModConfig;
  onUpdateConfig: (patch: Partial<ModConfig>) => void;
  customTextureUrl: string | null;
  onCustomTextureChange: (url: string | null) => void;
  customBabyMaleUrl: string | null;
  customBabyFemaleUrl: string | null;
  onCustomBabyMaleChange: (url: string | null) => void;
  onCustomBabyFemaleChange: (url: string | null) => void;
}

export function UvConverterView({
  config,
  onUpdateConfig,
  customTextureUrl,
  onCustomTextureChange,
  customBabyMaleUrl,
  customBabyFemaleUrl,
  onCustomBabyMaleChange,
  onCustomBabyFemaleChange,
}: UvConverterViewProps) {
  const [overlayMode, setOverlayMode] = useState<'player' | 'villager' | 'none'>('player');
  const [analysis, setAnalysis] = useState<UvAnalysisResult | null>(null);
  const [convertedUrl, setConvertedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const srcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sourceUrl = customTextureUrl || FEMALE_BASE_TEXTURE_URL;

  useEffect(() => {
    let cancelled = false;

    async function inspect() {
      try {
        setLoading(true);
        setError(null);
        const img = await loadImageFromUrl(sourceUrl);
        if (cancelled) return;

        const { rgba, width, height } = extractRgbaFromImage(img);
        const result = analyzeTextureUv(rgba, width, height);
        setAnalysis(result);

        const { dataUrl, canvas: convertedCanvas, recoloredSourceCanvas } =
          createConvertedVillagerDataUrl(rgba, width, height, config.skinPalette);
        setConvertedUrl(dataUrl);

        // Draw crisp magnified preview of source texture (512x512)
        if (srcCanvasRef.current) {
          const sctx = srcCanvasRef.current.getContext('2d')!;
          sctx.clearRect(0, 0, 512, 512);
          sctx.imageSmoothingEnabled = false;
          sctx.drawImage(config.skinPalette.enabled ? recoloredSourceCanvas : img, 0, 0, 512, 512);

          const shortLabel = (r: (typeof PLAYER_UV_REGIONS)[number]) =>
            r.label.replace(/\s*\(.*\)/, '').replace('Right ', 'R ').replace('Left ', 'L ').replace(' Layer', '');

          const scale = 8; // 64 -> 512
          if (overlayMode !== 'none') {
            const regions = overlayMode === 'player' ? PLAYER_UV_REGIONS : VILLAGER_UV_REGIONS;
            sctx.lineWidth = 2;
            sctx.font = '600 11px "JetBrains Mono", monospace';
            for (const r of regions) {
              sctx.strokeStyle = overlayMode === 'player' ? '#15803d' : '#dc2626';
              sctx.fillStyle =
                overlayMode === 'player' ? 'rgba(21,128,61,0.10)' : 'rgba(220,38,38,0.12)';
              sctx.fillRect(r.x * scale, r.y * scale, r.w * scale, r.h * scale);
              sctx.strokeRect(r.x * scale + 1, r.y * scale + 1, r.w * scale - 2, r.h * scale - 2);
              const label = shortLabel(r);
              sctx.fillStyle = overlayMode === 'player' ? '#14532d' : '#991b1b';
              sctx.fillText(label, r.x * scale + 4, r.y * scale + 13);
            }
          }
        }

        // Draw crisp magnified preview of converted Villager-UV texture (512x512)
        if (dstCanvasRef.current) {
          const dctx = dstCanvasRef.current.getContext('2d')!;
          dctx.clearRect(0, 0, 512, 512);
          dctx.imageSmoothingEnabled = false;
          dctx.drawImage(convertedCanvas, 0, 0, 512, 512);

          if (overlayMode === 'villager') {
            const scale = 8;
            dctx.lineWidth = 2;
            dctx.font = '600 11px "JetBrains Mono", monospace';
            for (const r of VILLAGER_UV_REGIONS) {
              dctx.strokeStyle = '#15803d';
              dctx.strokeRect(r.x * scale + 1, r.y * scale + 1, r.w * scale - 2, r.h * scale - 2);
              dctx.fillStyle = '#14532d';
              dctx.fillText(
                r.label.replace(/\s*\(.*\)/, '').replace(' / Rim', ''),
                r.x * scale + 4,
                r.y * scale + 13,
              );
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to decode PNG texture.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    inspect();

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, overlayMode, config.skinPalette]);

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/png')) {
      setError('Please upload a PNG image (64×64 pixels recommended).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onCustomTextureChange(reader.result);
      }
    };
    reader.onerror = () => setError('Could not read uploaded PNG file.');
    reader.readAsDataURL(file);
  };

  const downloadConverted = () => {
    if (!convertedUrl) return;
    const link = document.createElement('a');
    link.href = convertedUrl;
    link.download = 'base-villager-uv-64x64.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadBlockbenchGuide = () => {
    const guideCanvas = createBlockbenchVillagerGuideCanvas();
    const url = guideCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = 'villager-uv-guide-64x64.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const mappingRows = buildConversionMappingSummary();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            UV Diagnostics &amp; Converter
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Pixel-level verification of your 64×64 texture sheet and automatic conversion from Player Skin UVs to vanilla Villager UVs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png"
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Upload PNG
          </button>
          {customTextureUrl && (
            <button
              type="button"
              onClick={() => onCustomTextureChange(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Original
            </button>
          )}
        </div>
      </div>

      {/* Diagnostic Summary Banner */}
      {error ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      ) : analysis ? (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {analysis.width}×{analysis.height} px ·{' '}
              <span className="font-mono tabular-nums">{analysis.totalOpaquePixels}</span> opaque pixels ·{' '}
              {analysis.hasBakedClothing ? 'Baked clothing detected' : 'Minimal torso variation'}
            </div>
            <div
              className={`text-base font-semibold ${
                analysis.detectedLayout === 'player-skin-64x64'
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-pine-700 dark:text-emerald-400'
              }`}
              data-testid="uv-detected-layout"
            >
              {analysis.confidenceLabel}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
              {analysis.summary}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={downloadConverted}
              disabled={!convertedUrl}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-pine-700 hover:bg-pine-800 disabled:opacity-50 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download Converted PNG
            </button>
            <button
              type="button"
              onClick={downloadBlockbenchGuide}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Blockbench UV Guide
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateConfig({
                  renderStrategy:
                    config.renderStrategy === 'vanilla_converted'
                      ? 'humanoid'
                      : 'vanilla_converted',
                })
              }
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {config.renderStrategy === 'vanilla_converted'
                ? 'Active in Export ✓'
                : 'Use Converted in Export'}
            </button>
          </div>
        </div>
      ) : loading ? (
        <div className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
      ) : null}

      {/* Female Base Skin & Clothes Color Customizer */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <PaletteCustomizer
          palette={config.skinPalette}
          onChange={(skinPalette) => onUpdateConfig({ skinPalette })}
          compact={true}
        />
      </div>

      {/* UV Overlay Toggle & Side-by-Side 512px Sheets */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
            UV Wireframe Overlay:
          </span>
          {(
            [
              { id: 'player', label: 'Player Skin UV' },
              { id: 'villager', label: 'Vanilla Villager UV' },
              { id: 'none', label: 'None (Raw Pixels)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setOverlayMode(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                overlayMode === opt.id
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {config.skinPalette.enabled
                  ? 'Recolored Source Sheet (64×64)'
                  : 'Original Source Sheet (64×64)'}
              </span>
              <span>
                {config.skinPalette.enabled
                  ? 'Vanilla palette applied'
                  : customTextureUrl
                    ? 'Uploaded file'
                    : 'Female-Base-img_7d7eb709.png'}
              </span>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#ffffff_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] [background-size:20px_20px]">
              <canvas
                ref={srcCanvasRef}
                width={512}
                height={512}
                className="w-full h-auto pixelated block"
                data-testid="uv-source-canvas"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Auto-Converted Villager Sheet (64×64)
              </span>
              <span>Remapped for vanilla VillagerModel</span>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#ffffff_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] [background-size:20px_20px]">
              <canvas
                ref={dstCanvasRef}
                width={512}
                height={512}
                className="w-full h-auto pixelated block"
                data-testid="uv-converted-canvas"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Boy & Girl Baby Villager 64×64 Skin Upload / Swap Controls */}
      <BabyVillagerSkinsSection
        modId={config.modId || 'villagergender'}
        customBabyMaleUrl={customBabyMaleUrl}
        customBabyFemaleUrl={customBabyFemaleUrl}
        onChangeBabyMaleUrl={onCustomBabyMaleChange}
        onChangeBabyFemaleUrl={onCustomBabyFemaleChange}
      />

      {/* Pixel Coverage Telemetry Table */}
      {analysis && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Region Pixel Coverage Audit
          </h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">Expected Layout</th>
                  <th className="py-2.5 px-4">Region</th>
                  <th className="py-2.5 px-4">Bounds (x,y,w,h)</th>
                  <th className="py-2.5 px-4 text-right">Opaque Pixels</th>
                  <th className="py-2.5 px-4 text-right">Coverage</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {analysis.regions.map((r) => (
                  <tr
                    key={r.key}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2 px-4 text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {r.layout}
                    </td>
                    <td className="py-2 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {r.label}
                    </td>
                    <td className="py-2 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                      ({r.x}, {r.y}, {r.w}, {r.h})
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {r.opaquePixels} / {r.totalPixels}
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {r.coveragePct.toFixed(1)}%
                    </td>
                    <td
                      className={`py-2 px-4 text-right text-xs font-medium ${
                        r.status === 'populated'
                          ? 'text-pine-700 dark:text-emerald-400'
                          : r.status === 'empty'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {r.status === 'populated'
                        ? 'Populated'
                        : r.status === 'empty'
                          ? 'Empty'
                          : 'Partial'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Conversion Mapping Reference */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Player → Villager UV Remap Rules
        </h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">Player Source Region</th>
                <th className="py-2.5 px-4">Villager Destination Region</th>
                <th className="py-2.5 px-4">Transform</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {mappingRows.map((row) => (
                <tr key={row.source}>
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                    {row.source}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-pine-700 dark:text-emerald-400">
                    {row.dest}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                    {row.method}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
