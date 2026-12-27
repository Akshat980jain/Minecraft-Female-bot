package com.example.villageworld;

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public static MenuType<BarnkeeperScreenHandler> BARNKEEPER_HANDLER;

    private ModScreenHandlers() {}

    public static void register() {
        BARNKEEPER_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWorldMod.id("barnkeeper_panel"),
            new ExtendedMenuType<>(BarnkeeperScreenHandler::new, BarnkeeperPayload.STREAM_CODEC)
        );
    }

    public record BarnkeeperPayload(
        BlockPos anchor,
        int entityId,
        int animalCount,
        int herdRadius,
        boolean namedPetsEnabled,
        String weatherStatus
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, BarnkeeperPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeInt(p.animalCount);
                    buf.writeInt(p.herdRadius);
                    buf.writeBoolean(p.namedPetsEnabled);
                    buf.writeUtf(p.weatherStatus, 64);
                },
                buf -> new BarnkeeperPayload(
                    buf.readBlockPos(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readBoolean(),
                    buf.readUtf(64)
                )
            );
    }
}
