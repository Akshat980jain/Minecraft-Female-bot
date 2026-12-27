package com.example.villagecharter;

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

    public record CharterActionC2S(BlockPos pos, String action) implements CustomPacketPayload {
        public static final Type<CharterActionC2S> TYPE = new Type<>(VillageCharterMod.id("charter_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, CharterActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.pos);
                    buf.writeUtf(p.action, 32);
                },
                buf -> new CharterActionC2S(buf.readBlockPos(), buf.readUtf(32))
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(CharterActionC2S.TYPE, CharterActionC2S.CODEC);
        ServerPlayNetworking.registerGlobalReceiver(CharterActionC2S.TYPE, (pkt, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> {
                if ("festival".equals(pkt.action())) {
                    VillageFestivalService.triggerFestival(level, pkt.pos(), player);
                }
                VillageCharterService.openCharterDashboard(level, player, pkt.pos());
            });
        });
    }
}
