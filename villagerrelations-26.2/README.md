# Villager Relations (`villagerrelations-fabric-26_2`)

Marriage & Relationship System add-on for **Minecraft 26.2** / **Fabric Loader 0.20.1**.

## Compile on GitHub Without Local Setup

You do **not** need Java, Gradle, or a local build environment to produce the `.jar`:

1. Create a new GitHub repository.
2. Upload the contents of this project (including `.github/workflows/build.yml`).
3. Open the **Actions** tab on GitHub. The `Build Mod Jar` workflow automatically runs:
   - **Job 1 (`test`)**: Installs Java 25 (Temurin) + Gradle 9.9.4 and executes `gradle test runGametest`.
   - **Job 2 (`build`)**: Runs `gradle build` and uploads `villagerrelations-jar` as a downloadable artifact.
4. To publish a versioned **GitHub Release**, push a tag such as `v1.0.0`:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

## Included Systems
- Relationship state machine (`SINGLE`, `COURTING`, `ENGAGED`, `MARRIED`, `WIDOWED`) with TrackedData + NBT persistence
- Officiant profession, Altar Stand POI, and 100-tick ceremony task
- Matchmaking nametag overlay icons alongside gender mod symbols
- Courtship gift exchange & shift-right-click affection panel
- Divorce / separation handling with family-tree preservation
- 16-color Double Bed blocks with provisional spouse claiming
- Nursery Cradle with 8x8x4 family home detection
- Wedding Hall blueprint soft-dependency hook (`villagerbuilder`)
- 5-tab Village Registry Board GUI (Directory, Housing Map, Standing Ledger, Elections, Help)
- Village Elder / Mayor status & deterministic elections
- Mourning & Widow behavior with work-speed debuff and recovery
- Full `/vrelations` command suite
- 7-page in-game Guide Book
- 9 automated GameTests matching Specification Sec. 21.1
