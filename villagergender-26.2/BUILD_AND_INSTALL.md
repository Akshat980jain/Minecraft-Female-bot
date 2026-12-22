# How to Build & Install Villager Gender (.jar)

Minecraft **cannot** load raw `.java` source files directly. Use **Option A** (no local Java/Gradle install) or **Option B** (build on your computer) to turn this project into a playable `.jar`.

---

## Option A — Cloud Build via GitHub Actions (Easiest)
1. Create a new empty repository on **GitHub**.
2. Upload all extracted files from this ZIP (make sure `.github/workflows/build.yml` is included — upload via Git or drag the folder carefully).
3. Open the repository's **Actions** tab → click **Build Fabric Mod (.jar)** → click **Run workflow**.
4. When the build finishes green, download **`villagergender-fabric-26.2-jars`** from **Artifacts**.
5. Unzip it and grab the main `.jar` file (ignore `-sources.jar`).

> **Note:** If a step fails because of a changed Minecraft 26.2 method name, check the build log alongside `MC26_VERIFICATION.md`.

---

## Option B — Build Locally (Windows PowerShell)
1. Install **Eclipse Temurin JDK 25** (verify with `java -version`).
2. Extract this ZIP, open **PowerShell** inside the folder, and run:
   ```powershell
   .\gradlew.bat build
   ```
   *(If the ZIP has no `gradlew.bat` yet, copy the Gradle wrapper files from the official Fabric Example Mod template or open the folder in IntelliJ IDEA, which generates/runs Gradle automatically.)*
3. Your compiled mod is inside `build\libs\villagergender-1.0.0.jar`.

---

## Option C — Build Locally (macOS / Linux Terminal)
1. Install **JDK 25** (verify with `java -version`).
2. Inside the extracted folder, run:
   ```bash
   chmod +x gradlew
   ./gradlew build
   ```
3. Your compiled mod is inside `build/libs/villagergender-1.0.0.jar`.

---

## Install into Your Regular Minecraft Launcher
1. Install **Fabric Loader 0.19.5** for Minecraft **26.2**.
2. Download **Fabric API** matching **26.2** (`0.161.2+26.2` or newer).
3. Copy **both** Fabric API and `villagergender-1.0.0.jar` into your Minecraft `mods/` folder:
   - **Windows:** `%APPDATA%\.minecraft\mods`
   - **macOS:** `~/Library/Application Support/minecraft/mods`
   - **Linux:** `~/.minecraft/mods`
4. Launch Minecraft using the Fabric profile — female villagers spawn and persist automatically!

## In-Game Test Commands (Singleplayer with Cheats / Ops)
```
/villagergender info
/villagergender spawn female 10
/villagergender spawn male 10
/villagergender set female
```
## Included Biome Robe Sheets
Seven matching 64×64 PNG sheets are bundled under:
`src/client/resources/assets/villagergender/textures/entity/villager/female/biome/`
(`plains.png`, `desert.png`, `jungle.png`, `savanna.png`, `snow.png`, `swamp.png`, `taiga.png`)
