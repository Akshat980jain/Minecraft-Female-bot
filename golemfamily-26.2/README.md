# Golem Family & Builders (`golemfamily`)

A completely standalone Fabric mod for **Minecraft 26.2** featuring:
- **Male, Female, and Baby Iron Golems** with your 3 custom textures
- **Poppy-based breeding**, pregnancy timer, lineage journal, mourning, parental protection, mutations, inbreeding prevention, elder stage, and advancements
- **On-demand Golem Village** triggered by population threshold (8)
- **Builder Villager** profession with workbench POI, GUI deposit slot, N/E/S/W rotation validation, capped 100% material checklist, farm hydration pass, shared village resource ledger, and interruption-safe death/cancel handling

## How to Breed Iron Golems
1. Ensure you have **one Male** and **one Female** adult Iron Golem within **16 blocks** (naturally spawned & built golems now auto-assign Male/Female deterministically from UUID!).
2. Provide **18 iron ingots** (if iron economy is enabled):
   - **Creative mode** bypasses the cost automatically.
   - **Survival**: Sneak + right-click any golem with iron ingots to deposit into the village ledger, carry 18 iron ingots in your inventory, OR run `/golemfamily ledger add 18`.
3. Right-click **both** the Male and Female golem with a **Poppy** (within 30 seconds of each other).
   - You'll see action-bar feedback confirming acceptance, pairing, any blocking reason (same gender, close relative, low iron), and the gestation countdown.

## Commands
- `/golemfamily info` — Inspect nearest golem's gender, stage, poppy timer, gestation, parents, and village iron ledger
- `/golemfamily spawn <male|female|baby>` — Spawn a golem variant for testing
- `/golemfamily set <male|female|baby|adult|elder>` — Switch the nearest golem's gender or life stage
- `/golemfamily village` — Check population threshold and attempt Golem Village placement
- `/golemfamily ledger` — View village iron count in the shared ledger
- `/golemfamily ledger add <amount>` — Deposit iron ingots into the village ledger

See `DESIGN_SPEC.md`, `BUILD_AND_INSTALL.md`, and `MC26_VERIFICATION.md`.
