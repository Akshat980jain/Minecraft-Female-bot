package net.buildermod.villager.ai;

import net.minecraft.core.BlockPos;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.memory.MemoryModuleType;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.buildermod.villager.BuilderVillagerMod;
import net.buildermod.villager.blueprint.BlueprintEntry;
import net.buildermod.villager.blueprint.BlueprintRegistry;
import net.buildermod.villager.state.BuildStateMachine;
import net.buildermod.villager.state.BuilderData;
import net.buildermod.villager.state.VillagerAccessor;

import java.util.EnumSet;
import java.util.List;
import java.util.Optional;

public final class BuilderBuildGoal extends Goal {
    private final Villager villager;

    public BuilderBuildGoal(Villager villager) {
        this.villager = villager;
        this.setFlags(EnumSet.of(Flag.MOVE, Flag.LOOK));
    }

    @Override
    public boolean canUse() {
        BuilderData bd = ((VillagerAccessor) villager).builderMod$getBuilderData();
        return bd.activeOrderId != null
            && bd.buildState != BuildStateMachine.IDLE
            && bd.buildState != BuildStateMachine.COMPLETE
            && bd.buildState != BuildStateMachine.ABANDONED;
    }

    @Override
    public void tick() {
        if (villager.level() instanceof ServerLevel level) {
            tickWorker(level, villager);
        }
    }

    /**
     * Driven directly from VillagerEntityMixin#customServerAiStep (and guarded against double-ticking
     * per game tick) because vanilla Villagers run Brain AI instead of GoalSelector.
     */
    public static void tickWorker(ServerLevel level, Villager villager) {
        BuilderData bd = ((VillagerAccessor) villager).builderMod$getBuilderData();
        if (bd.activeOrderId == null || bd.buildState == BuildStateMachine.IDLE
            || bd.buildState == BuildStateMachine.COMPLETE || bd.buildState == BuildStateMachine.ABANDONED) {
            return;
        }
        long now = level.getGameTime();
        if (bd.lastTickTime == now) {
            return;
        }
        bd.lastTickTime = now;

        // Honor Foreman pause toggle so pausing a build immediately halts all assigned workers.
        net.buildermod.villager.state.LeaderData leaderData = null;
        if (bd.linkedLeaderUuid != null && level.getEntity(bd.linkedLeaderUuid) instanceof Villager leader) {
            leaderData = ((VillagerAccessor) leader).builderMod$getLeaderData();
            if (leaderData.orderPaused) {
                villager.getNavigation().stop();
                return;
            }
        }

        // Prevent vanilla Villager Brain from walking away to beds/gossip mid-job
        villager.getBrain().eraseMemory(MemoryModuleType.WALK_TARGET);
        villager.getBrain().eraseMemory(MemoryModuleType.LOOK_TARGET);

        if (bd.targetCenter == null && bd.assignedZone != null) {
            bd.targetCenter = bd.assignedZone.getCenter();
        }
        if (bd.targetCenter == null) {
            bd.buildState = BuildStateMachine.COMPLETE;
            LeaderDispatchService.onWorkerZoneCompleted(level, villager);
            return;
        }

        switch (bd.buildState) {
            case TRAVELING -> {
                double distSq = villager.distanceToSqr(
                    bd.targetCenter.getX() + 0.5,
                    bd.targetCenter.getY(),
                    bd.targetCenter.getZ() + 0.5
                );
                bd.travelTicks++;
                if (distSq <= 16.0 || bd.travelTicks >= 80) {
                    bd.buildState = BuildStateMachine.BUILDING;
                    bd.travelTicks = 0;
                    villager.getNavigation().stop();
                } else if (villager.getNavigation().isDone() || bd.travelTicks % 20 == 0) {
                    villager.getNavigation().moveTo(
                        bd.targetCenter.getX() + 0.5,
                        bd.targetCenter.getY(),
                        bd.targetCenter.getZ() + 0.5,
                        0.72
                    );
                }
            }
            case BUILDING -> {
                List<BlueprintRegistry.BlockPlacement> plan = ensurePlan(bd);
                if (plan == null || plan.isEmpty()) {
                    bd.buildState = BuildStateMachine.COMPLETE;
                    LeaderDispatchService.onWorkerZoneCompleted(level, villager);
                    return;
                }

                int placedThisTick = 0;
                while (placedThisTick < BuilderVillagerMod.BLOCKS_PER_TICK && bd.placedIndex < plan.size()) {
                    BlueprintRegistry.BlockPlacement entry = plan.get(bd.placedIndex);
                    BlockPos pos = entry.pos();
                    if (!level.isLoaded(pos)) {
                        bd.buildState = BuildStateMachine.BLOCKED;
                        bd.travelTicks = 0;
                        return;
                    }
                    BlockState target = entry.state();
                    level.setBlock(pos, target, 3);
                    if (entry.isDoor() && target.hasProperty(DoorBlock.HALF)) {
                        BlockState upper = target.setValue(DoorBlock.HALF, DoubleBlockHalf.UPPER);
                        level.setBlock(pos.above(), upper, 3);
                    }
                    if (leaderData != null && !leaderData.reservedPool.isEmpty()) {
                        net.minecraft.world.item.Item placedItem = target.getBlock().asItem();
                        Integer rem = leaderData.reservedPool.get(placedItem);
                        if (rem != null && rem > 0) {
                            if (rem <= 1) leaderData.reservedPool.remove(placedItem);
                            else leaderData.reservedPool.put(placedItem, rem - 1);
                        }
                    }
                    villager.getLookControl().setLookAt(pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5);
                    villager.swing(InteractionHand.MAIN_HAND);
                    bd.placedIndex++;
                    placedThisTick++;
                }

                if (bd.placedIndex >= plan.size()) {
                    bd.buildState = BuildStateMachine.COMPLETE;
                    LeaderDispatchService.onWorkerZoneCompleted(level, villager);
                }
            }
            case BLOCKED -> {
                if (++bd.travelTicks >= 20) {
                    bd.travelTicks = 0;
                    bd.retryCount++;
                    bd.buildState = bd.retryCount > BuilderVillagerMod.MAX_BUILD_RETRIES
                        ? BuildStateMachine.ABANDONED
                        : BuildStateMachine.RETRYING;
                    if (bd.buildState == BuildStateMachine.ABANDONED) {
                        LeaderDispatchService.onWorkerZoneCompleted(level, villager);
                    }
                }
            }
            case RETRYING -> {
                if (++bd.travelTicks >= 20) {
                    bd.travelTicks = 0;
                    bd.buildState = BuildStateMachine.BUILDING;
                }
            }
            default -> {}
        }
    }

    private static List<BlueprintRegistry.BlockPlacement> ensurePlan(BuilderData bd) {
        if (bd.cachedPlan != null) {
            return bd.cachedPlan;
        }
        if (bd.blueprintId == null || bd.origin == null || bd.assignedZone == null) {
            return null;
        }
        Identifier id = Identifier.tryParse(bd.blueprintId);
        if (id == null) return null;
        Optional<BlueprintEntry> bpOpt = BlueprintRegistry.get(id);
        if (bpOpt.isEmpty()) return null;
        bd.cachedPlan = BlueprintRegistry.buildPlacementPlan(bpOpt.get(), bd.origin, bd.facing, bd.assignedZone);
        return bd.cachedPlan;
    }
}
