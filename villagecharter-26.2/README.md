# Village Charter & Life (`villagecharter`)

Standalone Fabric **26.2** mod combining **Village Charter & Town Hall**, **Villager Homes & Furniture**, and **Festival & Market Days**.

## Included Blocks & Items
- **Charter Lectern** (`villagecharter:charter_lectern`) — Town Hall centerpiece; right-click to inspect live village tier, population, beds, jobs, and happiness.
- **Village Charter Book** (`villagecharter:charter_book`) — Portable charter summary viewer (opens the Town Hall panel).
- **Border Banner** (`villagecharter:border_banner`) — Marks and pulses your village's claimed territory border.
- **House Signpost** (`villagecharter:house_signpost`) — Labels claimed family doors with household names.
- **Claim Key** (`villagecharter:claim_key`) — Right-click any door to claim or inspect its household link.
- **Oak Table** (`villagecharter:oak_table`) — Cozy village dining/hall table with linen runner.
- **Festival Pole** (`villagecharter:festival_pole`) — Centers scheduled Festival & Market Days with sparkles and dusk fireworks.

## Commands
- `/villagecharter status` — Live population, beds, jobs, tier (Hamlet → Village → Town → City), and border radius.
- `/villagecharter homes` — Lists claimed family doors near you.
- `/villagecharter festival start` — Triggers an instant Festival & Market Day celebration around the nearest Charter Lectern or Festival Pole.
- `/villagecharter borders` — Pulses golden border particles around the active village perimeter.

## Build
Run `./gradlew build` (Java 25 / Gradle 9.5.0) or push to GitHub to build via `.github/workflows/build.yml`.
