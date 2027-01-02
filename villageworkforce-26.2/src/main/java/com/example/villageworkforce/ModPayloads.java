package com.example.villageworkforce;

import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.core.BlockPos;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class ModPayloads {
    public record WorkstationActionC2S(
        BlockPos pos,
        String specialistId,
        String action,
        String key,
        String value
    ) implements CustomPacketPayload {
        public static final Type<WorkstationActionC2S> ID =
            new Type<>(VillageWorkforceMod.id("workstation_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkstationActionC2S> CODEC =
            StreamCodec.composite(
                BlockPos.STREAM_CODEC, WorkstationActionC2S::pos,
                ByteBufCodecs.STRING_UTF8, WorkstationActionC2S::specialistId,
                ByteBufCodecs.STRING_UTF8, WorkstationActionC2S::action,
                ByteBufCodecs.STRING_UTF8, WorkstationActionC2S::key,
                ByteBufCodecs.STRING_UTF8, WorkstationActionC2S::value,
                WorkstationActionC2S::new
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return ID;
        }
    }

    public record WorkerActionC2S(int entityId, String action) implements CustomPacketPayload {
        public static final Type<WorkerActionC2S> ID =
            new Type<>(VillageWorkforceMod.id("worker_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkerActionC2S> CODEC =
            StreamCodec.composite(
                ByteBufCodecs.VAR_INT, WorkerActionC2S::entityId,
                ByteBufCodecs.STRING_UTF8, WorkerActionC2S::action,
                WorkerActionC2S::new
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return ID;
        }
    }

    public record WorkstationSyncS2C(ModScreenHandlers.WorkstationOpenPayload snapshot) implements CustomPacketPayload {
        public static final Type<WorkstationSyncS2C> ID =
            new Type<>(VillageWorkforceMod.id("workstation_sync"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkstationSyncS2C> CODEC =
            StreamCodec.composite(
                ModScreenHandlers.WorkstationOpenPayload.STREAM_CODEC, WorkstationSyncS2C::snapshot,
                WorkstationSyncS2C::new
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return ID;
        }
    }

    public record WorkerSyncS2C(ModScreenHandlers.WorkerOpenPayload snapshot) implements CustomPacketPayload {
        public static final Type<WorkerSyncS2C> ID =
            new Type<>(VillageWorkforceMod.id("worker_sync"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WorkerSyncS2C> CODEC =
            StreamCodec.composite(
                ModScreenHandlers.WorkerOpenPayload.STREAM_CODEC, WorkerSyncS2C::snapshot,
                WorkerSyncS2C::new
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return ID;
        }
    }

    private ModPayloads() {}

    public static void registerAll() {
        PayloadTypeRegistry.serverboundPlay().register(WorkstationActionC2S.ID, WorkstationActionC2S.CODEC);
        PayloadTypeRegistry.serverboundPlay().register(WorkerActionC2S.ID, WorkerActionC2S.CODEC);
        PayloadTypeRegistry.clientboundPlay().register(WorkstationSyncS2C.ID, WorkstationSyncS2C.CODEC);
        PayloadTypeRegistry.clientboundPlay().register(WorkerSyncS2C.ID, WorkerSyncS2C.CODEC);

        ServerPlayNetworking.registerGlobalReceiver(WorkstationActionC2S.ID, (payload, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> WorkforceTaskEngine.handleWorkstationAction(level, player, payload));
        });

        ServerPlayNetworking.registerGlobalReceiver(WorkerActionC2S.ID, (payload, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> WorkforceTaskEngine.handleWorkerAction(level, player, payload));
        });
    }
}
