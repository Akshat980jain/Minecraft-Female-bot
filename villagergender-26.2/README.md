# Villager Gender (Fabric 26.2)

## Environment
- Minecraft: `26.2` (unobfuscated official Mojang names — **no `mappings` line**)
- Fabric Loader: `0.19.5`
- Fabric API: `0.155.3+26.2`
- Fabric Maven: `https://maven.fabricmc.net/` (declared explicitly in `build.gradle`)
- Loom: `1.17.1` (`net.fabricmc.fabric-loom`)
- Java: `25` *(matches MC 26.2 requirement)*

## Texture & Blockbench Assets
- Active female texture: `src/client/resources/assets/villagergender/textures/entity/villager/female/base.png`
- Blockbench painting guide: `docs/villager-uv-guide-64x64.png`
- Matching biome robe sheets (7): `src/client/resources/assets/villagergender/textures/entity/villager/female/biome/*.png`

## Active Features & Render Strategy
**Classic Vanilla Villager Model (Converted 64×64 Villager UV)**
- Live biome robe switching: **Enabled (auto-switches Plains–Taiga robes in-game)**
- Profession overlays on females: **Hidden (VillagerProfessionLayerMixin enabled)**
- Realistic first names: **Enabled (VillagerGenderNames.java + ValueOutput persistence)**
- Female voice pitch boost: **Enabled (1.18× pitch)**
- Gendered breeding check: **Enabled (male + female required, gender-aware babies)**
- In-game test command: **Enabled (/villagergender info | spawn | set)**

## Build & Install
See **`BUILD_AND_INSTALL.md`** for cloud builds (GitHub Actions `.github/workflows/build.yml`), Windows PowerShell, macOS/Linux, and installing the finished `.jar` into your normal Minecraft `mods/` folder.
Review **`MC26_VERIFICATION.md`** for exact 26.2 method signatures to confirm on first build.
