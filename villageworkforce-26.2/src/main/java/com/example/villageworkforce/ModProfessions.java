package com.example.villageworkforce;

import com.google.common.collect.ImmutableSet;
import it.unimi.dsi.fastutil.ints.Int2ObjectMaps;
import net.fabricmc.fabric.api.object.builder.v1.world.poi.PoiHelper;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.entity.ai.village.poi.PoiType;
import net.minecraft.world.entity.npc.villager.VillagerProfession;
import net.minecraft.world.level.block.Block;
import java.util.LinkedHashMap;
import java.util.Map;

public final class ModProfessions {
    public static final Map<String, VillagerProfession> PROFESSIONS = new LinkedHashMap<>();

    private ModProfessions() {}

    public static void registerAll() {
        SoundEvent workSound = BuiltInRegistries.SOUND_EVENT.getValue(
            Identifier.fromNamespaceAndPath("minecraft", "entity.villager.work_mason")
        );
        for (SpecialistCatalog.SpecialistDef def : SpecialistCatalog.all()) {
            Block block = ModBlocks.workstation(def.workstationId());
            if (block == null) continue;
            Identifier poiId = VillageWorkforceMod.id(def.workstationId() + "_poi");
            PoiType poi = PoiHelper.register(poiId, 1, 1, block);
            ResourceKey<PoiType> poiKey = BuiltInRegistries.POINT_OF_INTEREST_TYPE.getResourceKey(poi).orElse(null);
            if (poiKey == null) continue;

            ResourceKey<VillagerProfession> profKey = ResourceKey.create(
                Registries.VILLAGER_PROFESSION,
                VillageWorkforceMod.id(def.id())
            );
            VillagerProfession prof = Registry.register(
                BuiltInRegistries.VILLAGER_PROFESSION,
                profKey,
                new VillagerProfession(
                    Component.translatable("entity.minecraft.villager." + VillageWorkforceMod.MOD_ID + "." + def.id()),
                    holder -> holder.is(poiKey),
                    holder -> holder.is(poiKey),
                    ImmutableSet.of(),
                    ImmutableSet.of(),
                    workSound,
                    Int2ObjectMaps.emptyMap()
                )
            );
            PROFESSIONS.put(def.id(), prof);
        }
    }
}
