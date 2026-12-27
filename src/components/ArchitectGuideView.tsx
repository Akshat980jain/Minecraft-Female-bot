import { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { MONUMENT_BLUEPRINTS } from '../types/grandArchitect';
import { ArchitectCodex3D } from './ArchitectCodex3D';

interface ArchitectGuideViewProps {
  onOpenIn3D: (monumentId: string) => void;
}

const CODEX_PAGES = [
  'Contents & Quick Start',
  'Workstations & Recipes',
  'Scroll & Codex Recipes',
  'Grand Architect & Masons',
  '4-Phase Construction',
  'Auto Site Prep & Pad',
  'Scaffolding, Cranes & Flags',
  'Pause, Resume & Repair',
  '11-Monument Catalog',
  'Custom JSON & Commands',
] as const;

function RecipeGrid({ title, cells, result }: { title: string; cells: string[]; result: string }) {
  return (
    <div className="rounded-xl border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#1F3F5B] dark:text-[#DFB252]">{title}</span>
        <span className="text-[11px] font-mono text-[#5e5649] dark:text-[#b4c2d0]">→ {result}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 w-fit">
        {cells.map((cell, idx) => (
          <div
            key={`${title}-${idx}`}
            className="w-16 h-11 rounded-md border border-[#c8bfb0] dark:border-[#3c4b60] bg-[#ece6da] dark:bg-[#233042] flex items-center justify-center text-center px-1 text-[10px] font-medium text-[#2c261e] dark:text-[#e6ecf2]"
          >
            {cell || '—'}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArchitectGuideView({ onOpenIn3D }: ArchitectGuideViewProps) {
  const [page, setPage] = useState<number>(0);
  const [bookOpen, setBookOpen] = useState<boolean>(true);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left column: 3D tome + chapter list */}
      <div className="lg:col-span-4 space-y-4">
        <ArchitectCodex3D
          open={bookOpen}
          pageTitle={CODEX_PAGES[page]}
          pageNumber={page + 1}
          totalPages={CODEX_PAGES.length}
          onToggleOpen={() => setBookOpen((v) => !v)}
        />
        <nav
          aria-label="Guide Book Pages"
          className="rounded-2xl border border-morning-border dark:border-dusk-border bg-morning-surface dark:bg-dusk-surface p-3 space-y-1"
        >
          <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-[#1F3F5B] dark:text-[#DFB252]">
            <BookOpen className="w-3.5 h-3.5" />
            10-Page Codex Chapters
          </div>
          {CODEX_PAGES.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setPage(idx);
                setBookOpen(true);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                page === idx
                  ? 'bg-[#1F3F5B] text-[#F4F1EA]'
                  : 'text-morning-sub dark:text-dusk-sub hover:bg-morning-muted dark:hover:bg-dusk-muted hover:text-morning-ink dark:hover:text-dusk-ink'
              }`}
            >
              <span className="truncate">{idx + 1}. {label}</span>
              <span className="font-mono text-[10px] opacity-80">p.{idx + 1}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Right column: Open-book parchment spread */}
      <div className="lg:col-span-8 rounded-2xl border-2 border-[#1F3F5B] dark:border-[#DFB252]/70 bg-[#f4f1ea] dark:bg-[#141d28] overflow-hidden flex flex-col justify-between">
        <div>
          <div className="bg-[#1F3F5B] px-5 py-3 flex items-center justify-between border-b-2 border-[#DFB252]">
            <h3 className="text-sm font-bold text-[#F4F1EA]">
              {page + 1}. {CODEX_PAGES[page]}
            </h3>
            <span className="text-xs font-mono text-[#DFB252]">
              Page {page + 1} / {CODEX_PAGES.length}
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-4 text-sm text-[#2c261e] dark:text-[#e7edf3]">
            {page === 0 && (
              <div className="space-y-4">
                <p className="leading-relaxed">
                  <strong>Grand Architect</strong> is a standalone Minecraft 26.2 Fabric mod for building
                  megastructures with phased Mason villager crews, linked Supply Depot chests, and custom JSON blueprints.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CODEX_PAGES.slice(1).map((title, i) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => setPage(i + 1)}
                      className="text-left rounded-lg border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1b2635] px-3 py-2 text-xs font-semibold text-[#1F3F5B] dark:text-[#DFB252] hover:border-[#1F3F5B] cursor-pointer"
                    >
                      {i + 2}. {title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {page === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <RecipeGrid
                  title="Drafting Table"
                  result="1× Table"
                  cells={['Paper', 'Ink Sac', 'Feather', 'Oak Planks', 'Crafting Table', 'Oak Planks', 'Oak Planks', 'Chest', 'Oak Planks']}
                />
                <RecipeGrid
                  title="Supply Depot"
                  result="1× Depot"
                  cells={['Iron Nugget', 'Any Log', 'Iron Nugget', 'Any Log', 'Chest', 'Any Log', 'Iron Nugget', 'Iron Nugget', 'Iron Nugget']}
                />
                <p className="md:col-span-2 text-xs leading-relaxed text-[#5e5649] dark:text-[#b4c2d0]">
                  Right-click a <strong>Drafting Table</strong> to open the Architect Command Panel. Place
                  <strong> Supply Depot</strong> blocks (or vanilla chests) within 24 blocks so crews automatically scan and pull required phase blocks.
                </p>
              </div>
            )}

            {page === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <RecipeGrid
                  title="Blueprint Scroll"
                  result="2× Scroll"
                  cells={['Paper', 'Blue Dye', '', '', '', '', '', '', '']}
                />
                <RecipeGrid
                  title="Architect's Codex"
                  result="1× Codex"
                  cells={['', 'Blueprint Scroll', '', 'Paper', 'Book', 'Ink Sac', '', 'Gold Nugget', '']}
                />
                <p className="md:col-span-2 text-xs leading-relaxed text-[#5e5649] dark:text-[#b4c2d0]">
                  Use the <strong>Blueprint Scroll</strong> to inspect how many monuments and custom JSON schematics are loaded. Right-click the <strong>Architect's Codex</strong> anytime to reopen this 10-page manual in-game.
                </p>
              </div>
            )}

            {page === 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-4 space-y-2">
                  <h4 className="font-bold text-[#1F3F5B] dark:text-[#DFB252]">Grand Architect</h4>
                  <p className="text-xs leading-relaxed">
                    Claims the Drafting Table workstation. Coordinates blueprint placement, origin coordinates, rotation, and phase transitions.
                  </p>
                </div>
                <div className="rounded-xl border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-4 space-y-2">
                  <h4 className="font-bold text-[#1F3F5B] dark:text-[#DFB252]">Architect Mason</h4>
                  <p className="text-xs leading-relaxed">
                    Recruited from unemployed villagers within 20 blocks (up to 16 per project). Split automatically across 4 build sectors. Right-click any Mason to open the Status Panel to pause, resume, or recall them.
                  </p>
                </div>
              </div>
            )}

            {page === 4 && (
              <ol className="space-y-2.5 text-xs leading-relaxed">
                {[
                  ['Phase 1 — Foundation & Plinth', 'Clears the build box, levels foundation pads, and places plinth footings first.'],
                  ['Phase 2 — Structure & Walls', 'Raises ashlar walls, corner towers, timber framing, arches, and piers.'],
                  ['Phase 3 — Roofing & Vaults', 'Constructs battlements, gabled roofs, vaulted cathedral naves, and domes.'],
                  ['Phase 4 — Finishing & Lighting', 'Installs pews, shelves, braziers, lanterns, fountains, and trim details.'],
                ].map(([h, body]) => (
                  <li key={h} className="rounded-lg border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-3">
                    <div className="font-bold text-[#1F3F5B] dark:text-[#DFB252]">{h}</div>
                    <div className="text-[#5e5649] dark:text-[#b4c2d0] mt-0.5">{body}</div>
                  </li>
                ))}
              </ol>
            )}

            {page === 5 && (
              <div className="space-y-3 text-xs leading-relaxed">
                <p>
                  Run <strong>Prep Site</strong> from the Drafting Table (or <code className="font-mono">/architect prep</code>) before starting Phase 1 to prepare rough terrain automatically.
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-[#5e5649] dark:text-[#b4c2d0]">
                  <li>Clears soft clutter (grass, tall grass, ferns, flowers, snow layers, and leaves) inside the rotated footprint.</li>
                  <li>Fills shallow dips beneath Y=0 with cobblestone so corner towers and piers never float over air.</li>
                  <li>Keeps players' solid blocks safe outside the prepared footprint.</li>
                </ul>
              </div>
            )}

            {page === 6 && (
              <div className="space-y-3 text-xs leading-relaxed">
                <div className="rounded-lg border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-3.5">
                  <strong className="text-[#1F3F5B] dark:text-[#DFB252]">Site Anchor Flags & Boundary Markers:</strong>{' '}
                  Four gold-capped oak fence corner stakes with blue banners frame your rotated blueprint footprint immediately when site prep or Phase 1 begins.
                </div>
                <div className="rounded-lg border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-3.5">
                  <strong className="text-[#1F3F5B] dark:text-[#DFB252]">Scaffolding & Timber Cranes:</strong>{' '}
                  While a monument is actively under construction (Phases 1–3), Masons erect scaffolding stacks and a timber jib crane with hanging chain. All temporary props clean up automatically when Phase 4 completes or the project resets.
                </div>
              </div>
            )}

            {page === 7 && (
              <div className="space-y-3 text-xs leading-relaxed">
                <p>
                  Large builds stay safe from interruptions, Creeper blasts, or accidental mining thanks to three dedicated recovery controls:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-[#5e5649] dark:text-[#b4c2d0]">
                  <li><strong>Pause</strong> (<code className="font-mono">/architect pause</code>): Halts placement immediately while preserving phase progress and op cursor.</li>
                  <li><strong>Resume</strong> (<code className="font-mono">/architect resume</code>): Picks up seamlessly at the exact next block in the active phase.</li>
                  <li><strong>Repair</strong> (<code className="font-mono">/architect repair</code>): Scans all completed phases for missing or mismatched blocks, queues them into the repair list, and restores them from linked Supply Depot chests.</li>
                </ul>
              </div>
            )}

            {page === 8 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#c8bfb0] dark:border-[#334154] text-left text-[#1F3F5B] dark:text-[#DFB252]">
                      <th className="py-1.5 pr-2">Monument</th>
                      <th className="py-1.5 pr-2">Category</th>
                      <th className="py-1.5 pr-2">Size (W×L×H)</th>
                      <th className="py-1.5 text-right">Preview</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MONUMENT_BLUEPRINTS.map((bp) => (
                      <tr key={bp.id} className="border-b border-[#e2dacb] dark:border-[#243244]">
                        <td className="py-1.5 pr-2 font-semibold">{bp.name}</td>
                        <td className="py-1.5 pr-2 capitalize text-[#5e5649] dark:text-[#b4c2d0]">{bp.category}</td>
                        <td className="py-1.5 pr-2 font-mono">{bp.width}×{bp.length}×{bp.height}</td>
                        <td className="py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenIn3D(bp.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1F3F5B] text-white text-[10px] font-semibold hover:bg-[#163047] cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            3D
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {page === 9 && (
              <div className="space-y-3 text-xs leading-relaxed">
                <p>
                  Drop validated <code className="font-mono">.json</code> schematics inside{' '}
                  <code className="font-mono">config/grandarchitect/blueprints/</code>, or share compact{' '}
                  <code className="font-mono">GA1:</code> codes from the Studio <strong>Custom Blueprints</strong> tab.
                </p>
                <div className="rounded-lg border border-[#d6ccba] dark:border-[#334154] bg-[#fbf9f4] dark:bg-[#1a2432] p-3.5 font-mono space-y-1">
                  <div>/architect list — show loaded monuments</div>
                  <div>/architect reload — reload custom JSON folder</div>
                  <div>/architect prep — clear terrain & fill foundation pad</div>
                  <div>/architect shopping — print current phase material list</div>
                  <div>/architect pause — pause active project</div>
                  <div>/architect resume — resume paused project</div>
                  <div>/architect repair — queue damaged or missing blocks</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Book footer nav */}
        <div className="px-5 py-3 border-t border-[#d6ccba] dark:border-[#334154] bg-[#ede8dd] dark:bg-[#192330] flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#1F3F5B] text-[#1F3F5B] dark:text-[#DFB252] dark:border-[#DFB252] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>
          <span className="text-[11px] font-mono text-[#5e5649] dark:text-[#b4c2d0]">
            {page + 1} / {CODEX_PAGES.length}
          </span>
          <button
            type="button"
            disabled={page === CODEX_PAGES.length - 1}
            onClick={() => setPage((p) => Math.min(CODEX_PAGES.length - 1, p + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1F3F5B] text-[#F4F1EA] disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
