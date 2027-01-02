package com.example.grandarchitect;

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public static MenuType<ArchitectCommandScreenHandler> ARCHITECT_HANDLER;
    public static MenuType<MasonStatusScreenHandler> MASON_HANDLER;
    public static MenuType<SupplyDepotScreenHandler> SUPPLY_DEPOT_HANDLER;

    private ModScreenHandlers() {}

    public static void register() {
        ARCHITECT_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            GrandArchitectMod.id("architect_panel"),
            new ExtendedMenuType<>(ArchitectCommandScreenHandler::new, ArchitectOpenPayload.STREAM_CODEC)
        );
        MASON_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            GrandArchitectMod.id("mason_panel"),
            new ExtendedMenuType<>(MasonStatusScreenHandler::new, MasonOpenPayload.STREAM_CODEC)
        );
        SUPPLY_DEPOT_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            GrandArchitectMod.id("supply_depot"),
            new ExtendedMenuType<>(
                SupplyDepotScreenHandler::new,
                StreamCodec.of((buf, pos) -> buf.writeBlockPos(pos), buf -> buf.readBlockPos())
            )
        );
    }

    public record ArchitectOpenPayload(
        BlockPos tablePos,
        String blueprintId,
        int originX,
        int originY,
        int originZ,
        String facing,
        int phaseIndex,
        int phasePlaced,
        int phaseTotal,
        int crewCount,
        int linkedDepots,
        int readyPct,
        String status,
        String missingSummary,
        String availablePlans
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, ArchitectOpenPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.tablePos);
                    buf.writeUtf(p.blueprintId, 128);
                    buf.writeInt(p.originX);
                    buf.writeInt(p.originY);
                    buf.writeInt(p.originZ);
                    buf.writeUtf(p.facing, 4);
                    buf.writeInt(p.phaseIndex);
                    buf.writeInt(p.phasePlaced);
                    buf.writeInt(p.phaseTotal);
                    buf.writeInt(p.crewCount);
                    buf.writeInt(p.linkedDepots);
                    buf.writeInt(p.readyPct);
                    buf.writeUtf(p.status, 32);
                    buf.writeUtf(p.missingSummary, 256);
                    buf.writeUtf(p.availablePlans, 16384);
                },
                buf -> new ArchitectOpenPayload(
                    buf.readBlockPos(),
                    buf.readUtf(128),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readUtf(4),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readUtf(32),
                    buf.readUtf(256),
                    buf.readUtf(16384)
                )
            );
    }

    public record MasonOpenPayload(
        int entityId,
        String masonName,
        String role,
        String assignedProject,
        int phaseNumber,
        int sector,
        boolean paused,
        String carriedBlock
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, MasonOpenPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeInt(p.entityId);
                    buf.writeUtf(p.masonName, 64);
                    buf.writeUtf(p.role, 32);
                    buf.writeUtf(p.assignedProject, 64);
                    buf.writeInt(p.phaseNumber);
                    buf.writeInt(p.sector);
                    buf.writeBoolean(p.paused);
                    buf.writeUtf(p.carriedBlock, 64);
                },
                buf -> new MasonOpenPayload(
                    buf.readInt(),
                    buf.readUtf(64),
                    buf.readUtf(32),
                    buf.readUtf(64),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readBoolean(),
                    buf.readUtf(64)
                )
            );
    }
}
