# MC 26.2 First-Build Verification Checklist

Because Minecraft 26.2 uses **unobfuscated official Mojang names** (no Yarn / no `mappings` line in `build.gradle`) and newer 26.x rendering refactors, verify each signature below in your IDE (Ctrl/Cmd+Click each class in the decompiled `minecraft-26.2.jar`) if `./gradlew compileJava` or Mixin AP reports a target mismatch.

## 1. Gradle & Repository Checks
- [ ] `build.gradle` lists `https://maven.fabricmc.net/` inside `repositories {}`.
- [ ] `build.gradle` does **not** contain a `mappings` line (MC 26.2 is unobfuscated; adding `mappings loom.officialMojangMappings()` fails Gradle sync).
- [ ] `gradle.properties` matches your installed JDK (MC 26.2 ships on **Java 25**).
- [ ] Run `./gradlew --refresh-dependencies compileJava` first to expose any API name mismatch immediately.

## 2. Entity Mixin Targets (`VillagerMixin.java`)
| Class / Method | Expected MC 26.2 Signature | What to check if build fails |
| :--- | :--- | :--- |
| `Villager` package | `net.minecraft.world.entity.npc.villager.Villager` | MC 26.2 uses `npc.villager.Villager`, `npc.villager.AbstractVillager`, `npc.wanderingtrader.WanderingTrader`, and `monster.zombie.ZombieVillager`. |
| `defineSynchedData` | `defineSynchedData(SynchedEntityData.Builder)` | Confirm parameter type is `SynchedEntityData.Builder`. |
| `finalizeSpawn` | `finalizeSpawn(ServerLevelAccessor, DifficultyInstance, EntitySpawnReason, SpawnGroupData)` | Check whether `EntitySpawnReason` or `MobSpawnType` is used. |
| `addAdditionalSaveData` | `addAdditionalSaveData(ValueOutput)` | Confirm `output.putInt(String, int)` exists on `ValueOutput`. |
| `readAdditionalSaveData` | `readAdditionalSaveData(ValueInput)` | Confirm `input.getIntOr(String, int)` (or `getInt(String).orElse(-1)`). |
| `getName` | `Component getName()` | Inherited from `Entity`; safe to override/inject at `RETURN`. |
| `getVoicePitch` | `float getVoicePitch()` | Confirm return type & method name in `LivingEntity` (only if `enableFemaleVoicePitch` is enabled). |
| `getBreedOffspring` | `Villager getBreedOffspring(ServerLevel, AgeableMob)` | Confirm parameter & return types (only if `enableGenderedBreeding` is enabled). |

## 3. Client Rendering & Command Targets
| Class / Method | Expected MC 26.2 Signature | What to check if build fails |
| :--- | :--- | :--- |
| `VillagerRenderState` | `net.minecraft.client.renderer.entity.state.VillagerRenderState` | Confirm package & fields. |
| `extractRenderState` | `extractRenderState(Villager, VillagerRenderState, float)` | Confirm method descriptor inside `VillagerRenderer`. |
| `VillagerData#type()` | `Holder<VillagerType> type()` -> `unwrapKey().map(k -> k.identifier().getPath())` | Confirm `ResourceKey#identifier()` vs `location()` if biome switching is enabled. |
| `getTextureLocation` | `Identifier getTextureLocation(VillagerRenderState)` | Confirm unified `net.minecraft.resources.Identifier` return type. |
| `VillagerProfessionLayer#submit` | `submit(PoseStack, SubmitNodeCollector, int, VillagerRenderState, float, float)` | Confirm exact parameter list in `VillagerProfessionLayer` (only present when `hideFemaleProfessionOverlays` is enabled). |
| `VillagerGenderCommand` | `CommandRegistrationCallback.EVENT` + `Commands.hasPermission(Commands.LEVEL_GAMEMASTERS)` + `EntityTypes.VILLAGER.create(level, EntitySpawnReason.COMMAND)` | MC 26.2 splits vanilla entity types into `EntityTypes` and replaces `source.hasPermission(2)` with `Commands.hasPermission(Commands.LEVEL_GAMEMASTERS)`. |

## 4. Blockbench Classic Villager Artwork Workflow
1. Open **Blockbench** and create a **Minecraft Entity** model using the Vanilla Villager preset (64×64 texture).
2. Import `docs/villager-uv-guide-64x64.png` as a guide layer (Head 8×10×8, Nose 2×4×2 at 24,0, Legs 4×12×4 at 0,22, Inner Body 8×12×6 at 16,20, Folded Arms at 44,22 & 40,38, Outer Robe 8×20×6 at 0,38).
3. Paint your female villager base skin cleanly onto a new layer, hide the guide layer, export as `64×64 PNG`, and overwrite:
   `src/client/resources/assets/villagergender/textures/entity/villager/female/base.png`
4. If you paint a **bare base skin** (no baked dress), disable `VillagerProfessionLayerMixin` in `villagergender.client.mixins.json` so vanilla farmer/librarian overlays render normally on top.
