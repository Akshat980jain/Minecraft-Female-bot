package com.example.grandarchitect;

import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.core.BlockPos;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

public final class ModPayloads {
    private ModPayloads() {}

    public record ArchitectActionC2S(
        BlockPos tablePos,
        String action,
        String blueprintId,
        int originX,
        int originY,
        int originZ,
        String facing
    ) implements CustomPacketPayload {
        public static final Type<ArchitectActionC2S> TYPE = new Type<>(GrandArchitectMod.id("architect_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, ArchitectActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.tablePos);
                    buf.writeUtf(p.action, 32);
                    buf.writeUtf(p.blueprintId, 128);
                    buf.writeInt(p.originX);
                    buf.writeInt(p.originY);
                    buf.writeInt(p.originZ);
                    buf.writeUtf(p.facing, 4);
                },
                buf -> new ArchitectActionC2S(
                    buf.readBlockPos(),
                    buf.readUtf(32),
                    buf.readUtf(128),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readInt(),
                    buf.readUtf(4)
                )
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record MasonActionC2S(int entityId, String action) implements CustomPacketPayload {
        public static final Type<MasonActionC2S> TYPE = new Type<>(GrandArchitectMod.id("mason_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, MasonActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeInt(p.entityId);
                    buf.writeUtf(p.action, 32);
                },
                buf -> new MasonActionC2S(buf.readInt(), buf.readUtf(32))
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(ArchitectActionC2S.TYPE, ArchitectActionC2S.CODEC);
        PayloadTypeRegistry.serverboundPlay().register(MasonActionC2S.TYPE, MasonActionC2S.CODEC);

        ServerPlayNetworking.registerGlobalReceiver(ArchitectActionC2S.TYPE, (payload, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel serverLevel)) return;
            context.server().execute(() -> ProjectScheduler.handleAction(serverLevel, player, payload));
        });

        ServerPlayNetworking.registerGlobalReceiver(MasonActionC2S.TYPE, (payload, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel serverLevel)) return;
            context.server().execute(() -> ProjectScheduler.handleMasonAction(serverLevel, player, payload));
        });
    }

    public static void registerClient() {
        // Reserved for future live telemetry pushes
    }
}
