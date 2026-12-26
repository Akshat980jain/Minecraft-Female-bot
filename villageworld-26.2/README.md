# Village World & Weather (`villageworld`)

Standalone Fabric **26.2** mod combining **Road & Bridge Planner**, **Pet & Barnkeeper Villagers**, and **Dynamic Weather & Seasons Life**.

## Included Blocks, Items & Profession
- **Surveyor's Post** (`villageworld:surveyors_post`) — Right-click to upgrade nearby dirt paths into cobblestone/stone-brick roads, span shallow water with timber bridges, and place Road Lanterns.
- **Road Lantern** (`villageworld:road_lantern`) — Warm glowing village street lamp (light level 15).
- **Directional Signpost** (`villageworld:directional_signpost`) — Decorative wooden village trail signpost.
- **Feed Trough** (`villageworld:feed_trough`) — Job-site workstation that turns an unemployed villager into a **Barnkeeper**!
- **Barnkeeper Villager** — Custom 64×64 straw-hat & leather-apron skin; keeps nearby farm animals calm near the trough and names stray village cats/dogs.
- **Storm Umbrella** (`villageworld:umbrella`) — Right-click during rain/thunderstorms to shelter yourself with a brief weather comfort boost and rain-deflect particles.

## Commands
- `/villageworld roads upgrade` — Upgrades dirt paths around you to stone roads & places street lanterns.
- `/villageworld barnkeeper herd` — Gently guides nearby animals toward the nearest Feed Trough or your position.
- `/villageworld weather status` — Reports current weather, time of day, and active shelter/lantern rules.

## Build
Run `./gradlew build` (Java 25 / Gradle 9.5.0) or push to GitHub to build via `.github/workflows/build.yml`.
