# Golem Family & Builders — Design Specification

Standalone Fabric mod for **Minecraft 26.2** (default Fabric Loader `>=0.19.5`, editable in `gradle.properties`).
Kept completely separate from any Villager Gender mod — zero cross-mod dependencies required.

## 1. Textures Bundled
- `src/client/resources/assets/golemfamily/textures/entity/iron_golem/male.png` — Male Iron Golem (128×128 UV)
- `src/client/resources/assets/golemfamily/textures/entity/iron_golem/female.png` — Female Iron Golem (auto-converted vanilla UV with floral crown, ruby eyes, lashes & vines)
- `src/client/resources/assets/golemfamily/textures/entity/iron_golem/baby.png` — Baby Iron Golem (auto-converted 128×128 vanilla UV with bright teal-cyan eyes)

## 2. Known Flaws & Fixes (All 8 Folded Into Generated Code)
| # | Flaw | Fix Adopted |
|---|---|---|
| 1 | "Use My Position" could grab coordinates far beyond Builder reach. | Server-side max distance cap enforced; GUI auto-closes if player walks out of range. |
| 2 | Right-click conflicted between opening GUI and depositing materials. | Right-click always opens the GUI; deposits happen only through the furnace-style GUI slot. |
| 3 | Two Builders could be ordered to build on overlapping footprints. | Location-indexed reservation table rejects overlapping orders at Check Location. |
| 4 | Undefined state when a Builder dies mid-construction. | Partial structure remains as-is, reserved materials drop at death, reservation frees immediately. |
| 5 | No multiplayer ownership lock against hijacking active orders. | Tracks assigned player UUID while active; other players see a read-only view. |
| 6 | Material checklist could display over 100% when over-deposited. | Checklist progress always clamps displayed counts to the required maximum (100% cap). |
| 7 | Rotated N/E/S/W builds could validate against the wrong axis footprint. | Rotation validator always uses axis-swapped bounding boxes for EAST and WEST. |
| 8 | No way to back out of a queued order before starting construction. | Cancel button available before Start; refunds deposited items and releases reservation. |

## 3. Recommended Build Order
1. Shared village resource ledger (iron + builder materials)
2. Blueprint / constructable registry with worker tiers (1 / 3 / 6)
3. Builder villager inventory + furnace-style GUI deposit slot
4. Location validation (rotation-aware footprint, range cap, overlap check)
5. Unified build-order GUI (blueprint → coords → N/E/S/W → check → checklist)
6. Tick-batched Build AI state machine (IDLE / BUILDING / BLOCKED / RETRY / ABANDON)
7. Interruption edge cases (mid-build death, cancel refund, multiplayer lock)
8. End-to-end test with Small Villager House blueprint
9. Add Irrigated Wheat Farm + Golem Nursery Pen blueprints
10. On-demand Golem Village reusing the exact same placement engine
11. Builder Leader & Worker Groups (v2 future addition)

## 4. Planned Future Feature (v2 — Deferred Out of Current Build Scope)
### Builder Leader & Worker Groups
- Separate `Builder Leader` profession with its own job-site block (foreman's desk).
- Player interacts with the Leader only; Leader hosts the unified Build-Order GUI.
- Fixed worker count tiers from `BlueprintRegistry.WorkerTier`: **small = 1**, **medium = 3**, **large = 6**.
- On Start, Leader assigns nearest idle Workers (proceeds slower if fewer are available).
- Bounding box splits into roughly equal zones, one per worker using the existing tick-batched engine.
- Mid-build worker death leaves that worker's zone partial (dynamic reassignment deferred past v2).
