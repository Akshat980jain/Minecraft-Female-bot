# Minecraft 26.2 Verification Checklist

This browser-generated project provides clean standalone Java scaffolding, Mixins, registries, docs, and your 3 actual PNG textures. Before shipping a playable JAR, run Gradle compilation and verify:

1. **Mixin Target Signatures**: Confirm `IronGolem`, `IronGolemRenderState`, and `IronGolemRenderer` method names against your exact `26.2` Fabric jar.
2. **Baby Golem Texture UV**: `baby.png` is automatically converted from your `64×64` source into a 100% opaque `128×128` vanilla `IronGolemModel` UV sheet and scaled via `state.scale = 0.55f`.
3. **Female Golem Texture UV**: `female.png` is automatically converted into a 100% opaque vanilla `IronGolemModel` UV sheet (`256×256`) with boosted flower crown, ruby eyes, lashes, blush, and blossom vines.
4. **Block/POI Registration**: Wire `BuilderWorkbenchBlock` + `PoiType` + `VillagerProfession` registration inside `GolemFamilyMod.onInitialize()` once you choose crafting recipe and workstation sound.
5. **Structure NBT Files**: Save your built `small_house.nbt`, `wheat_farm.nbt`, `golem_nursery.nbt`, and `golem_village_hall.nbt` under `src/main/resources/data/golemfamily/structure/` to connect `GolemVillagePlacer` and `BuilderBuildEngine`.
