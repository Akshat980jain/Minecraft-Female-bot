package com.example.villagecharter;

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public static MenuType<CharterDashboardScreenHandler> DASHBOARD_HANDLER;

    private ModScreenHandlers() {}

    public static void register() {
        DASHBOARD_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageCharterMod.id("charter_dashboard"),
            new ExtendedMenuType<>(CharterDashboardScreenHandler::new, DashboardPayload.STREAM_CODEC)
        );
    }

    public record DashboardPayload(
        BlockPos lecternPos,
        String tier,
        int population,
        int babies,
        int jobs,
        int beds,
        int happiness,
        int borderRadius,
        int claimedHomes
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, DashboardPayload> STREAM_CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.lecternPos);
                    buf.writeUtf(p.tier, 32);
                    buf.writeInt(p.population);
                    buf.writeInt(p.babies);
                    buf.writeInt(p.jobs);
                    buf.writeInt(p.beds);
                    buf.writeInt(p.happiness);
                    buf.writeInt(p.borderRadius);
                    buf.writeInt(p.claimedHomes);
                },
                buf -> new DashboardPayload(
                    buf.readBlockPos(),
                    buf.readUtf(32),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt()
                )
            );
    }
}
