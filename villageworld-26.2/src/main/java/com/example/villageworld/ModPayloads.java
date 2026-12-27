package com.example.villageworld;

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

    public record WorldActionC2S(BlockPos anchor, int entityId, String action, int value) implements CustomPacketPayload {
        public static final Type<WorldActionC2S> TYPE = new Type<>(VillageWorldMod.id("world_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WorldActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeUtf(p.action, 32);
                    buf.writeInt(p.value);
                },
                buf -> new WorldActionC2S(buf.readBlockPos(), buf.readInt(), buf.readUtf(32), buf.readInt())
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(WorldActionC2S.TYPE, WorldActionC2S.CODEC);
        ServerPlayNetworking.registerGlobalReceiver(WorldActionC2S.TYPE, (pkt, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> {
                switch (pkt.action()) {
                    case "herd" -> {
                        BarnkeeperService.herdAnimalsToward(level, pkt.anchor(), player);
                        VillageWorldMod.openBarnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "herd_radius" -> {
                        VillageWorldMod.HERD_RADIUS = Math.max(10, Math.min(36, VillageWorldMod.HERD_RADIUS + pkt.value()));
                        VillageWorldMod.openBarnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "toggle_pets" -> {
                        VillageWorldMod.ENABLE_NAMED_PETS = !VillageWorldMod.ENABLE_NAMED_PETS;
                        VillageWorldMod.openBarnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "survey_roads" -> {
                        RoadPlannerService.planRoadsAround(level, pkt.anchor(), player);
                        VillageWorldMod.openBarnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    default -> {}
                }
            });
        });
    }
}
