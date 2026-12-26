# Village Watch & Hearth (`villagewatch`)

Standalone Fabric **26.2** mod combining **Village Watch & Patrols**, **Tavern & Hearth**, and **Market Notice Board**.

## Included Blocks, Items & Professions
- **Guard Post** (`villagewatch:guard_post`) — Job-site workstation turning an unemployed villager into a **Watch Captain**!
- **Training Dummy** (`villagewatch:training_dummy`) — Sparring post where guards drill at dawn.
- **Hearth Kettle** (`villagewatch:hearth_kettle`) — Job-site workstation turning an unemployed villager into a **Tavern Innkeeper**!
- **Notice Board** (`villagewatch:notice_board`) — Right-click to inspect active guard shifts, bounty postings, and tavern specials.
- **Watch Horn** (`villagewatch:watch_horn`) — Right-click to sound the watch rally chime and alert nearby defenders.
- **Hearth Stew** (`villagewatch:hearth_stew`) — Warm tavern meal granting comfort and regeneration after storms.
- **Custom 64×64 Villager Skins** — `watch_captain.png` (burgundy surcoat & steel helm) and `innkeeper.png` (amber vest & linen apron).

## Commands
- `/villagewatch status` — Reports active patrol radius, hearth warmth duration, and nearby watch/tavern staff.
- `/villagewatch horn` — Sounds the watch horn rally alert around your village.
- `/villagewatch board` — Prints today's guard shift, bounty note, and Hearth Stew special.

## Build
Run `./gradlew build` (Java 25 / Gradle 9.5.0) or push to GitHub to build via `.github/workflows/build.yml`.
