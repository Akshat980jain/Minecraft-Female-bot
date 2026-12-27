# Village Workforce (`villageworkforce`)

Standalone Fabric mod for **Minecraft 26.2** (Java 25, Loom 1.17.1, zero cross-mod dependencies) adding **18 specialist villager professions**, **18 workstations**, **56 procedural pixel PNG textures**, interactive workstation & worker GUIs, and an **8-page Workforce Codex**.

## Guilds Included (18 Specialists)
- **Building, Engineering & Redstone**: Master Miner, Road & Rail Engineer, Landscape Architect, Redstone Machinist, Lumberjack
- **Logistics, Trade & Town Life**: Quartermaster, Shipwright, Master Baker, Town Banker, Postal Carrier
- **Nature, Animals & Healing**: Beekeeper, Fisherman Captain, Herbalist, Master Gardener
- **Defense, Scouting & Lore**: Siege Tinker, Scout Guide, Archivist, Alchemist

## Commands
- `/workforce list` — list loaded specialist count
- `/workforce status` — active stations & village treasury balance
- `/workforce pauseall` / `/workforce resumeall` — pause or resume all stations

## GitHub Actions CI/CD (`.jar` build)
Push this folder to GitHub — `.github/workflows/build.yml` runs `./gradlew build`, compiles the Fabric `.jar` with Java 25, and uploads it as a downloadable workflow artifact.
