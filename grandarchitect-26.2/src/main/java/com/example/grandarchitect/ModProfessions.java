package com.example.grandarchitect;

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
    public static final ResourceKey<PoiType> ARCHITECT_POI_KEY =
        ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, GrandArchitectMod.id("architect_poi"));
    public static final ResourceKey<VillagerProfession> ARCHITECT_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, GrandArchitectMod.id("grand_architect"));
    public static final ResourceKey<VillagerProfession> MASON_KEY =
        ResourceKey.create(Registries.VILLAGER_PROFESSION, GrandArchitectMod.id("architect_mason"));

    public static VillagerProfession GRAND_ARCHITECT;
    public static VillagerProfession ARCHITECT_MASON;

    private ModProfessions() {}

    public static void register() {
        PoiHelper.register(GrandArchitectMod.id("architect_poi"), 1, 1, ModBlocks.DRAFTING_TABLE);

        GRAND_ARCHITECT = Registry.register(
            BuiltInRegistries.VILLAGER_PROFESSION,
            ARCHITECT_KEY,
            new VillagerProfession(
                Component.translatable("entity.minecraft.villager." + GrandArchitectMod.MOD_ID + ".grand_architect"),
                holder -> holder.is(ARCHITECT_POI_KEY),
                holder -> holder.is(ARCHITECT_POI_KEY),
                ImmutableSet.of(),
                ImmutableSet.of(),
                SoundEvents.VILLAGER_WORK_CARTOGRAPHER,
                Int2ObjectMaps.emptyMap()
            )
        );

        ARCHITECT_MASON = Registry.register(
            BuiltInRegistries.VILLAGER_PROFESSION,
            MASON_KEY,
            new VillagerProfession(
                Component.translatable("entity.minecraft.villager." + GrandArchitectMod.MOD_ID + ".architect_mason"),
                holder -> false,
                holder -> false,
                ImmutableSet.of(),
                ImmutableSet.of(),
                SoundEvents.VILLAGER_WORK_MASON,
                Int2ObjectMaps.emptyMap()
            )
        );
    }
}
