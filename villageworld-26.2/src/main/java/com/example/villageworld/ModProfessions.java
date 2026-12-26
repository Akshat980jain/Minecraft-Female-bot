package com.example.villageworld;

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
    public static final ResourceKey<PoiType> BARNKEEPER_POI_KEY =
        ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, VillageWorldMod.id("barnkeeper_poi"));
    public static final ResourceKey<VillagerProfession> BARNKEEPER_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, VillageWorldMod.id("barnkeeper"));

    public static PoiType BARNKEEPER_POI;
    public static VillagerProfession BARNKEEPER;

    public static void register() {
        BARNKEEPER_POI = PoiHelper.register(
            VillageWorldMod.id("barnkeeper_poi"),
            1, 1,
            ModBlocks.FEED_TROUGH
        );
        BARNKEEPER = Registry.register(
            BuiltInRegistries.VILLAGER_PROFESSION,
            BARNKEEPER_KEY,
            new VillagerProfession(
                Component.translatable("entity.minecraft.villager.villageworld.barnkeeper"),
                holder -> holder.is(BARNKEEPER_POI_KEY),
                holder -> holder.is(BARNKEEPER_POI_KEY),
                ImmutableSet.of(),
                ImmutableSet.of(),
                SoundEvents.VILLAGER_WORK_FARMER,
                Int2ObjectMaps.emptyMap()
            )
        );
    }
}
