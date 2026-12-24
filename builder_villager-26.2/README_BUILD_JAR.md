# Builder Villager Mod (26.2 · Fabric 0.20.1)

This archive is a complete Fabric Gradle project exported from **Foreman's Desk Studio**. Because a web browser cannot run `javac` or Gradle, you can build the playable `.jar` **in the cloud with GitHub Actions** (already configured!) or locally on your computer.

---

## Option 1: Build in the Cloud with GitHub Actions (Recommended)

A ready-to-run workflow is already included at **`.github/workflows/build.yml`** along with the full **Gradle 9.5.0 wrapper** (`gradlew`, `gradlew.bat`, `gradle/wrapper/gradle-wrapper.jar`, and `gradle/wrapper/gradle-wrapper.properties`). Because this mod targets **Fabric Loom 1.17.1** and **Java 25**, Gradle **9.5.0** is pinned (Fabric Loom 1.17.1 requires Gradle plugin API 9.5.0+).

1. **Push this extracted folder to a GitHub repository** (public repos get unlimited free Actions minutes; private repos get 2,000 free minutes/month):
   ```bash
   git init
   git add .
   git commit -m "Add Builder Villager mod, Gradle wrapper, and CI build"
   git branch -M main
   git remote add origin https://github.com/<your-user>/<your-repo>.git
   git push -u origin main
   ```
2. **Enable one-time repository permission (for Releases & wrapper commits):** open **Settings → Actions → General → Workflow permissions**, select **Read and write permissions**, and click **Save**.
3. **Wait for the build** (or trigger it anytime from **Actions → Build builder_villager Fabric Mod (.jar) → Run workflow**).
4. **Download your `.JAR`:**
   - **GitHub Releases** — permanent direct download from the rolling `latest` prerelease (or tag `git tag v1.0.0 && git push origin v1.0.0`).
   - **Actions Artifacts** — open **Actions → latest run → Artifacts → `builder_villager-fabric-26.2-jar`** (excludes `-sources.jar` and `-dev.jar`).
5. Copy `builder_villager-1.0.0.jar` into your Minecraft 26.2 `mods/` folder alongside Fabric API.

### Other Cloud Options
- **GitHub Codespaces / Gitpod:** Full cloud dev environment with your repo already cloned; the build runs on cloud servers instead of your machine.
- **Replit:** Supports Java/Gradle projects, though less suited to Fabric's toolchain specifically.

---

## Option 2: Build Locally (JDK 25 + Bundled Gradle 9.5.0 Wrapper)

```bash
# 1. Extract this ZIP into a clean folder and open a terminal inside it
# 2. Run the bundled Gradle wrapper directly (no separate Gradle install needed):
./gradlew build          # macOS / Linux
gradlew.bat build        # Windows
```

Your compiled mod will appear at:
```
build/libs/builder_villager-1.0.0.jar
```

### Local Build Speedups (Already Pre-Enabled!)
- `org.gradle.daemon=true`, `org.gradle.parallel=true`, and `org.gradle.caching=true` are already enabled in `gradle.properties`.
- Run `./gradlew build --offline` once dependencies have been downloaded and cached.
- Avoid running `clean` unless necessary — incremental builds are much faster.

---

## Bundled Assets & Notes
- `assets/builder_villager/textures/entity/leader_builder.png` — uploaded Foreman (Leader) 64×64 skin
- `assets/builder_villager/textures/entity/bob_builder.png` — uploaded Builder (Worker) 64×64 skin
- `assets/builder_villager/textures/block/builders_workbench_*.png` — built-in 16×16 pixel-art oak, cobblestone, blueprint mat & iron vise textures
- `assets/builder_villager/textures/block/foremans_desk_*.png` — built-in 16×16 pixel-art dark oak, blueprint sheet, brass trim & lantern textures
- `assets/builder_villager/models/block/*.json` — custom multi-element 3D Minecraft block models (non-opaque for clean desk/lantern rendering)
- `BuilderGuideScreen.java` — native 8-page Blueprint & Brass in-game book displaying all 3 crafting recipes (`ItemStack` slots) and Stage A/B villager-to-worker & crew recruiting steps (no Patchouli required)
- **Mappings check:** Update the Yarn build number in `build.gradle` if Fabric publishes a newer `26.2+build.X` revision, and run `./gradlew genSources` inside IntelliJ IDEA to inspect any API signature differences.
- **Guide Book:** Patchouli JSON files for all 6 Builder/Leader categories live under `data/builder_villager/patchouli_books/builder_guide/`.
- **No external cross-mod dependencies:** Standalone Builder & Leader system only (no Golem, breeding, or gender mod references).
