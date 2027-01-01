package com.example.villagewatch;

import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;

public final class ModPayloads {
    private ModPayloads() {}

    public record WatchActionC2S(BlockPos anchor, int entityId, String action, int value) implements CustomPacketPayload {
        public static final Type<WatchActionC2S> TYPE = new Type<>(VillageWatchMod.id("watch_action"));
        public static final StreamCodec<RegistryFriendlyByteBuf, WatchActionC2S> CODEC =
            StreamCodec.of(
                (buf, p) -> {
                    buf.writeBlockPos(p.anchor);
                    buf.writeInt(p.entityId);
                    buf.writeUtf(p.action, 32);
                    buf.writeInt(p.value);
                },
                buf -> new WatchActionC2S(buf.readBlockPos(), buf.readInt(), buf.readUtf(32), buf.readInt())
            );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record OpenGuideS2C() implements CustomPacketPayload {
        public static final Type<OpenGuideS2C> TYPE = new Type<>(VillageWatchMod.id("open_guide"));
        public static final StreamCodec<RegistryFriendlyByteBuf, OpenGuideS2C> CODEC =
            StreamCodec.of((buf, p) -> {}, buf -> new OpenGuideS2C());

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.clientboundPlay().register(OpenGuideS2C.TYPE, OpenGuideS2C.CODEC);
        PayloadTypeRegistry.serverboundPlay().register(WatchActionC2S.TYPE, WatchActionC2S.CODEC);
        ServerPlayNetworking.registerGlobalReceiver(WatchActionC2S.TYPE, (pkt, context) -> {
            ServerPlayer player = context.player();
            if (!(player.level() instanceof ServerLevel level)) return;
            context.server().execute(() -> {
                switch (pkt.action()) {
                    case "rally" -> {
                        WatchPatrolService.rallyGuardsNear(level, pkt.anchor(), player, false);
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "horn" -> {
                        if (!SoundEvents.GOAT_HORN_SOUND_VARIANTS.isEmpty()) {
                            level.playSound(null, pkt.anchor(), SoundEvents.GOAT_HORN_SOUND_VARIANTS.get(0).value(), SoundSource.PLAYERS, 1.0f, 1.0f);
                        }
                        level.sendParticles(ParticleTypes.NOTE, pkt.anchor().getX() + 0.5, pkt.anchor().getY() + 2.0, pkt.anchor().getZ() + 0.5, 8, 0.8, 0.3, 0.8, 0.05);
                        WatchPatrolService.rallyGuardsNear(level, pkt.anchor(), player, true);
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "patrol_radius" -> {
                        VillageWatchMod.PATROL_RADIUS = Math.max(12, Math.min(48, VillageWatchMod.PATROL_RADIUS + pkt.value()));
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "toggle_dusk" -> {
                        VillageWatchMod.ENABLE_DUSK_PATROLS = !VillageWatchMod.ENABLE_DUSK_PATROLS;
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "toggle_sparring" -> {
                        VillageWatchMod.ENABLE_TRAINING_SPARRING = !VillageWatchMod.ENABLE_TRAINING_SPARRING;
                        VillageWatchMod.openWatchCaptainPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "serve_warmth" -> {
                        TavernHearthService.serveWarmthAround(level, pkt.anchor(), player);
                        VillageWatchMod.openInnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "stew_duration" -> {
                        VillageWatchMod.STEW_WARMTH_SECONDS = Math.max(10, Math.min(180, VillageWatchMod.STEW_WARMTH_SECONDS + pkt.value()));
                        VillageWatchMod.openInnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    case "toggle_gathering" -> {
                        VillageWatchMod.ENABLE_EVENING_GATHERINGS = !VillageWatchMod.ENABLE_EVENING_GATHERINGS;
                        VillageWatchMod.openInnkeeperPanel(level, player, pkt.anchor(), pkt.entityId());
                    }
                    default -> {}
                }
            });
        });
    }
}
