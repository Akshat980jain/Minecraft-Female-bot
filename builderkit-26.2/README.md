# Builder's Field Kit (`builderkit`)

Standalone Fabric **26.2** building-assistant mod combining precision measuring guides, chalk markers, surface weathering brushes, and cave lighting tools.

## Included Tools & Blocks
- **Symmetry Wand** (`builderkit:symmetry_wand`) — Cycles `Off → Mirror X → Mirror Z → Mirror XZ → Circle` and projects glowing cyan guide lines around the anchor block.
- **Tape Measure** (`builderkit:tape_measure`) — Right-click Point A then Point B to print exact `ΔX / ΔY / ΔZ`, Manhattan, and diagonal block distances (up to 64 blocks). Sneak + right-click places a vertical scaffold ladder column on clear wall faces.
- **Chalk Stick** (`builderkit:chalk_stick`) — Drops glowing cave breadcrumb dots and directional chalk puffs along walls and floors.
- **Marker Post** (`builderkit:marker_post`) — Stamped crate & trail marker block; right-click to cycle stencil labels (`ORE`, `WOOD`, `FOOD`, `TOOLS`, `REDSTONE`, `MISC`).
- **Moss Brush** (`builderkit:moss_brush`) — Cycles `Mossify → Weather & Crack → Scrub Clean` to age or restore cobblestone, stone bricks, walls, and copper within radius 2.
- **Torch Launcher** (`builderkit:torch_launcher`) — Short-range wooden torch-slinger (20-block range) that places torches or wall torches onto ceilings and high cave walls.
- **Lantern Pole** (`builderkit:lantern_pole`) — Stackable streetlamp post; right-click an existing pole with another Lantern Pole to stack up to 8 blocks high with one click.

## Commands
- `/builderkit status` — Shows configured measure cap, brush radius, torch range, and pole stack limit.
- `/builderkit symmetry <off|mirror_x|mirror_z|mirror_xz|circle>` — Sets your active symmetry guide mode.
- `/builderkit brush <mossify|weather|scrub>` — Sets your active Moss Brush mode.

## Build
Run `./gradlew build` (Java 25 / Gradle 9.5.0) or push to GitHub to compile via `.github/workflows/build.yml`.
