# Minecraft-Female-bot — 11 Separate Fabric Mods

This repository hosts **11 completely independent Fabric mod projects** side by side with **zero shared code and zero cross-mod dependencies**, plus automated GitHub Actions builds that ensure every Gradle wrapper is ready and ship all 11 playable `.jar` files to **Actions Artifacts** and **GitHub Releases**.

## Repository Projects
- **`villagergender-26.2/`** — **Villager Gender** (`villagergender`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `villagergender-1.0.0.jar`
- **`golemfamily-26.2/`** — **Golem Family & Builders** (`golemfamily`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `golemfamily-1.0.0.jar`
- **`builder_villager-26.2/`** — **Builder Villager** (`builder_villager`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.20.1`, Java `25`, Gradle `9.5.0`
  - Output: `builder_villager-1.0.0.jar`
- **`villagecharter-26.2/`** — **Village Charter & Life** (`villagecharter`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `villagecharter-1.0.0.jar`
- **`villageworld-26.2/`** — **Village World & Weather** (`villageworld`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `villageworld-1.0.0.jar`
- **`villagewatch-26.2/`** — **Village Watch & Hearth** (`villagewatch`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `villagewatch-1.0.0.jar`
- **`builderkit-26.2/`** — **Builder's Field Kit** (`builderkit`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `builderkit-1.0.0.jar`
- **`trailkit-26.2/`** — **Trail & Camp Kit** (`trailkit`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `trailkit-1.0.0.jar`
- **`grandarchitect-26.2/`** — **Grand Architect** (`grandarchitect`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `grandarchitect-1.0.0.jar`
- **`villageworkforce-26.2/`** — **Village Workforce** (`villageworkforce`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `villageworkforce-1.0.0.jar`
- **`villagerrelations-26.2/`** — **Villager Relations** (`villagerrelations`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.20.1`, Java `25`, Gradle `9.9.4`
  - Output: `villagerrelations-1.0.0.jar`
- **`.github/workflows/build-all.yml`** — Ensures binary `gradle-wrapper.jar` files exist, compiles all 11 standalone JARs in parallel, commits missing wrappers back once (`[skip ci]`), uploads 11 separate artifacts, and publishes all 11 `.jar` files to GitHub Releases.

## Download Compiled `.jar` Files (Zero Local Setup)
1. Open [GitHub Actions](https://github.com/Akshat980jain/Minecraft-Female-bot/actions) and watch **Build All 11 Fabric Mods (Separate JARs)** complete (or click **Run workflow**).
2. Download any or all `.jar` files from:
   - [GitHub Releases](https://github.com/Akshat980jain/Minecraft-Female-bot/releases) — permanent direct downloads (`latest` prerelease on `main` or tagged `v*` releases).
   - **Actions Artifacts** — `villagergender-fabric-26.2-jar`, `golemfamily-fabric-26.2-jar`, `builder_villager-fabric-26.2-jar`, `villagecharter-fabric-26.2-jar`, `villageworld-fabric-26.2-jar`, `villagewatch-fabric-26.2-jar`, `builderkit-fabric-26.2-jar`, `trailkit-fabric-26.2-jar`, `grandarchitect-fabric-26.2-jar`, `villageworkforce-fabric-26.2-jar`, and `villagerrelations-fabric-26.2-jar`.
3. Place the `.jar` files into your Minecraft `mods/` folder alongside **Fabric API**.

## Required One-Time Repository Setting
In GitHub, open [Settings → Actions → General](https://github.com/Akshat980jain/Minecraft-Female-bot/settings/actions), scroll to **Workflow permissions**, select **Read and write permissions**, and click **Save**. This lets the workflow create GitHub Releases and commit generated `gradle-wrapper.jar` files back on the first run.

## Local Build (Optional)
Once the repository has `gradle-wrapper.jar` (included in `builder_villager-26.2/` or committed on the first GitHub Actions run), build any folder independently:
```bash
cd villagergender-26.2 && ./gradlew build
cd ../golemfamily-26.2 && ./gradlew build
cd ../builder_villager-26.2 && ./gradlew build
cd ../villagecharter-26.2 && ./gradlew build
cd ../villageworld-26.2 && ./gradlew build
cd ../villagewatch-26.2 && ./gradlew build
cd ../builderkit-26.2 && ./gradlew build
cd ../trailkit-26.2 && ./gradlew build
cd ../grandarchitect-26.2 && ./gradlew build
cd ../villageworkforce-26.2 && ./gradlew build
cd ../villagerrelations-26.2 && ./gradlew build
```
On Windows PowerShell, use `.\gradlew.bat build`.

## Quick In-Game Diagnostics
- **Villagers (`/villagergender breedstatus`):** Needs one Male + one Female adult, food (3 bread or 12 carrots/potatoes/beetroots each), and 1 unclaimed bed per baby. Run `/villagergender breed` to test immediately.
- **Iron Golems (`/golemfamily info`):** Needs one Male + one Female adult within 16 blocks given poppies within 30s, plus 18 iron ingots (pregnancy defaults to 120s).
- **Builder Villagers (`builder_villager`):** Place a **Foreman's Desk** and a **Builder's Workbench**, recruit builders into the roster, right-click the Foreman's Desk, enter the target **X / Y / Z** coordinates and facing **N/E/S/W**, pick a blueprint, and dispatch.
- **Village Charter & Life (`villagecharter`):** Place a **Charter Lectern** in your village center, use a **Claim Key** on a door to assign a family home, and run `/villagecharter status` or `/villagecharter festival`.
- **Village World & Weather (`villageworld`):** Place a **Feed Trough** to assign a **Barnkeeper** villager, place a **Surveyor's Post** to upgrade paths and bridges, and run `/villageworld status`.
- **Village Watch & Hearth (`villagewatch`):** Place a **Guard Post** for a **Watch Captain**, a **Hearth Kettle** for a **Tavern Innkeeper**, and run `/villagewatch status` or `/villagewatch board`.
- **Builder's Field Kit (`builderkit`):** Use the **Symmetry Wand**, **Tape Measure**, **Chalk Stick**, **Moss Brush**, **Torch Launcher**, and **Lantern Pole**, or run `/builderkit status`.
- **Trail & Camp Kit (`trailkit`):** Carry a **Toolbelt**, **Timber Saw**, **Leaf Rake**, and **Pocket Satchel**, place a **Deposit Lectern** or **Picnic Blanket**, and run `/trailkit status`.
- **Grand Architect (`grandarchitect`):** Place a **Drafting Table** and nearby **Supply Depot** chests, recruit **Mason** workers, or drop JSON blueprints into `config/grandarchitect/blueprints/` and run `/architect reload`.
- **Village Workforce (`villageworkforce`):** Craft the **Workforce Codex** or any of the 18 guild workstations to recruit specialists with interactive GUI panels, and run `/workforce status`.
- **Villager Relations (`villagerrelations`):** Craft an **Altar Stand** for an **Officiant**, a **Registry Board** for Mayor elections & housing map, **Double Beds** + **Nursery Cradles**, and run `/vrelations info`.
