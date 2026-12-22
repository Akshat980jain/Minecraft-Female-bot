# Build & Install (Golem Family & Builders)

## Option A — GitHub Actions Cloud Build (Recommended, Zero Local Gradle Setup)
1. Create a new GitHub repository and push/upload all extracted files from this ZIP (including `.github/workflows/build.yml`).
2. Open the **Actions** tab → select **Build Fabric Mod (.jar)** → click **Run workflow**.
3. Download the compiled `.jar` artifact and place it in your Minecraft `mods/` folder alongside Fabric API.

## Option B — Local Build (IntelliJ IDEA or VS Code)
- **Fabric Loader**: defaults to `0.19.5` so it launches cleanly on Fabric Loader `0.19.5+`.
- **Note about `gradlew.bat`**: `gradle-wrapper.jar` is binary and is not bundled by the browser exporter.
  - On **IntelliJ IDEA**: open the extracted folder as a Gradle project and run the `build` task.
  - On **Windows VS Code**: install Gradle once (or use GitHub Actions above) and run `gradle wrapper` once in the project root, then `./gradlew.bat build`.
