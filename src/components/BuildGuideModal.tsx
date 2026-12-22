import { useEffect, useState } from 'react';
import { Check, Copy, Download, Terminal, X } from 'lucide-react';
import type { ModConfig } from '../types/mod';
import { sanitizeModId } from '../utils/modGenerator';

interface BuildGuideModalProps {
  open: boolean;
  onClose: () => void;
  config: ModConfig;
  onExportZip: () => void;
  isExporting: boolean;
}

type GuideTab = 'github' | 'windows' | 'unix';

function CopyBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-400">
        <span className="font-mono">{label || 'Command'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre">
        {code}
      </pre>
    </div>
  );
}

export function BuildGuideModal({
  open,
  onClose,
  config,
  onExportZip,
  isExporting,
}: BuildGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>('github');
  const modId = sanitizeModId(config.modId);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const testCommands = `/${modId} info\n/${modId} spawn female 10\n/${modId} spawn male 10\n/${modId} set female`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="build-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-medium text-pine-700 dark:text-emerald-400">
              <Terminal className="w-3.5 h-3.5" />
              <span>Playable .JAR Build &amp; Install Guide</span>
            </div>
            <h2
              id="build-guide-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              Turn the Exported ZIP into a Minecraft Mod
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close build guide"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-sm text-slate-700 dark:text-slate-300">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Minecraft loads a compiled <code className="font-mono text-slate-900 dark:text-slate-100">.jar</code> file inside your <code className="font-mono text-slate-900 dark:text-slate-100">mods/</code> folder — not raw <code className="font-mono">.java</code> files. Choose the easiest way to build your <code className="font-mono text-slate-900 dark:text-slate-100">{modId}</code> mod below.
          </p>

          {/* Tabs */}
          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
            {(
              [
                { id: 'github', label: 'GitHub Actions (No Setup)' },
                { id: 'windows', label: 'Windows PowerShell' },
                { id: 'unix', label: 'macOS / Linux' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'github' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  Click <strong>Download Mod</strong> and unzip the archive. It already includes{' '}
                  <code className="font-mono text-pine-700 dark:text-emerald-400">
                    .github/workflows/build.yml
                  </code>
                  .
                </li>
                <li>
                  Create a new GitHub repository and push/upload the extracted folder (ensure the hidden <code className="font-mono">.github</code> folder is uploaded).
                </li>
                <li>
                  Open the repository&apos;s <strong>Actions</strong> tab, select{' '}
                  <strong>Build Fabric Mod (.jar)</strong>, and click <strong>Run workflow</strong>.
                </li>
                <li>
                  When green, download{' '}
                  <code className="font-mono">
                    {modId}-fabric-{config.minecraftVersion}-jars
                  </code>{' '}
                  from <strong>Artifacts</strong> and copy the main <code className="font-mono">.jar</code> (ignore <code className="font-mono">-sources.jar</code>) into your Minecraft <code className="font-mono">mods/</code> folder alongside Fabric Loader {config.fabricLoaderVersion} &amp; Fabric API.
                </li>
              </ol>
              <CopyBlock
                label="Upload via Git (optional)"
                code={`git init\ngit add .\ngit commit -m "Initial ${modId} Fabric ${config.minecraftVersion} mod"\ngit branch -M main\ngit remote add origin https://github.com/YOUR_NAME/${modId}.git\ngit push -u origin main`}
              />
            </div>
          )}

          {tab === 'windows' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  Install <strong>Eclipse Temurin JDK {config.javaTarget}</strong> and verify in PowerShell.
                </li>
                <li>
                  Extract the ZIP, open PowerShell inside the folder (or open in IntelliJ IDEA), and build the <code className="font-mono">.jar</code>.
                </li>
                <li>
                  Copy the generated <code className="font-mono">build\libs\{modId}-1.0.0.jar</code> plus Fabric API into <code className="font-mono">%APPDATA%\.minecraft\mods</code>.
                </li>
              </ol>
              <CopyBlock
                label="PowerShell"
                code={`java -version\n.\\gradlew.bat build`}
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tip: If you only want to test quickly before installing into your main launcher, run <code className="font-mono">.\gradlew.bat runClient</code>.
              </p>
            </div>
          )}

          {tab === 'unix' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  Install <strong>JDK {config.javaTarget}</strong> and confirm <code className="font-mono">java -version</code>.
                </li>
                <li>
                  Run Gradle inside the extracted folder to produce <code className="font-mono">build/libs/{modId}-1.0.0.jar</code>.
                </li>
                <li>
                  Copy the main <code className="font-mono">.jar</code> (not <code className="font-mono">-sources.jar</code>) and Fabric API into <code className="font-mono">~/Library/Application Support/minecraft/mods</code> (macOS) or <code className="font-mono">~/.minecraft/mods</code> (Linux).
                </li>
              </ol>
              <CopyBlock
                label="Terminal"
                code={`java -version\nchmod +x gradlew\n./gradlew build`}
              />
            </div>
          )}

          {config.includeTestCommand && (
            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                In-Game Test Commands (Singleplayer with Cheats / Ops)
              </div>
              <CopyBlock label={`/${modId} commands`} code={testCommands} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Also saved inside ZIP as <code className="font-mono">BUILD_AND_INSTALL.md</code>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={onExportZip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-pine-700 hover:bg-pine-800 disabled:opacity-60 text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? 'Packaging…' : 'Download Mod ZIP'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
