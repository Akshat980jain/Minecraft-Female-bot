import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import {
  loadNormalizedBabyAsset,
  normalizeUploadedBabyPng,
  resolveBabySourceUrl,
} from '../utils/babyTextures';

interface BabySkinCardProps {
  gender: 'male' | 'female';
  title: string;
  exportPath: string;
  customUrl: string | null;
  onChangeUrl: (url: string | null) => void;
}

function BabySkinCard({
  gender,
  title,
  exportPath,
  customUrl,
  onChangeUrl,
}: BabySkinCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sourceDims, setSourceDims] = useState<string>('64×64');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const src = resolveBabySourceUrl(gender, {
      male: gender === 'male' ? customUrl : null,
      female: gender === 'female' ? customUrl : null,
    });
    loadNormalizedBabyAsset(src, 64)
      .then((asset) => {
        if (cancelled) return;
        setPreviewUrl(asset.dataUrl);
        setSourceDims(
          asset.sourceWidth !== 64 || asset.sourceHeight !== 64
            ? `64×64 px · Downscaled from ${asset.sourceWidth}×${asset.sourceHeight}`
            : '64×64 px',
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load baby texture.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [gender, customUrl]);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const normalized = await normalizeUploadedBabyPng(file);
      onChangeUrl(normalized.dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid PNG texture.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = gender === 'male' ? 'male-baby-64x64.png' : 'female-baby-64x64.png';
    link.click();
  };

  return (
    <div
      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
      data-testid={`baby-skin-card-${gender}`}
    >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sourceDims} · {customUrl ? 'Custom Upload' : 'Default'}
            </p>
          </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={inputRef}
            type="file"
            accept="image/png"
            className="hidden"
            data-testid={`baby-upload-input-${gender}`}
            onChange={(e) => {
              const file = e.target.files?.[0];
              void handleUpload(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload PNG
          </button>
          {customUrl && (
            <button
              type="button"
              onClick={() => onChangeUrl(null)}
              title="Reset to default texture"
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
          <button
            type="button"
            disabled={!previewUrl}
            onClick={handleDownload}
            title="Download crisp 64×64 PNG"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
        </div>
        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all">
          {exportPath}
        </p>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#ffffff_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] [background-size:16px_16px] flex items-center justify-center min-h-[210px]">
        {loading && !previewUrl ? (
          <div className="w-40 h-40 rounded bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
        ) : previewUrl ? (
          <img
            src={previewUrl}
            alt={`${title} 64×64 UV sheet`}
            className="w-48 h-48 sm:w-56 sm:h-56 object-contain pixelated block"
          />
        ) : null}
      </div>
    </div>
  );
}

interface BabyVillagerSkinsSectionProps {
  modId: string;
  customBabyMaleUrl: string | null;
  customBabyFemaleUrl: string | null;
  onChangeBabyMaleUrl: (url: string | null) => void;
  onChangeBabyFemaleUrl: (url: string | null) => void;
}

export function BabyVillagerSkinsSection({
  modId,
  customBabyMaleUrl,
  customBabyFemaleUrl,
  onChangeBabyMaleUrl,
  onChangeBabyFemaleUrl,
}: BabyVillagerSkinsSectionProps) {
  return (
    <section className="space-y-3" aria-label="Baby Villager Skins">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Baby Villager Skins (64×64 Tiny Takeover UV)
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
          Applied automatically to all baby villagers (bred, spawned, and natural). Large PNG uploads are nearest-neighbor downscaled to crisp 64×64 pixel art for the mod JAR, 3D Inspector, and Overview Village.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BabySkinCard
          gender="male"
          title="Boy Baby Villager"
          exportPath={`assets/${modId}/textures/entity/villager/male/baby.png`}
          customUrl={customBabyMaleUrl}
          onChangeUrl={onChangeBabyMaleUrl}
        />
        <BabySkinCard
          gender="female"
          title="Girl Baby Villager"
          exportPath={`assets/${modId}/textures/entity/villager/female/baby.png`}
          customUrl={customBabyFemaleUrl}
          onChangeUrl={onChangeBabyFemaleUrl}
        />
      </div>
    </section>
  );
}
