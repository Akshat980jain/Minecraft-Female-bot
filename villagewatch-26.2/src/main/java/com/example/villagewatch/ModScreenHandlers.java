package com.example.villagewatch;

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public static MenuType<WatchCaptainScreenHandler> WATCH_CAPTAIN_HANDLER;
    public static MenuType<InnkeeperScreenHandler> INNKEEPER_HANDLER;

    private ModScreenHandlers() {}

    public static void register() {
        WATCH_CAPTAIN_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWatchMod.id("watch_captain_panel"),
            new ExtendedMenuType<>(WatchCaptainScreenHandler::new, WatchCaptainPayload.STREAM_CODEC)
        );
        INNKEEPER_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWatchMod.id("innkeeper_panel"),
            new ExtendedMenuType<>(InnkeeperScreenHandler::new, InnkeeperPayload.STREAM_CODEC)
        );
    }

    public record WatchCaptainPayload(
        BlockPos anchor,
        int entityId,
        int garrisonCount,
        int patrolRadius,
        boolean duskPatrols,
        boolean sparringEnabled
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, WatchCaptainPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeInt(p.garrisonCount);
                    buf.writeInt(p.patrolRadius);
                    buf.writeBoolean(p.duskPatrols);
                    buf.writeBoolean(p.sparringEnabled);
                },
                buf -> new WatchCaptainPayload(
                    buf.readBlockPos(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readBoolean(),
                    buf.readBoolean()
                )
            );
    }

    public record InnkeeperPayload(
        BlockPos anchor,
        int entityId,
        int warmedCount,
        int stewWarmthSeconds,
        boolean eveningGatherings,
        String caravanStatus
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, InnkeeperPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeInt(p.warmedCount);
                    buf.writeInt(p.stewWarmthSeconds);
                    buf.writeBoolean(p.eveningGatherings);
                    buf.writeUtf(p.caravanStatus, 64);
                },
                buf -> new InnkeeperPayload(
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
