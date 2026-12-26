# Trail & Camp Kit (`trailkit`)

Standalone Fabric **26.2** survival QoL & camp mod featuring toolbelt safety swaps, tree felling & leaf sweeping, magnet quick-stash sorting, and cozy campfire picnics.

## Included Tools & Blocks
- **Toolbelt Pouch** (`trailkit:toolbelt`) — Right-click to swap between carried tools; automatically swaps out a pickaxe at ≤ 5 durability when a healthier backup pickaxe sits in your pouch.
- **Timber Saw** (`trailkit:timber_saw`) — Right-click any log block to fell connected trunk logs bottom-up (up to 96 blocks) and automatically replant a matching sapling.
- **Bamboo Leaf Rake** (`trailkit:leaf_rake`) — Sweeps loose saplings, sticks, seeds, and leaf drops right to your feet.
- **Pocket Satchel** (`trailkit:pocket_satchel`) — Toggleable magnet ring pulling loose drops within 6 blocks.
- **Deposit Lectern** (`trailkit:deposit_lectern`) — Right-click to quick-stash matching inventory stacks into nearby chests or barrels within 6 blocks.
- **Picnic Blanket** (`trailkit:picnic_blanket`) — Plaid campfire blanket granting cozy comfort (extra regeneration under starry night skies!).
- **Roasting Stick** (`trailkit:roasting_stick`) — Toast marshmallows over a nearby campfire for a warm snack boost.
- **Thermos Flask** (`trailkit:thermos_flask`) — Sip warm trail cocoa for steady comfort and energy.

## Commands
- `/trailkit status` — Shows low-durability swap threshold, max tree logs, and magnet radius.
- `/trailkit stash` — Runs quick-stash into nearby chests/barrels around you.
- `/trailkit magnet` — Toggles your Pocket Satchel magnet ring.

## Build
Run `./gradlew build` (Java 25 / Gradle 9.5.0) or push to GitHub to compile via `.github/workflows/build.yml`.
