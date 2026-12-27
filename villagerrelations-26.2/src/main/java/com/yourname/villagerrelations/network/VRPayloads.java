package com.yourname.villagerrelations.network;

import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.StandingLedger;
import com.yourname.villagerrelations.profession.OfficiantBrain;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.core.BlockPos;
import net.minecraft.core.UUIDUtil;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

import java.util.List;
import java.util.UUID;

/**
 * Server-authoritative serverbound payloads for proposal, ceremony scheduling, divorce, and elections.
 */
public class VRPayloads {
    public record ProposePayload(UUID villagerA, UUID villagerB) implements CustomPacketPayload {
        public static final Type<ProposePayload> TYPE =
                new Type<>(Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "propose"));
        public static final StreamCodec<RegistryFriendlyByteBuf, ProposePayload> STREAM_CODEC = StreamCodec.composite(
                UUIDUtil.STREAM_CODEC, ProposePayload::villagerA,
                UUIDUtil.STREAM_CODEC, ProposePayload::villagerB,
                ProposePayload::new
        );
        @Override public Type<? extends CustomPacketPayload> type() { return TYPE; }
    }

    public record ScheduleCeremonyPayload(UUID villagerA, UUID villagerB, BlockPos altarPos,
                                          int scheduleSlot, int ringTier) implements CustomPacketPayload {
        public static final Type<ScheduleCeremonyPayload> TYPE =
                new Type<>(Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "schedule_ceremony"));
        public static final StreamCodec<RegistryFriendlyByteBuf, ScheduleCeremonyPayload> STREAM_CODEC = StreamCodec.composite(
                UUIDUtil.STREAM_CODEC, ScheduleCeremonyPayload::villagerA,
                UUIDUtil.STREAM_CODEC, ScheduleCeremonyPayload::villagerB,
                BlockPos.STREAM_CODEC, ScheduleCeremonyPayload::altarPos,
                ByteBufCodecs.INT, ScheduleCeremonyPayload::scheduleSlot,
                ByteBufCodecs.INT, ScheduleCeremonyPayload::ringTier,
                ScheduleCeremonyPayload::new
        );
        @Override public Type<? extends CustomPacketPayload> type() { return TYPE; }
    }

    public record DivorceConfirmPayload(UUID villagerA, UUID villagerB, String reason) implements CustomPacketPayload {
        public static final Type<DivorceConfirmPayload> TYPE =
                new Type<>(Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "divorce_confirm"));
        public static final StreamCodec<RegistryFriendlyByteBuf, DivorceConfirmPayload> STREAM_CODEC = StreamCodec.composite(
                UUIDUtil.STREAM_CODEC, DivorceConfirmPayload::villagerA,
                UUIDUtil.STREAM_CODEC, DivorceConfirmPayload::villagerB,
                ByteBufCodecs.STRING_UTF8, DivorceConfirmPayload::reason,
                DivorceConfirmPayload::new
        );
        @Override public Type<? extends CustomPacketPayload> type() { return TYPE; }
    }

    public record CallElectionPayload(BlockPos boardPos) implements CustomPacketPayload {
        public static final Type<CallElectionPayload> TYPE =
                new Type<>(Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "call_election"));
        public static final StreamCodec<RegistryFriendlyByteBuf, CallElectionPayload> STREAM_CODEC = StreamCodec.composite(
                BlockPos.STREAM_CODEC, CallElectionPayload::boardPos,
                CallElectionPayload::new
        );
        @Override public Type<? extends CustomPacketPayload> type() { return TYPE; }
    }

    public static void register() {
        PayloadTypeRegistry.serverboundPlay().register(ProposePayload.TYPE, ProposePayload.STREAM_CODEC);
        PayloadTypeRegistry.serverboundPlay().register(ScheduleCeremonyPayload.TYPE, ScheduleCeremonyPayload.STREAM_CODEC);
        PayloadTypeRegistry.serverboundPlay().register(DivorceConfirmPayload.TYPE, DivorceConfirmPayload.STREAM_CODEC);
        PayloadTypeRegistry.serverboundPlay().register(CallElectionPayload.TYPE, CallElectionPayload.STREAM_CODEC);

        ServerPlayNetworking.registerGlobalReceiver(ProposePayload.TYPE, (payload, ctx) -> ctx.server().execute(() -> {
            if (ctx.player().level() instanceof ServerLevel level
                    && level.getEntity(payload.villagerA()) instanceof Villager a
                    && level.getEntity(payload.villagerB()) instanceof Villager b) {
                RelationshipComponent.get(a).tryPropose(a, b);
            }
        }));

        ServerPlayNetworking.registerGlobalReceiver(ScheduleCeremonyPayload.TYPE, (payload, ctx) -> ctx.server().execute(() -> {
            int ringBonus = switch (payload.ringTier()) {
                case 2 -> 5; // Diamond
                case 1 -> 2; // Gold
                default -> 0; // Iron
            };
            OfficiantBrain.queueCeremony(payload.villagerA(), payload.villagerB(),
                    payload.altarPos(), ringBonus, ctx.player().getUUID());
        }));

        ServerPlayNetworking.registerGlobalReceiver(DivorceConfirmPayload.TYPE, (payload, ctx) -> ctx.server().execute(() -> {
            if (ctx.player().level() instanceof ServerLevel level
                    && level.getEntity(payload.villagerA()) instanceof Villager a
                    && level.getEntity(payload.villagerB()) instanceof Villager b) {
                RelationshipComponent.divorce(a, b, level.getOverworldClockTime() / 24000L, payload.reason());
            }
        }));

        ServerPlayNetworking.registerGlobalReceiver(CallElectionPayload.TYPE, (payload, ctx) -> ctx.server().execute(() -> {
            if (ctx.player().level() instanceof ServerLevel level) {
                List<Villager> villagers = level.getEntitiesOfClass(
                        Villager.class,
                        new AABB(payload.boardPos()).inflate(48.0),
                        v -> true
                );
                StandingLedger ledger = StandingLedger.forVillage(level, payload.boardPos());
                ledger.startElection(villagers);
            }
        }));
    }
}
