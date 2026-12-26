package net.buildermod.villager.ai;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.ai.memory.MemoryModuleType;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.levelgen.structure.BoundingBox;
import net.buildermod.villager.BuilderVillagerMod;
import net.buildermod.villager.blueprint.BlueprintEntry;
import net.buildermod.villager.blueprint.BlueprintRegistry;
import net.buildermod.villager.blueprint.FarmPostPlacementValidator;
import net.buildermod.villager.state.VillagerAccessor;
import net.buildermod.villager.state.*;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public final class LeaderDispatchService {
    private LeaderDispatchService() {}

    public static String tryRecruit(Villager leader, Villager targetBuilder) {
        LeaderData ld = ((VillagerAccessor) leader).builderMod$getLeaderData();
        BuilderData bd = ((VillagerAccessor) targetBuilder).builderMod$getBuilderData();

        if (!ld.canRecruit()) {
            return "Roster full (" + BuilderVillagerMod.ROSTER_CAP + "/" + BuilderVillagerMod.ROSTER_CAP + ").";
        }
        if (bd.linkedLeaderUuid != null && !bd.linkedLeaderUuid.equals(leader.getUUID())) {
            return "Already working for another foreman.";
        }
        if (ld.roster.contains(targetBuilder.getUUID())) {
            return "Already on this foreman's roster.";
        }
        ld.roster.add(targetBuilder.getUUID());
        bd.linkedLeaderUuid = leader.getUUID();
        return null; // success
    }

    public static void dismiss(Villager leader, Villager targetBuilder) {
        LeaderData ld = ((VillagerAccessor) leader).builderMod$getLeaderData();
        BuilderData bd = ((VillagerAccessor) targetBuilder).builderMod$getBuilderData();
        ld.roster.remove(targetBuilder.getUUID());
        if (leader.getUUID().equals(bd.linkedLeaderUuid)) {
            bd.linkedLeaderUuid = null;
        }
    }

    /** Clears stuck terminal states (COMPLETE / ABANDONED) on loaded crew members so they can accept new orders. */
    public static void refreshCrewStates(ServerLevel level, LeaderData ld) {
        for (UUID bId : ld.roster) {
            if (level.getEntity(bId) instanceof Villager builder && builder.isAlive()) {
                BuilderData bd = ((VillagerAccessor) builder).builderMod$getBuilderData();
                if (bd.buildState == BuildStateMachine.COMPLETE || bd.buildState == BuildStateMachine.ABANDONED) {
                    bd.resetOrder();
                } else if (bd.activeOrderId != null && !bd.activeOrderId.equals(ld.activeOrderId)) {
                    bd.resetOrder();
                }
            }
        }
    }

    /** Dispatches up to recommendedWorkers closest idle linked Builders within travel range & loaded chunks. */
    public static int dispatchGroupBuild(
        ServerLevel level,
        Villager leader,
        BlueprintEntry blueprint,
        BlockPos origin,
        Direction facing,
        BoundingBox fullBox,
        UUID orderId,
        UUID playerUuid,
        boolean creative
    ) {
        LeaderData ld = ((VillagerAccessor) leader).builderMod$getLeaderData();
        if (ld.activeOrderId != null) {
            return 0; // Prevent double-booking the same Leader
        }
        refreshCrewStates(level, ld);

        BlockPos center = fullBox.getCenter();
        List<Villager> candidates = new ArrayList<>();
        for (UUID bId : ld.roster) {
            if (!(level.getEntity(bId) instanceof Villager builder)) continue; // unloaded chunk -> skipped
            if (!builder.isAlive()) continue;
            BuilderData bd = ((VillagerAccessor) builder).builderMod$getBuilderData();
            if (!bd.isIdle()) continue;
            double dist = Math.sqrt(builder.distanceToSqr(center.getX() + 0.5, center.getY(), center.getZ() + 0.5));
            if (dist > BuilderVillagerMod.MAX_WORKER_TRAVEL_RANGE) continue; // out of range -> skipped
            candidates.add(builder);
        }

        candidates.sort(Comparator.comparingDouble(
            v -> v.distanceToSqr(center.getX() + 0.5, center.getY(), center.getZ() + 0.5)
        ));

        int take = Math.min(candidates.size(), blueprint.recommendedWorkers());
        if (take == 0) return 0;

        List<Villager> chosen = candidates.subList(0, take);
        List<BoundingBox> zones = ZoneSplitter.splitLongestAxis(fullBox, chosen.size());

        if (!creative) {
            ld.reservedPool.clear();
            ld.reservedPool.putAll(ld.inventory.reserveRequired(blueprint));
        }
        ld.activeOrderId = orderId;
        ld.activeBlueprintId = blueprint.id().toString();
        ld.assignedPlayerUuid = playerUuid;
        ld.orderPaused = false;

        ReservationManager.reserve(level, new ReservationManager.Reservation(
            orderId, leader.getUUID(), leader.getName().getString(), blueprint.displayName(), fullBox
        ));

        for (int i = 0; i < zones.size(); i++) {
            Villager worker = chosen.get(i);
            BoundingBox zone = zones.get(i);
            BuilderData bd = ((VillagerAccessor) worker).builderMod$getBuilderData();
            bd.resetOrder();
            bd.linkedLeaderUuid = leader.getUUID();
            bd.activeOrderId = orderId;
            bd.blueprintId = blueprint.id().toString();
            bd.origin = origin;
            bd.facing = facing == null ? Direction.NORTH : facing;
            bd.assignedZone = zone;
            bd.fullBox = fullBox;
            bd.targetCenter = zone.getCenter();
            bd.assignedPlayerUuid = playerUuid;
            bd.buildState = BuildStateMachine.TRAVELING;
            bd.retryCount = 0;
            bd.placedIndex = 0;
            bd.travelTicks = 0;
            bd.cachedPlan = BlueprintRegistry.buildPlacementPlan(blueprint, origin, bd.facing, zone);
            worker.getBrain().eraseMemory(MemoryModuleType.WALK_TARGET);
            worker.getNavigation().moveTo(
                zone.getCenter().getX() + 0.5,
                zone.getCenter().getY(),
                zone.getCenter().getZ() + 0.5,
                0.72
            );
        }
        BuilderVillagerMod.LOGGER.info(
            "Dispatched {} builder(s) for {} at ({}, {}, {}) facing {}",
            zones.size(), blueprint.id(), origin.getX(), origin.getY(), origin.getZ(), facing
        );
        return zones.size();
    }

    /** Checks whether all crew zones for an order are finished and releases the Foreman + reservation. */
    public static void onWorkerZoneCompleted(ServerLevel level, Villager worker) {
        BuilderData workerData = ((VillagerAccessor) worker).builderMod$getBuilderData();
        UUID orderId = workerData.activeOrderId;
        UUID leaderUuid = workerData.linkedLeaderUuid;
        UUID playerUuid = workerData.assignedPlayerUuid;
        String bpId = workerData.blueprintId;
        BoundingBox fullBox = workerData.fullBox;

        if (leaderUuid == null || !(level.getEntity(leaderUuid) instanceof Villager leader)) {
            workerData.resetOrder();
            return;
        }
        LeaderData ld = ((VillagerAccessor) leader).builderMod$getLeaderData();
        if (orderId == null || !orderId.equals(ld.activeOrderId)) {
            workerData.resetOrder();
            return;
        }

        boolean anyRemaining = false;
        for (UUID bId : ld.roster) {
            if (level.getEntity(bId) instanceof Villager mate && mate.isAlive()) {
                BuilderData mbd = ((VillagerAccessor) mate).builderMod$getBuilderData();
                if (orderId.equals(mbd.activeOrderId)
                    && mbd.buildState != BuildStateMachine.COMPLETE
                    && mbd.buildState != BuildStateMachine.ABANDONED
                    && mbd.buildState != BuildStateMachine.IDLE) {
                    anyRemaining = true;
                    break;
                }
            }
        }
        if (anyRemaining) return;

        Optional<BlueprintEntry> bpOpt = bpId == null ? Optional.empty() : BlueprintRegistry.get(net.minecraft.resources.Identifier.tryParse(bpId));
        if (bpOpt.isPresent() && bpOpt.get().isFarm() && fullBox != null) {
            FarmPostPlacementValidator.validateAndRepair(level, fullBox);
        }

        ReservationManager.releaseByOrder(level, orderId);
        ld.reservedPool.clear();
        ld.activeOrderId = null;
        ld.activeBlueprintId = null;
        ld.assignedPlayerUuid = null;
        ld.orderPaused = false;

        for (UUID bId : ld.roster) {
            if (level.getEntity(bId) instanceof Villager mate) {
                BuilderData mbd = ((VillagerAccessor) mate).builderMod$getBuilderData();
                if (orderId.equals(mbd.activeOrderId)) {
                    mbd.resetOrder();
                }
            }
        }
        workerData.resetOrder();

        String label = bpOpt.map(BlueprintEntry::displayName).orElse("Structure");
        BuilderVillagerMod.LOGGER.info("Order {} complete: {}", orderId, label);
        if (playerUuid != null && level.getPlayerByUUID(playerUuid) instanceof ServerPlayer sp) {
            sp.sendSystemMessage(Component.literal("Build complete: " + label + "!"));
        }
    }

    /** Leader death freezes group build, drops reserved & stored materials, and unlinks every Builder simultaneously. */
    public static void onLeaderDied(ServerLevel level, Villager leader) {
        LeaderData ld = ((VillagerAccessor) leader).builderMod$getLeaderData();
        dropReservedPool(level, leader.blockPosition(), ld.reservedPool);
        ld.inventory.dropAll(level, leader.blockPosition());
        ReservationManager.releaseByOwner(level, leader.getUUID());

        for (UUID bId : ld.roster) {
            if (level.getEntity(bId) instanceof Villager builder) {
                BuilderData bd = ((VillagerAccessor) builder).builderMod$getBuilderData();
                bd.linkedLeaderUuid = null;
                if (ld.activeOrderId != null && ld.activeOrderId.equals(bd.activeOrderId)) {
                    bd.resetOrder();
                }
            }
        }
        ld.roster.clear();
        ld.activeOrderId = null;
        ld.activeBlueprintId = null;
        ld.orderPaused = true;
    }

    /** Builder death: leaves partial structure intact, drops unconsumed solo materials, releases reservation, unlinks from Leader. */
    public static void onBuilderDied(ServerLevel level, Villager builder) {
        BuilderData bd = ((VillagerAccessor) builder).builderMod$getBuilderData();
        if (bd.linkedLeaderUuid == null) {
            ReservationManager.releaseByOwner(level, builder.getUUID());
        } else if (level.getEntity(bd.linkedLeaderUuid) instanceof Villager leader) {
            LeaderData ld = ((VillagerAccessor) leader).builderMod$getLeaderData();
            ld.roster.remove(builder.getUUID());
        }
        bd.linkedLeaderUuid = null;
        bd.resetOrder();
        bd.buildState = BuildStateMachine.ABANDONED;
    }

    public static void dropReservedPool(ServerLevel level, BlockPos pos, Map<Item, Integer> pool) {
        for (var e : pool.entrySet()) {
            int count = e.getValue();
            while (count > 0) {
                int stack = Math.min(64, count);
                level.addFreshEntity(new ItemEntity(level, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5, new ItemStack(e.getKey(), stack)));
                count -= stack;
            }
        }
        pool.clear();
    }
}
