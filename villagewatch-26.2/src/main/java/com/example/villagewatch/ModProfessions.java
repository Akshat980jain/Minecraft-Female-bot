package com.example.villagewatch;

import com.google.common.collect.ImmutableSet;
import it.unimi.dsi.fastutil.ints.Int2ObjectMaps;
import net.fabricmc.fabric.api.object.builder.v1.world.poi.PoiHelper;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.entity.ai.village.poi.PoiType;
import net.minecraft.world.entity.npc.villager.VillagerProfession;

public final class ModProfessions {
    public static final ResourceKey<PoiType> WATCH_CAPTAIN_POI_KEY =
        ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, VillageWatchMod.id("watch_captain_poi"));
    public static final ResourceKey<VillagerProfession> WATCH_CAPTAIN_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, VillageWatchMod.id("watch_captain"));

    public static final ResourceKey<PoiType> INNKEEPER_POI_KEY =
        ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, VillageWatchMod.id("innkeeper_poi"));
    public static final ResourceKey<VillagerProfession> INNKEEPER_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, VillageWatchMod.id("innkeeper"));

    private ModProfessions() {}

    public static void register() {
        if (VillageWatchMod.ENABLE_GUARD_PROFESSION) {
            PoiHelper.register(
                VillageWatchMod.id("watch_captain_poi"),
                1,
                1,
                ModBlocks.GUARD_POST
            );
            Registry.register(
                BuiltInRegistries.VILLAGER_PROFESSION,
                WATCH_CAPTAIN_KEY,
                new VillagerProfession(
                    Component.translatable("entity.minecraft.villager." + VillageWatchMod.MOD_ID + ".watch_captain"),
                    holder -> holder.is(WATCH_CAPTAIN_POI_KEY),
                    holder -> holder.is(WATCH_CAPTAIN_POI_KEY),
                    ImmutableSet.of(),
                    ImmutableSet.of(),
                    SoundEvents.ARMOR_EQUIP_IRON.value(),
                    Int2ObjectMaps.emptyMap()
                )
            );
        }

        if (VillageWatchMod.ENABLE_INNKEEPER_PROFESSION) {
            PoiHelper.register(
                VillageWatchMod.id("innkeeper_poi"),
                1,
                1,
                ModBlocks.HEARTH_KETTLE
            );
            Registry.register(
                BuiltInRegistries.VILLAGER_PROFESSION,
                INNKEEPER_KEY,
                new VillagerProfession(
                    Component.translatable("entity.minecraft.villager." + VillageWatchMod.MOD_ID + ".innkeeper"),
                    holder -> holder.is(INNKEEPER_POI_KEY),
                    holder -> holder.is(INNKEEPER_POI_KEY),
                    ImmutableSet.of(),
                    ImmutableSet.of(),
                    SoundEvents.CAMPFIRE_CRACKLE,
                    Int2ObjectMaps.emptyMap()
                )
            );
        }
    }
}
