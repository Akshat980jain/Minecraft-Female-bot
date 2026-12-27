package com.example.villageworkforce;

import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.world.inventory.MenuType;

public final class ModScreenHandlers {
    public record WorkstationOpenPayload(
        BlockPos pos,
        String specialistId,
        boolean active,
        int cyclesCompleted,
        String lastStatus,
        String paramsPacked
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkstationOpenPayload> STREAM_CODEC =
            StreamCodec.composite(
                BlockPos.STREAM_CODEC, WorkstationOpenPayload::pos,
                ByteBufCodecs.STRING_UTF8, WorkstationOpenPayload::specialistId,
                ByteBufCodecs.BOOL, WorkstationOpenPayload::active,
                ByteBufCodecs.VAR_INT, WorkstationOpenPayload::cyclesCompleted,
                ByteBufCodecs.STRING_UTF8, WorkstationOpenPayload::lastStatus,
                ByteBufCodecs.STRING_UTF8, WorkstationOpenPayload::paramsPacked,
                WorkstationOpenPayload::new
            );
    }

    public record WorkerOpenPayload(
        int entityId,
        String workerName,
        String specialistId,
        boolean paused,
        String stationLabel,
        String statusText
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkerOpenPayload> STREAM_CODEC =
            StreamCodec.composite(
                ByteBufCodecs.VAR_INT, WorkerOpenPayload::entityId,
                ByteBufCodecs.STRING_UTF8, WorkerOpenPayload::workerName,
                ByteBufCodecs.STRING_UTF8, WorkerOpenPayload::specialistId,
                ByteBufCodecs.BOOL, WorkerOpenPayload::paused,
                ByteBufCodecs.STRING_UTF8, WorkerOpenPayload::stationLabel,
                ByteBufCodecs.STRING_UTF8, WorkerOpenPayload::statusText,
                WorkerOpenPayload::new
            );
    }

    public static MenuType<SpecialistWorkstationScreenHandler> WORKSTATION_HANDLER;
    public static MenuType<SpecialistWorkerScreenHandler> WORKER_HANDLER;

    private ModScreenHandlers() {}

    public static void registerAll() {
        WORKSTATION_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWorkforceMod.id("workstation"),
            new ExtendedMenuType<>(SpecialistWorkstationScreenHandler::new, WorkstationOpenPayload.STREAM_CODEC)
        );
        WORKER_HANDLER = Registry.register(
            BuiltInRegistries.MENU,
            VillageWorkforceMod.id("worker"),
            new ExtendedMenuType<>(SpecialistWorkerScreenHandler::new, WorkerOpenPayload.STREAM_CODEC)
        );
    }
}
