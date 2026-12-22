# Minecraft-Female-bot — Two Separate Fabric Mods

This repository hosts **two completely independent Fabric mod projects** side by side with **zero shared code and zero cross-mod dependencies**, plus automated GitHub Actions builds that generate the Gradle wrapper and ship both playable `.jar` files to **Actions Artifacts** and **GitHub Releases**.

## Repository Projects
- **`villagergender-26.2/`** — **Villager Gender** (`villagergender`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `villagergender-1.0.0.jar`
- **`golemfamily-26.2/`** — **Golem Family & Builders** (`golemfamily`)
  - Target: Minecraft `26.2`, Fabric Loader `>=0.19.5`, Java `25`, Gradle `9.5.0`
  - Output: `golemfamily-1.0.0.jar`
- **`.github/workflows/build-all.yml`** — Generates missing binary `gradle-wrapper.jar` files automatically, compiles both standalone JARs in parallel, commits wrapper files back once (`[skip ci]`), uploads two separate artifacts, and publishes both `.jar` files to GitHub Releases.

## Download Compiled `.jar` Files (Zero Local Setup)
1. Open [GitHub Actions](https://github.com/Akshat980jain/Minecraft-Female-bot/actions) and watch **Build Both Fabric Mods (Separate JARs)** complete (or click **Run workflow**).
2. Download either or both `.jar` files from:
   - [GitHub Releases](https://github.com/Akshat980jain/Minecraft-Female-bot/releases) — permanent direct downloads (`latest` prerelease on `main` or tagged `v*` releases).
   - **Actions Artifacts** — `villagergender-fabric-26.2-jar` and `golemfamily-fabric-26.2-jar`.
3. Place the `.jar` files into your Minecraft `mods/` folder alongside **Fabric API**.

## Required One-Time Repository Setting
In GitHub, open [Settings → Actions → General](https://github.com/Akshat980jain/Minecraft-Female-bot/settings/actions), scroll to **Workflow permissions**, select **Read and write permissions**, and click **Save**. This lets the workflow create GitHub Releases and commit the generated `gradle-wrapper.jar` files back on the first run.

## Local Build (Optional)
Once the first GitHub Actions run commits `gradle-wrapper.jar`, pull the branch and build either folder independently:
```bash
cd villagergender-26.2 && ./gradlew build
cd ../golemfamily-26.2 && ./gradlew build
```
On Windows PowerShell, use `.\gradlew.bat build`.

## Quick In-Game Diagnostics
- **Villagers (`/villagergender breedstatus`):** Needs one Male + one Female adult, food (3 bread or 12 carrots/potatoes/beetroots each), and 1 unclaimed bed per baby. Run `/villagergender breed` to test immediately.
- **Iron Golems (`/golemfamily info`):** Needs one Male + one Female adult within 16 blocks given poppies within 30s, plus 18 iron ingots (pregnancy defaults to 120s).
