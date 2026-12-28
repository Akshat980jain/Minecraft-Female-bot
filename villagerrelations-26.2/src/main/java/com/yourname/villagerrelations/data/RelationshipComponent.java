package com.yourname.villagerrelations.data;

import com.mojang.serialization.Codec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.core.UUIDUtil;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.npc.villager.VillagerProfession;

import java.util.*;

/**
 * Single source of truth for per-villager relationship state, SynchedEntityData sync,
 * Codec persistence ("RelationshipData"), and state machine transitions (Sec. 2 & Sec. 3).
 */
public class RelationshipComponent {
    public static final String NBT_KEY = "RelationshipData";
    public static final int GIFT_LOG_CAP = 10;
    public static final int STANDING_HISTORY_CAP = 20;

    // Synced fields registered in VillagerEntityMixin.defineSynchedData (Sec. 2)
    public static final EntityDataAccessor<Integer> RELATIONSHIP_STATE =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);
    public static final EntityDataAccessor<Integer> AFFECTION_LEVEL =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);
    public static final EntityDataAccessor<String> SPOUSE_UUID =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.STRING);
    public static final EntityDataAccessor<String> COURTING_UUID =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.STRING);
    public static final EntityDataAccessor<Long> MARRIAGE_DAY =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.LONG);
    public static final EntityDataAccessor<Integer> STANDING_SCORE =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);
    public static final EntityDataAccessor<Long> WIDOWED_SINCE =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.LONG);
    public static final EntityDataAccessor<Boolean> CEREMONY_POSE =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);
    public static final EntityDataAccessor<Boolean> BED_DOUBLE_OCCUPANT =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);
    public static final EntityDataAccessor<Boolean> IS_ELDER =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);
    public static final EntityDataAccessor<Boolean> IS_MAYOR =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);

    private static final Map<UUID, RelationshipComponent> SERVER_CACHE = new HashMap<>();

    public record GiftEntry(UUID giver, String giverName, String itemId, long day) {
        public static final Codec<GiftEntry> CODEC = RecordCodecBuilder.create(inst -> inst.group(
                UUIDUtil.CODEC.fieldOf("giver").forGetter(GiftEntry::giver),
                Codec.STRING.fieldOf("giverName").forGetter(GiftEntry::giverName),
                Codec.STRING.fieldOf("item").forGetter(GiftEntry::itemId),
                Codec.LONG.fieldOf("day").forGetter(GiftEntry::day)
        ).apply(inst, GiftEntry::new));
    }

    public record StandingEntry(int delta, String reason, long day) {
        public static final Codec<StandingEntry> CODEC = RecordCodecBuilder.create(inst -> inst.group(
                Codec.INT.fieldOf("delta").forGetter(StandingEntry::delta),
                Codec.STRING.fieldOf("reason").forGetter(StandingEntry::reason),
                Codec.LONG.fieldOf("day").forGetter(StandingEntry::day)
        ).apply(inst, StandingEntry::new));
    }

    public record PairAffectionEntry(UUID uuid, int value) {
        public static final Codec<PairAffectionEntry> CODEC = RecordCodecBuilder.create(inst -> inst.group(
                UUIDUtil.CODEC.fieldOf("uuid").forGetter(PairAffectionEntry::uuid),
                Codec.INT.fieldOf("value").forGetter(PairAffectionEntry::value)
        ).apply(inst, PairAffectionEntry::new));
    }

    public record Counters(
            int mourningTicksRemaining,
            boolean isElder,
            boolean isMayor,
            long lastInteractionDay,
            long lastWorkRewardDay,
            int daysIdle,
            int daysLowAffection,
            long totalTicksAlive
    ) {
        public static final Codec<Counters> CODEC = RecordCodecBuilder.create(inst -> inst.group(
                Codec.INT.optionalFieldOf("mourningTicksRemaining", 0).forGetter(Counters::mourningTicksRemaining),
                Codec.BOOL.optionalFieldOf("isElder", false).forGetter(Counters::isElder),
                Codec.BOOL.optionalFieldOf("isMayor", false).forGetter(Counters::isMayor),
                Codec.LONG.optionalFieldOf("lastInteractionDay", 0L).forGetter(Counters::lastInteractionDay),
                Codec.LONG.optionalFieldOf("lastWorkRewardDay", -1L).forGetter(Counters::lastWorkRewardDay),
                Codec.INT.optionalFieldOf("daysIdle", 0).forGetter(Counters::daysIdle),
                Codec.INT.optionalFieldOf("daysLowAffection", 0).forGetter(Counters::daysLowAffection),
                Codec.LONG.optionalFieldOf("totalTicksAlive", 0L).forGetter(Counters::totalTicksAlive)
        ).apply(inst, Counters::new));
    }

    public record SerializedData(
            int state,
            int affection,
            Optional<UUID> spouseUuid,
            Optional<UUID> courtingUuid,
            List<GiftEntry> giftLog,
            List<PairAffectionEntry> pairAffection,
            long marriageDay,
            int anniversaryCount,
            int standingScore,
            List<StandingEntry> standingHistory,
            long widowedSince,
            Counters counters
    ) {}

    public static final Codec<SerializedData> CODEC = RecordCodecBuilder.create(inst -> inst.group(
            Codec.INT.optionalFieldOf("state", 0).forGetter(SerializedData::state),
            Codec.INT.optionalFieldOf("affection", 0).forGetter(SerializedData::affection),
            UUIDUtil.CODEC.optionalFieldOf("spouseUuid").forGetter(SerializedData::spouseUuid),
            UUIDUtil.CODEC.optionalFieldOf("courtingUuid").forGetter(SerializedData::courtingUuid),
            GiftEntry.CODEC.listOf().optionalFieldOf("giftLog", List.of()).forGetter(SerializedData::giftLog),
            PairAffectionEntry.CODEC.listOf().optionalFieldOf("pairAffection", List.of()).forGetter(SerializedData::pairAffection),
            Codec.LONG.optionalFieldOf("marriageDay", -1L).forGetter(SerializedData::marriageDay),
            Codec.INT.optionalFieldOf("anniversaryCount", 0).forGetter(SerializedData::anniversaryCount),
            Codec.INT.optionalFieldOf("standingScore", 0).forGetter(SerializedData::standingScore),
            StandingEntry.CODEC.listOf().optionalFieldOf("standingHistory", List.of()).forGetter(SerializedData::standingHistory),
            Codec.LONG.optionalFieldOf("widowedSince", -1L).forGetter(SerializedData::widowedSince),
            Counters.CODEC.optionalFieldOf("counters", new Counters(0, false, false, 0L, -1L, 0, 0, 0L))
                    .forGetter(SerializedData::counters)
    ).apply(inst, SerializedData::new));

    private RelationshipState state = RelationshipState.SINGLE;
    private int affection = 0;
    private UUID spouseUuid = null;
    private UUID courtingUuid = null;
    private final Deque<GiftEntry> giftLog = new ArrayDeque<>();
    private final Map<UUID, Integer> pairAffection = new HashMap<>();
    private long marriageDay = -1L;
    private int anniversaryCount = 0;
    private int standingScore = 0;
    private final Deque<StandingEntry> standingHistory = new ArrayDeque<>();
    private long widowedSince = -1L;
    private int mourningTicksRemaining = 0;
    private boolean isElder = false;
    private boolean isMayor = false;
    private long lastInteractionDay = 0L;
    private long lastWorkRewardDay = -1L;
    private int daysIdle = 0;
    private int daysLowAffection = 0;
    private long totalTicksAlive = 0L;
    private BlockPos provisionalDoubleBedPos = null;
    private BlockPos lastGravePos = null;

    public static RelationshipComponent get(Villager villager) {
        return SERVER_CACHE.computeIfAbsent(villager.getUUID(), id -> new RelationshipComponent());
    }

    public static void evict(UUID uuid) {
        if (uuid != null) {
            SERVER_CACHE.remove(uuid);
        }
    }

    public static void clearCache() {
        SERVER_CACHE.clear();
    }

    public static void initTrackedData(SynchedEntityData.Builder builder) {
        builder.define(RELATIONSHIP_STATE, RelationshipState.SINGLE.getOrdinalId());
        builder.define(AFFECTION_LEVEL, 0);
        builder.define(SPOUSE_UUID, "");
        builder.define(COURTING_UUID, "");
        builder.define(MARRIAGE_DAY, -1L);
        builder.define(STANDING_SCORE, 0);
        builder.define(WIDOWED_SINCE, -1L);
        builder.define(CEREMONY_POSE, false);
        builder.define(BED_DOUBLE_OCCUPANT, false);
        builder.define(IS_ELDER, false);
        builder.define(IS_MAYOR, false);
    }

    public void syncToTracker(Villager villager) {
        SynchedEntityData tracker = villager.getEntityData();
        tracker.set(RELATIONSHIP_STATE, state.getOrdinalId());
        tracker.set(AFFECTION_LEVEL, affection);
        tracker.set(SPOUSE_UUID, spouseUuid != null ? spouseUuid.toString() : "");
        tracker.set(COURTING_UUID, courtingUuid != null ? courtingUuid.toString() : "");
        tracker.set(MARRIAGE_DAY, marriageDay);
        tracker.set(STANDING_SCORE, standingScore);
        tracker.set(WIDOWED_SINCE, widowedSince);
        tracker.set(IS_ELDER, isElder);
        tracker.set(IS_MAYOR, isMayor);
    }

    // --- State Machine Transitions (Single source of truth, Sec. 3) ---

    public boolean giveGift(Villager target, Villager giverVillager, UUID giverUuid,
                            String giverName, Identifier itemId, long currentDay) {
        VRConfig cfg = VRConfig.get();
        Integer boost = cfg.gifts.get(itemId.toString());
        if (boost == null || boost <= 0) {
            return false;
        }
        if (state == RelationshipState.MARRIED || state == RelationshipState.WIDOWED) {
            return false;
        }
        if (cfg.standing.minStandingToCourt > 0 && standingScore < cfg.standing.minStandingToCourt) {
            return false;
        }

        int pairVal = Math.min(100, pairAffection.getOrDefault(giverUuid, 0) + boost);
        pairAffection.put(giverUuid, pairVal);
        this.affection = pairVal;
        this.lastInteractionDay = currentDay;

        giftLog.addFirst(new GiftEntry(giverUuid, giverName, itemId.toString(), currentDay));
        while (giftLog.size() > GIFT_LOG_CAP) {
            giftLog.removeLast();
        }

        if (giverVillager != null && areAdultsAndNotRelated(target, giverVillager)) {
            RelationshipComponent giverComp = get(giverVillager);
            giverComp.pairAffection.put(target.getUUID(), pairVal);
            giverComp.affection = pairVal;
            giverComp.lastInteractionDay = currentDay;

            if (state == RelationshipState.SINGLE && giverComp.state == RelationshipState.SINGLE
                    && pairVal >= cfg.affection.courtingThreshold) {
                transitionToCourting(target, giverVillager, giverComp);
            } else if ((state == RelationshipState.COURTING || state == RelationshipState.SINGLE)
                    && pairVal >= cfg.affection.engagementThreshold) {
                this.courtingUuid = giverVillager.getUUID();
                giverComp.courtingUuid = target.getUUID();
            }
            giverComp.syncToTracker(giverVillager);
        }

        syncToTracker(target);
        return true;
    }

    public boolean tryPropose(Villager a, Villager b) {
        VRConfig cfg = VRConfig.get();
        RelationshipComponent ca = get(a);
        RelationshipComponent cb = get(b);
        if ((ca.state != RelationshipState.COURTING && ca.state != RelationshipState.SINGLE)
                || (cb.state != RelationshipState.COURTING && cb.state != RelationshipState.SINGLE)) {
            return false;
        }
        if (ca.affection < cfg.affection.engagementThreshold) {
            return false;
        }
        if (!areAdultsAndNotRelated(a, b)) {
            return false;
        }
        ca.state = RelationshipState.ENGAGED;
        cb.state = RelationshipState.ENGAGED;
        ca.courtingUuid = b.getUUID();
        cb.courtingUuid = a.getUUID();
        ca.syncToTracker(a);
        cb.syncToTracker(b);
        return true;
    }

    private void transitionToCourting(Villager target, Villager partner, RelationshipComponent partnerComp) {
        this.state = RelationshipState.COURTING;
        this.courtingUuid = partner.getUUID();
        partnerComp.state = RelationshipState.COURTING;
        partnerComp.courtingUuid = target.getUUID();
    }

    public static void marry(Villager a, Villager b, long worldDay,
                             int ringStandingBonus, ServerPlayer initiator) {
        RelationshipComponent ca = get(a);
        RelationshipComponent cb = get(b);

        ca.state = RelationshipState.MARRIED;
        cb.state = RelationshipState.MARRIED;
        ca.spouseUuid = b.getUUID();
        cb.spouseUuid = a.getUUID();
        ca.courtingUuid = null;
        cb.courtingUuid = null;
        ca.marriageDay = worldDay;
        cb.marriageDay = worldDay;
        ca.widowedSince = -1L;
        cb.widowedSince = -1L;
        ca.daysLowAffection = 0;
        cb.daysLowAffection = 0;
        ca.affection = Math.max(ca.affection, 85);
        cb.affection = Math.max(cb.affection, 85);

        int bonus = VRConfig.get().standing.marriageBonus + ringStandingBonus;
        ca.adjustStanding(bonus, "Marriage ceremony", worldDay);
        cb.adjustStanding(bonus, "Marriage ceremony", worldDay);

        ca.syncToTracker(a);
        cb.syncToTracker(b);

        if (initiator != null) {
            MRRegistries.FIRST_WEDDING_CRITERION.trigger(initiator);
        }
    }

    public static void divorce(Villager a, Villager b, long worldDay, String reason) {
        RelationshipComponent ca = get(a);
        RelationshipComponent cb = get(b);
        VRConfig cfg = VRConfig.get();

        ca.state = RelationshipState.SINGLE;
        cb.state = RelationshipState.SINGLE;
        ca.spouseUuid = null;
        cb.spouseUuid = null;
        ca.courtingUuid = null;
        cb.courtingUuid = null;

        ca.pairAffection.remove(b.getUUID());
        cb.pairAffection.remove(a.getUUID());
        ca.affection = 0;
        cb.affection = 0;
        ca.daysLowAffection = 0;
        cb.daysLowAffection = 0;

        String note = (reason == null || reason.isBlank()) ? "Divorce" : "Divorce: " + reason;
        ca.adjustStanding(-cfg.divorce.standingPenalty, note, worldDay);
        cb.adjustStanding(-cfg.divorce.standingPenalty, note, worldDay);

        ca.syncToTracker(a);
        cb.syncToTracker(b);
    }

    public void onSpouseDied(Villager survivor, long worldDay, BlockPos gravePos) {
        this.state = RelationshipState.WIDOWED;
        this.spouseUuid = null;
        this.courtingUuid = null;
        this.widowedSince = worldDay;
        this.mourningTicksRemaining = VRConfig.get().mourning.durationTicks;
        this.lastGravePos = gravePos;
        syncToTracker(survivor);
    }

    public void tickDaily(Villager self, ServerLevel level, long currentDay) {
        VRConfig cfg = VRConfig.get();

        if (state == RelationshipState.WIDOWED) {
            if (mourningTicksRemaining > 0) {
                mourningTicksRemaining = Math.max(0, mourningTicksRemaining - 24000);
            }
            if (mourningTicksRemaining == 0) {
                state = RelationshipState.SINGLE;
                widowedSince = -1L;
                lastGravePos = null;
                syncToTracker(self);
            }
        }

        if (state == RelationshipState.COURTING || state == RelationshipState.MARRIED) {
            if (currentDay - lastInteractionDay >= cfg.affection.inactivityDaysBeforeDecay) {
                affection = Math.max(0, affection - cfg.affection.decayPerDayIfInactive);
                if (spouseUuid != null) {
                    pairAffection.put(spouseUuid, affection);
                }
            }
        }

        if (state == RelationshipState.MARRIED && affection < cfg.divorce.lowAffectionThreshold) {
            daysLowAffection++;
            if (daysLowAffection >= cfg.divorce.daysBeforeAutoDivorce && spouseUuid != null) {
                var spouseEntity = level.getEntity(spouseUuid);
                if (spouseEntity instanceof Villager spouse) {
                    divorce(self, spouse, currentDay, "Low affection");
                }
            }
        } else {
            daysLowAffection = 0;
        }

        if (self.getVillagerData().profession().is(VillagerProfession.NONE)) {
            daysIdle++;
            if (daysIdle >= 3) {
                adjustStanding(-cfg.standing.idleDailyPenalty, "Unassigned profession", currentDay);
            }
        } else {
            daysIdle = 0;
        }

        syncToTracker(self);
    }

    public void tickMourning(Villager self) {
        totalTicksAlive++;
        if (state == RelationshipState.WIDOWED && mourningTicksRemaining > 0) {
            mourningTicksRemaining--;
            if (mourningTicksRemaining == 0) {
                state = RelationshipState.SINGLE;
                widowedSince = -1L;
                lastGravePos = null;
                syncToTracker(self);
            }
        }
    }

    public void adjustStanding(int delta, String reason, long day) {
        this.standingScore += delta;
        standingHistory.addFirst(new StandingEntry(delta, reason, day));
        while (standingHistory.size() > STANDING_HISTORY_CAP) {
            standingHistory.removeLast();
        }
    }

    public void recordWorkCompleted(long day) {
        if (lastWorkRewardDay != day) {
            lastWorkRewardDay = day;
            adjustStanding(VRConfig.get().standing.workDailyGain, "Completed daily work", day);
        }
    }

    public float getWorkSpeedMultiplier() {
        float mult = 1.0f;
        if (state == RelationshipState.WIDOWED) {
            mult -= (VRConfig.get().mourning.workSpeedDebuffPercent / 100.0f);
        }
        return Math.max(0.25f, mult);
    }

    public static boolean areAdultsAndNotRelated(Villager a, Villager b) {
        if (a.isBaby() || b.isBaby() || a.getUUID().equals(b.getUUID())) {
            return false;
        }
        if (VillagerRelations.HAS_VILLAGER_GENDER) {
            return !isFlaggedRelativeInGenderMod(a, b);
        }
        return true;
    }

    private static boolean isFlaggedRelativeInGenderMod(Villager a, Villager b) {
        try {
            Class<?> accessClass = Class.forName("com.example.villagergender.VillagerGenderAccess");
            if (!accessClass.isInstance(a) || !accessClass.isInstance(b)) {
                return false;
            }
            var getFamily = accessClass.getMethod("villagergender$getFamilyData");
            Object familyA = getFamily.invoke(a);
            Object familyB = getFamily.invoke(b);
            if (familyA == null || familyB == null) {
                return false;
            }
            Class<?> familyClass = familyA.getClass();
            var isClose = familyClass.getMethod("isCloseRelative", UUID.class, UUID.class, familyClass);
            Object result = isClose.invoke(familyA, a.getUUID(), b.getUUID(), familyB);
            return Boolean.TRUE.equals(result);
        } catch (Throwable ignored) {
            // Gracefully degrade if villagergender is absent or uses an incompatible API version.
            return false;
        }
    }

    // --- Codec Serialization (Sec. 2) ---

    public SerializedData toData() {
        List<PairAffectionEntry> pairs = pairAffection.entrySet().stream()
                .map(e -> new PairAffectionEntry(e.getKey(), e.getValue()))
                .toList();
        return new SerializedData(
                state.getOrdinalId(),
                affection,
                Optional.ofNullable(spouseUuid),
                Optional.ofNullable(courtingUuid),
                List.copyOf(giftLog),
                pairs,
                marriageDay,
                anniversaryCount,
                standingScore,
                List.copyOf(standingHistory),
                widowedSince,
                new Counters(mourningTicksRemaining, isElder, isMayor,
                        lastInteractionDay, lastWorkRewardDay, daysIdle, daysLowAffection, totalTicksAlive)
        );
    }

    public void fromData(SerializedData data) {
        this.state = RelationshipState.fromOrdinal(data.state());
        this.affection = data.affection();
        this.spouseUuid = data.spouseUuid().orElse(null);
        this.courtingUuid = data.courtingUuid().orElse(null);

        this.giftLog.clear();
        this.giftLog.addAll(data.giftLog());

        this.pairAffection.clear();
        for (PairAffectionEntry p : data.pairAffection()) {
            this.pairAffection.put(p.uuid(), p.value());
        }

        this.marriageDay = data.marriageDay();
        this.anniversaryCount = data.anniversaryCount();
        this.standingScore = data.standingScore();

        this.standingHistory.clear();
        this.standingHistory.addAll(data.standingHistory());

        this.widowedSince = data.widowedSince();
        Counters c = data.counters();
        this.mourningTicksRemaining = c.mourningTicksRemaining();
        this.isElder = c.isElder();
        this.isMayor = c.isMayor();
        this.lastInteractionDay = c.lastInteractionDay();
        this.lastWorkRewardDay = c.lastWorkRewardDay();
        this.daysIdle = c.daysIdle();
        this.daysLowAffection = c.daysLowAffection();
        this.totalTicksAlive = c.totalTicksAlive();
    }

    // --- Getters & Helpers ---

    public RelationshipState getState() { return state; }
    public int getAffection() { return affection; }
    public void setAffection(int value) { this.affection = Math.max(0, Math.min(100, value)); }
    public UUID getSpouseUuid() { return spouseUuid; }
    public UUID getCourtingUuid() { return courtingUuid; }
    public long getMarriageDay() { return marriageDay; }
    public int getStandingScore() { return standingScore; }
    public long getWidowedSince() { return widowedSince; }
    public int getMourningTicksRemaining() { return mourningTicksRemaining; }
    public boolean isElder() { return isElder; }
    public void setElder(boolean elder) { this.isElder = elder; }
    public boolean isMayor() { return isMayor; }
    public void setMayor(boolean mayor) { this.isMayor = mayor; }
    public long getTotalTicksAlive() { return totalTicksAlive; }
    public BlockPos getProvisionalDoubleBedPos() { return provisionalDoubleBedPos; }
    public void setProvisionalDoubleBedPos(BlockPos pos) { this.provisionalDoubleBedPos = pos; }
    public BlockPos getLastGravePos() { return lastGravePos; }
    public List<GiftEntry> getGiftLog() { return List.copyOf(giftLog); }
    public List<StandingEntry> getStandingHistory() { return List.copyOf(standingHistory); }
}
