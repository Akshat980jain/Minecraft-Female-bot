package com.yourname.villagerrelations.network;

import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.block.CradleBlock;
import com.yourname.villagerrelations.block.DoubleBedBlock;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.RelationshipState;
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
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.ai.memory.MemoryModuleType;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Server-authoritative serverbound & clientbound payloads for proposal, ceremony scheduling,
 * divorce, elections, and live screen synchronization (Sec. 4.3, 6.2, 11, 22.2).
 */
public class VRPayloads {
    private static final UUID ZERO_UUID = new UUID(0L, 0L);

    // --- Shared Sync Entry Records ---

    public record CoupleRow(
            UUID villagerA,
            UUID villagerB,
            String nameA,
            String nameB,
            int affection,
            int stateOrdinal
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, CoupleRow> STREAM_CODEC = StreamCodec.of(
                (buf, r) -> {
                    UUIDUtil.STREAM_CODEC.encode(buf, r.villagerA());
                    UUIDUtil.STREAM_CODEC.encode(buf, r.villagerB());
                    ByteBufCodecs.STRING_UTF8.encode(buf, r.nameA());
                    ByteBufCodecs.STRING_UTF8.encode(buf, r.nameB());
                    ByteBufCodecs.INT.encode(buf, r.affection());
                    ByteBufCodecs.INT.encode(buf, r.stateOrdinal());
                },
                buf -> new CoupleRow(
                        UUIDUtil.STREAM_CODEC.decode(buf),
                        UUIDUtil.STREAM_CODEC.decode(buf),
                        ByteBufCodecs.STRING_UTF8.decode(buf),
                        ByteBufCodecs.STRING_UTF8.decode(buf),
                        ByteBufCodecs.INT.decode(buf),
                        ByteBufCodecs.INT.decode(buf)
                )
        );
    }

    public record GiftHistoryRow(String giverName, String itemId, long day) {
        public static final StreamCodec<RegistryFriendlyByteBuf, GiftHistoryRow> STREAM_CODEC = StreamCodec.of(
                (buf, r) -> {
                    ByteBufCodecs.STRING_UTF8.encode(buf, r.giverName());
                    ByteBufCodecs.STRING_UTF8.encode(buf, r.itemId());
                    ByteBufCodecs.VAR_LONG.encode(buf, r.day());
                },
                buf -> new GiftHistoryRow(
                        ByteBufCodecs.STRING_UTF8.decode(buf),
                        ByteBufCodecs.STRING_UTF8.decode(buf),
                        ByteBufCodecs.VAR_LONG.decode(buf)
                )
        );
    }

    public record ResidentRow(
            UUID uuid,
            String name,
            String profession,
            int stateOrdinal,
            int standingScore,
            boolean isElder,
            boolean isMayor,
            int ageDays
    ) {
        public static final StreamCodec<RegistryFriendlyByteBuf, ResidentRow> STREAM_CODEC = StreamCodec.of(
                (buf, r) -> {
                    UUIDUtil.STREAM_CODEC.encode(buf, r.uuid());
                    ByteBufCodecs.STRING_UTF8.encode(buf, r.name());
                    ByteBufCodecs.STRING_UTF8.encode(buf, r.profession());
                    ByteBufCodecs.INT.encode(buf, r.stateOrdinal());
                    ByteBufCodecs.INT.encode(buf, r.standingScore());
                    ByteBufCodecs.BOOL.encode(buf, r.isElder());
                    ByteBufCodecs.BOOL.encode(buf, r.isMayor());
                    ByteBufCodecs.INT.encode(buf, r.ageDays());
                },
                buf -> new ResidentRow(
                        UUIDUtil.STREAM_CODEC.decode(buf),
                        ByteBufCodecs.STRING_UTF8.decode(buf),
                        ByteBufCodecs.STRING_UTF8.decode(buf),
                        ByteBufCodecs.INT.decode(buf),
                        ByteBufCodecs.INT.decode(buf),
                        ByteBufCodecs.BOOL.decode(buf),
                        ByteBufCodecs.BOOL.decode(buf),
                        ByteBufCodecs.INT.decode(buf)
                )
        );
    }

    public record HomeRow(String ownerLabel, BlockPos bedPos, boolean hasCradle, int bedOccupants) {
        public static final StreamCodec<RegistryFriendlyByteBuf, HomeRow> STREAM_CODEC = StreamCodec.of(
                (buf, r) -> {
                    ByteBufCodecs.STRING_UTF8.encode(buf, r.ownerLabel());
                    BlockPos.STREAM_CODEC.encode(buf, r.bedPos());
                    ByteBufCodecs.BOOL.encode(buf, r.hasCradle());
                    ByteBufCodecs.INT.encode(buf, r.bedOccupants());
                },
                buf -> new HomeRow(
                        ByteBufCodecs.STRING_UTF8.decode(buf),
                        BlockPos.STREAM_CODEC.decode(buf),
                        ByteBufCodecs.BOOL.decode(buf),
                        ByteBufCodecs.INT.decode(buf)
                )
        );
    }

    // --- Serverbound Payloads ---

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

    // --- Clientbound Sync Payloads ---

    public record OfficiantSyncPayload(BlockPos altarPos, List<CoupleRow> couples) implements CustomPacketPayload {
        public static final Type<OfficiantSyncPayload> TYPE =
                new Type<>(Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "officiant_sync"));
        public static final StreamCodec<RegistryFriendlyByteBuf, OfficiantSyncPayload> STREAM_CODEC = StreamCodec.of(
                (buf, p) -> {
                    BlockPos.STREAM_CODEC.encode(buf, p.altarPos());
                    ByteBufCodecs.INT.encode(buf, p.couples().size());
                    for (CoupleRow row : p.couples()) {
                        CoupleRow.STREAM_CODEC.encode(buf, row);
                    }
                },
                buf -> {
                    BlockPos pos = BlockPos.STREAM_CODEC.decode(buf);
                    int count = Math.min(256, Math.max(0, ByteBufCodecs.INT.decode(buf)));
                    List<CoupleRow> list = new ArrayList<>(count);
                    for (int i = 0; i < count; i++) {
                        list.add(CoupleRow.STREAM_CODEC.decode(buf));
                    }
                    return new OfficiantSyncPayload(pos, List.copyOf(list));
                }
        );
        @Override public Type<? extends CustomPacketPayload> type() { return TYPE; }
    }

    public record GiftSyncPayload(
            BlockPos targetPos,
            UUID targetUuid,
            String targetName,
            int affection,
            int stateOrdinal,
            UUID partnerUuid,
            String partnerName,
            List<GiftHistoryRow> history
    ) implements CustomPacketPayload {
        public static final Type<GiftSyncPayload> TYPE =
                new Type<>(Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "gift_sync"));
        public static final StreamCodec<RegistryFriendlyByteBuf, GiftSyncPayload> STREAM_CODEC = StreamCodec.of(
                (buf, p) -> {
                    BlockPos.STREAM_CODEC.encode(buf, p.targetPos());
                    UUIDUtil.STREAM_CODEC.encode(buf, p.targetUuid());
                    ByteBufCodecs.STRING_UTF8.encode(buf, p.targetName());
                    ByteBufCodecs.INT.encode(buf, p.affection());
                    ByteBufCodecs.INT.encode(buf, p.stateOrdinal());
                    UUIDUtil.STREAM_CODEC.encode(buf, p.partnerUuid());
                    ByteBufCodecs.STRING_UTF8.encode(buf, p.partnerName());
                    ByteBufCodecs.INT.encode(buf, p.history().size());
                    for (GiftHistoryRow row : p.history()) {
                        GiftHistoryRow.STREAM_CODEC.encode(buf, row);
                    }
                },
                buf -> {
                    BlockPos pos = BlockPos.STREAM_CODEC.decode(buf);
                    UUID targetUuid = UUIDUtil.STREAM_CODEC.decode(buf);
                    String targetName = ByteBufCodecs.STRING_UTF8.decode(buf);
                    int affection = ByteBufCodecs.INT.decode(buf);
                    int stateOrdinal = ByteBufCodecs.INT.decode(buf);
                    UUID partnerUuid = UUIDUtil.STREAM_CODEC.decode(buf);
                    String partnerName = ByteBufCodecs.STRING_UTF8.decode(buf);
                    int count = Math.min(64, Math.max(0, ByteBufCodecs.INT.decode(buf)));
                    List<GiftHistoryRow> history = new ArrayList<>(count);
                    for (int i = 0; i < count; i++) {
                        history.add(GiftHistoryRow.STREAM_CODEC.decode(buf));
                    }
                    return new GiftSyncPayload(pos, targetUuid, targetName, affection, stateOrdinal,
                            partnerUuid, partnerName, List.copyOf(history));
                }
        );
        @Override public Type<? extends CustomPacketPayload> type() { return TYPE; }
    }

    public record RegistrySyncPayload(
            BlockPos boardPos,
            List<ResidentRow> residents,
            List<HomeRow> homes,
            int votingTicksRemaining,
            int electionCooldown,
            String activeDecree,
            String mayorName,
            String elderName
    ) implements CustomPacketPayload {
        public static final Type<RegistrySyncPayload> TYPE =
                new Type<>(Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "registry_sync"));
        public static final StreamCodec<RegistryFriendlyByteBuf, RegistrySyncPayload> STREAM_CODEC = StreamCodec.of(
                (buf, p) -> {
                    BlockPos.STREAM_CODEC.encode(buf, p.boardPos());
                    ByteBufCodecs.INT.encode(buf, p.residents().size());
                    for (ResidentRow r : p.residents()) {
                        ResidentRow.STREAM_CODEC.encode(buf, r);
                    }
                    ByteBufCodecs.INT.encode(buf, p.homes().size());
                    for (HomeRow h : p.homes()) {
                        HomeRow.STREAM_CODEC.encode(buf, h);
                    }
                    ByteBufCodecs.INT.encode(buf, p.votingTicksRemaining());
                    ByteBufCodecs.INT.encode(buf, p.electionCooldown());
                    ByteBufCodecs.STRING_UTF8.encode(buf, p.activeDecree());
                    ByteBufCodecs.STRING_UTF8.encode(buf, p.mayorName());
                    ByteBufCodecs.STRING_UTF8.encode(buf, p.elderName());
                },
                buf -> {
                    BlockPos pos = BlockPos.STREAM_CODEC.decode(buf);
                    int rCount = Math.min(256, Math.max(0, ByteBufCodecs.INT.decode(buf)));
                    List<ResidentRow> residents = new ArrayList<>(rCount);
                    for (int i = 0; i < rCount; i++) {
                        residents.add(ResidentRow.STREAM_CODEC.decode(buf));
                    }
                    int hCount = Math.min(128, Math.max(0, ByteBufCodecs.INT.decode(buf)));
                    List<HomeRow> homes = new ArrayList<>(hCount);
                    for (int i = 0; i < hCount; i++) {
                        homes.add(HomeRow.STREAM_CODEC.decode(buf));
                    }
                    int voting = ByteBufCodecs.INT.decode(buf);
                    int cooldown = ByteBufCodecs.INT.decode(buf);
                    String decree = ByteBufCodecs.STRING_UTF8.decode(buf);
                    String mayor = ByteBufCodecs.STRING_UTF8.decode(buf);
                    String elder = ByteBufCodecs.STRING_UTF8.decode(buf);
                    return new RegistrySyncPayload(pos, List.copyOf(residents), List.copyOf(homes),
                            voting, cooldown, decree, mayor, elder);
                }
        );
        @Override public Type<? extends CustomPacketPayload> type() { return TYPE; }
    }

    // --- Helpers to Build & Send Clientbound Sync Packets ---

    public static String villagerDisplayName(Villager v) {
        if (v.hasCustomName() && v.getCustomName() != null) {
            return v.getCustomName().getString();
        }
        return "Villager " + v.getStringUUID().substring(0, 4);
    }

    public static void sendOfficiantSync(ServerPlayer player, ServerLevel level, BlockPos altarPos) {
        List<Villager> nearby = level.getEntitiesOfClass(
                Villager.class,
                new AABB(altarPos).inflate(32.0),
                v -> !v.isBaby()
        );
        Set<String> seenPairs = new HashSet<>();
        List<CoupleRow> rows = new ArrayList<>();

        for (Villager a : nearby) {
            RelationshipComponent ca = RelationshipComponent.get(a);
            UUID partnerId = ca.getState() == RelationshipState.MARRIED ? ca.getSpouseUuid() : ca.getCourtingUuid();
            if (partnerId == null) continue;
            if (!(level.getEntity(partnerId) instanceof Villager b)) continue;

            String pairKey = a.getUUID().toString().compareTo(b.getUUID().toString()) < 0
                    ? a.getUUID() + "|" + b.getUUID()
                    : b.getUUID() + "|" + a.getUUID();
            if (!seenPairs.add(pairKey)) continue;

            rows.add(new CoupleRow(
                    a.getUUID(),
                    b.getUUID(),
                    villagerDisplayName(a),
                    villagerDisplayName(b),
                    Math.max(ca.getAffection(), RelationshipComponent.get(b).getAffection()),
                    ca.getState().getOrdinalId()
            ));
        }

        // Priority: ENGAGED first, then COURTING, then MARRIED
        rows.sort(Comparator.comparingInt((CoupleRow r) -> switch (RelationshipState.fromOrdinal(r.stateOrdinal())) {
            case ENGAGED -> 0;
            case COURTING -> 1;
            case MARRIED -> 2;
            default -> 3;
        }).thenComparingInt(r -> -r.affection()));

        ServerPlayNetworking.send(player, new OfficiantSyncPayload(altarPos, rows));
    }

    public static void sendGiftSync(ServerPlayer player, ServerLevel level, Villager target) {
        RelationshipComponent rc = RelationshipComponent.get(target);
        UUID partnerId = rc.getState() == RelationshipState.MARRIED ? rc.getSpouseUuid() : rc.getCourtingUuid();
        String partnerName = "";
        if (partnerId != null && level.getEntity(partnerId) instanceof Villager partner) {
            partnerName = villagerDisplayName(partner);
        }
        List<GiftHistoryRow> history = rc.getGiftLog().stream()
                .map(e -> new GiftHistoryRow(e.giverName(), e.itemId(), e.day()))
                .toList();

        ServerPlayNetworking.send(player, new GiftSyncPayload(
                target.blockPosition(),
                target.getUUID(),
                villagerDisplayName(target),
                rc.getAffection(),
                rc.getState().getOrdinalId(),
                partnerId != null ? partnerId : ZERO_UUID,
                partnerName,
                history
        ));
    }

    public static void sendRegistrySync(ServerPlayer player, ServerLevel level, BlockPos boardPos) {
        List<Villager> villagers = level.getEntitiesOfClass(
                Villager.class,
                new AABB(boardPos).inflate(48.0),
                v -> true
        );
        StandingLedger ledger = StandingLedger.forVillage(level, boardPos);
        ledger.rebuildEntries(villagers);

        List<ResidentRow> residents = new ArrayList<>();
        String mayorName = "None";
        String elderName = "None";

        for (StandingLedger.RegistryEntry entry : ledger.getRegistryEntries()) {
            residents.add(new ResidentRow(
                    entry.uuid(),
                    entry.name(),
                    entry.profession().replace("minecraft:", "").replace("villagerrelations:", ""),
                    entry.maritalStatus().getOrdinalId(),
                    entry.standingScore(),
                    entry.isElder(),
                    entry.isMayor(),
                    entry.ageDays()
            ));
            if (entry.isMayor()) mayorName = entry.name();
            if (entry.isElder()) elderName = entry.name();
        }

        // Collect family home entries from villagers with claimed DoubleBeds / HOME memories
        Set<BlockPos> seenBeds = new HashSet<>();
        List<HomeRow> homes = new ArrayList<>();
        for (Villager v : villagers) {
            RelationshipComponent rc = RelationshipComponent.get(v);
            BlockPos homePos = rc.getProvisionalDoubleBedPos();
            if (homePos == null) {
                var mem = v.getBrain().getMemory(MemoryModuleType.HOME);
                if (mem.isPresent()) {
                    homePos = mem.get().pos();
                }
            }
            if (homePos == null || !seenBeds.add(homePos)) continue;
            boolean isDouble = level.getBlockState(homePos).getBlock() instanceof DoubleBedBlock;
            boolean hasCradle = CradleBlock.findUnclaimedCradleInHome(level, homePos) != null;
            int occupants = rc.getSpouseUuid() != null ? 2 : 1;
            String label = villagerDisplayName(v) + (isDouble ? " (Double)" : " (Bed)");
            homes.add(new HomeRow(label, homePos, hasCradle, occupants));
        }

        ServerPlayNetworking.send(player, new RegistrySyncPayload(
                boardPos,
                residents,
                homes,
                ledger.getVotingTicksRemaining(),
                ledger.getElectionCooldown(),
                ledger.getActiveDecree(),
                mayorName,
                elderName
        ));
    }

    public static void register() {
        PayloadTypeRegistry.serverboundPlay().register(ProposePayload.TYPE, ProposePayload.STREAM_CODEC);
        PayloadTypeRegistry.serverboundPlay().register(ScheduleCeremonyPayload.TYPE, ScheduleCeremonyPayload.STREAM_CODEC);
        PayloadTypeRegistry.serverboundPlay().register(DivorceConfirmPayload.TYPE, DivorceConfirmPayload.STREAM_CODEC);
        PayloadTypeRegistry.serverboundPlay().register(CallElectionPayload.TYPE, CallElectionPayload.STREAM_CODEC);

        PayloadTypeRegistry.clientboundPlay().register(OfficiantSyncPayload.TYPE, OfficiantSyncPayload.STREAM_CODEC);
        PayloadTypeRegistry.clientboundPlay().register(GiftSyncPayload.TYPE, GiftSyncPayload.STREAM_CODEC);
        PayloadTypeRegistry.clientboundPlay().register(RegistrySyncPayload.TYPE, RegistrySyncPayload.STREAM_CODEC);

        ServerPlayNetworking.registerGlobalReceiver(ProposePayload.TYPE, (payload, ctx) -> ctx.server().execute(() -> {
            if (ctx.player().level() instanceof ServerLevel level
                    && level.getEntity(payload.villagerA()) instanceof Villager a
                    && level.getEntity(payload.villagerB()) instanceof Villager b) {
                RelationshipComponent.get(a).tryPropose(a, b);
                sendGiftSync(ctx.player(), level, a);
                sendOfficiantSync(ctx.player(), level, a.blockPosition());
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
            if (ctx.player().level() instanceof ServerLevel level) {
                sendOfficiantSync(ctx.player(), level, payload.altarPos());
            }
        }));

        ServerPlayNetworking.registerGlobalReceiver(DivorceConfirmPayload.TYPE, (payload, ctx) -> ctx.server().execute(() -> {
            if (ctx.player().level() instanceof ServerLevel level
                    && level.getEntity(payload.villagerA()) instanceof Villager a
                    && level.getEntity(payload.villagerB()) instanceof Villager b) {
                RelationshipComponent.divorce(a, b, level.getOverworldClockTime() / 24000L, payload.reason());
                sendGiftSync(ctx.player(), level, a);
                sendOfficiantSync(ctx.player(), level, a.blockPosition());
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
                sendRegistrySync(ctx.player(), level, payload.boardPos());
            }
        }));
    }

    public static boolean isZeroUuid(UUID uuid) {
        return uuid == null || ZERO_UUID.equals(uuid);
    }
}
