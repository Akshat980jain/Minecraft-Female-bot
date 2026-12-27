package com.yourname.villagerrelations.data;

import com.mojang.serialization.Codec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.core.UUIDUtil;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.saveddata.SavedData;
import net.minecraft.world.level.saveddata.SavedDataType;

import java.util.*;

/**
 * Village-wide reputation ledger, resident directory cache, Elder tracker,
 * and deterministic Mayor Election controller (Sec. 2, Sec. 11, Sec. 12).
 */
public class StandingLedger extends SavedData {
    public record RegistryEntry(
            UUID uuid,
            String name,
            int ageDays,
            String profession,
            RelationshipState maritalStatus,
            int standingScore,
            boolean isElder,
            boolean isMayor
    ) {}

    public static final Codec<StandingLedger> CODEC = RecordCodecBuilder.create(inst -> inst.group(
            Codec.STRING.optionalFieldOf("villageId", "default").forGetter(l -> l.villageId),
            UUIDUtil.CODEC.optionalFieldOf("mayorUuid").forGetter(l -> Optional.ofNullable(l.mayorUuid)),
            UUIDUtil.CODEC.optionalFieldOf("elderUuid").forGetter(l -> Optional.ofNullable(l.elderUuid)),
            Codec.INT.optionalFieldOf("electionCooldown", 0).forGetter(l -> l.electionCooldown),
            Codec.INT.optionalFieldOf("votingTicksRemaining", 0).forGetter(l -> l.votingTicksRemaining),
            Codec.INT.optionalFieldOf("decreeCooldown", 0).forGetter(l -> l.decreeCooldown),
            Codec.STRING.optionalFieldOf("activeDecree", "").forGetter(l -> l.activeDecree),
            UUIDUtil.CODEC.listOf().optionalFieldOf("residents", List.of()).forGetter(l -> List.copyOf(l.residents))
    ).apply(inst, StandingLedger::fromCodec));

    private String villageId = "default";
    private final List<UUID> residents = new ArrayList<>();
    private UUID mayorUuid = null;
    private UUID elderUuid = null;
    private int electionCooldown = 0;
    private int votingTicksRemaining = 0;
    private int decreeCooldown = 0;
    private String activeDecree = "";
    private final List<RegistryEntry> registryEntries = new ArrayList<>();

    private static StandingLedger fromCodec(
            String villageId,
            Optional<UUID> mayorUuid,
            Optional<UUID> elderUuid,
            int electionCooldown,
            int votingTicksRemaining,
            int decreeCooldown,
            String activeDecree,
            List<UUID> residents
    ) {
        StandingLedger ledger = new StandingLedger();
        ledger.villageId = villageId;
        ledger.mayorUuid = mayorUuid.orElse(null);
        ledger.elderUuid = elderUuid.orElse(null);
        ledger.electionCooldown = electionCooldown;
        ledger.votingTicksRemaining = votingTicksRemaining;
        ledger.decreeCooldown = decreeCooldown;
        ledger.activeDecree = activeDecree;
        ledger.residents.addAll(residents);
        return ledger;
    }

    public static StandingLedger forVillage(ServerLevel level, BlockPos bellPos) {
        String id = "village_" + (bellPos.getX() >> 6) + "_" + (bellPos.getZ() >> 6);
        SavedDataType<StandingLedger> type = new SavedDataType<>(
                Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, id),
                StandingLedger::new,
                CODEC,
                null
        );
        StandingLedger ledger = level.getDataStorage().computeIfAbsent(type);
        ledger.villageId = id;
        return ledger;
    }

    public void rebuildEntries(List<Villager> nearbyVillagers) {
        residents.clear();
        registryEntries.clear();

        Villager oldestEligible = null;
        int elderMin = VRConfig.get().standing.minStandingForElder;

        for (Villager v : nearbyVillagers) {
            RelationshipComponent rc = RelationshipComponent.get(v);
            residents.add(v.getUUID());

            boolean wasElder = rc.isElder();
            rc.setElder(false);
            rc.setMayor(v.getUUID().equals(mayorUuid));

            if (!v.isBaby() && rc.getStandingScore() >= elderMin) {
                if (oldestEligible == null || rc.getTotalTicksAlive() > RelationshipComponent.get(oldestEligible).getTotalTicksAlive()) {
                    oldestEligible = v;
                }
            }
            if (wasElder) {
                rc.syncToTracker(v);
            }
        }

        elderUuid = oldestEligible != null ? oldestEligible.getUUID() : null;
        if (oldestEligible != null) {
            RelationshipComponent rc = RelationshipComponent.get(oldestEligible);
            rc.setElder(true);
            rc.syncToTracker(oldestEligible);
        }

        for (Villager v : nearbyVillagers) {
            RelationshipComponent rc = RelationshipComponent.get(v);
            String name = v.hasCustomName() && v.getCustomName() != null
                    ? v.getCustomName().getString()
                    : "Villager " + v.getStringUUID().substring(0, 4);
            String profId = v.getVillagerData().profession().unwrapKey()
                    .map(k -> k.identifier().toString())
                    .orElse("minecraft:none");
            registryEntries.add(new RegistryEntry(
                    v.getUUID(),
                    name,
                    (int) (rc.getTotalTicksAlive() / 24000L),
                    profId,
                    rc.getState(),
                    rc.getStandingScore(),
                    v.getUUID().equals(elderUuid),
                    v.getUUID().equals(mayorUuid)
            ));
        }
        setDirty();
    }

    public boolean startElection(List<Villager> nearbyVillagers) {
        if (electionCooldown > 0 || votingTicksRemaining > 0) {
            return false;
        }
        int minStanding = VRConfig.get().elections.minStandingToRun;
        boolean anyCandidate = nearbyVillagers.stream()
                .anyMatch(v -> !v.isBaby() && RelationshipComponent.get(v).getStandingScore() >= minStanding);
        if (!anyCandidate) {
            return false;
        }
        votingTicksRemaining = VRConfig.get().elections.votingWindowTicks;
        setDirty();
        return true;
    }

    public Optional<UUID> resolveElection(List<Villager> nearbyVillagers, ServerPlayer initiator) {
        int minStanding = VRConfig.get().elections.minStandingToRun;
        List<Villager> candidates = nearbyVillagers.stream()
                .filter(v -> !v.isBaby() && RelationshipComponent.get(v).getStandingScore() >= minStanding)
                .sorted(Comparator
                        .comparingInt((Villager v) -> RelationshipComponent.get(v).getStandingScore()).reversed()
                        .thenComparing(v -> v.getUUID().toString()))
                .toList();

        if (candidates.isEmpty()) {
            return Optional.empty();
        }
        UUID winner = candidates.getFirst().getUUID();
        this.mayorUuid = winner;
        this.votingTicksRemaining = 0;
        this.electionCooldown = VRConfig.get().elections.mayorDecreeCooldownTicks;

        for (Villager v : nearbyVillagers) {
            RelationshipComponent rc = RelationshipComponent.get(v);
            rc.setMayor(v.getUUID().equals(winner));
            rc.syncToTracker(v);
        }
        if (initiator != null) {
            MRRegistries.MAYOR_ELECTED_CRITERION.trigger(initiator);
        }
        setDirty();
        return Optional.of(winner);
    }

    public boolean issueDecree(String decreeName) {
        if (mayorUuid == null || decreeCooldown > 0) {
            return false;
        }
        this.activeDecree = decreeName;
        this.decreeCooldown = VRConfig.get().elections.mayorDecreeCooldownTicks;
        setDirty();
        return true;
    }

    public String getVillageId() { return villageId; }
    public UUID getMayorUuid() { return mayorUuid; }
    public UUID getElderUuid() { return elderUuid; }
    public int getElectionCooldown() { return electionCooldown; }
    public int getVotingTicksRemaining() { return votingTicksRemaining; }
    public String getActiveDecree() { return activeDecree; }
    public List<RegistryEntry> getRegistryEntries() { return List.copyOf(registryEntries); }
}
