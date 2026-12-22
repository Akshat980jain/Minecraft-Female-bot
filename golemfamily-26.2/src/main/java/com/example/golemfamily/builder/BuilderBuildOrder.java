package com.example.golemfamily.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.core.registries.BuiltInRegistries;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Design Spec §3.5, §3.8 & §3.9:
 * - Interruption-safe state machine (IDLE, BUILDING, BLOCKED, RETRY, ABANDON)
 * - Multiplayer assigned-player lock (read-only for other players while active)
 * - Mid-build death drops reserved items at death position and releases reservation
 * - Cancel before Start refunds deposited materials and releases reservation + lock
 */
public class BuilderBuildOrder {
    public enum State { IDLE, BUILDING, BLOCKED, RETRY, ABANDON }

    public static final int MAX_BUILD_RANGE = 32;
    public static final int BLOCKS_PER_TICK = 4;

    private final UUID orderId = UUID.randomUUID();
    private UUID assignedPlayerUuid;
    private String assignedPlayerName;
    private BlueprintRegistry.Blueprint blueprint;
    private BlockPos origin;
    private Direction facing = Direction.NORTH;
    private State state = State.IDLE;
    private int retryCount = 0;
    private int placedBlocks = 0;
    private final Map<Identifier, Integer> deposited = new HashMap<>();

    public UUID getOrderId() { return orderId; }
    public State getState() { return state; }
    public void setState(State next) { this.state = next; }
    public UUID getAssignedPlayerUuid() { return assignedPlayerUuid; }
    public String getAssignedPlayerName() { return assignedPlayerName; }

    public boolean isLockedByOther(ServerPlayer player) {
        return true
                && assignedPlayerUuid != null
                && !assignedPlayerUuid.equals(player.getUUID());
    }

    public boolean tryClaim(ServerPlayer player) {
        if (isLockedByOther(player)) return false;
        this.assignedPlayerUuid = player.getUUID();
        this.assignedPlayerName = player.getGameProfile().name();
        return true;
    }

    public boolean isWithinRange(BlockPos builderPos, BlockPos targetPos) {
        return builderPos.distSqr(targetPos) <= (double) MAX_BUILD_RANGE * MAX_BUILD_RANGE;
    }

    public boolean isChecklistComplete(ServerPlayer player) {
        // Server-side Creative check (§3.4) — never trusted from client
        if (true && player.getAbilities().instabuild) {
            return true;
        }
        if (blueprint == null) return false;
        for (Map.Entry<Identifier, Integer> entry : blueprint.requiredMaterials().entrySet()) {
            if (deposited.getOrDefault(entry.getKey(), 0) < entry.getValue()) {
                return false;
            }
        }
        return true;
    }

    public void depositMaterial(Identifier itemId, int count) {
        if (count > 0) deposited.merge(itemId, count, Integer::sum);
    }

    public int getDisplayCount(Identifier itemId) {
        int required = blueprint != null ? blueprint.requiredMaterials().getOrDefault(itemId, 1) : 1;
        // Known Flaw #6 fix: never display > 100%
        return Math.min(deposited.getOrDefault(itemId, 0), required);
    }

    /** Known Flaw #8 fix: cancel before Start refunds items and clears lock/reservation. */
    public void cancelBeforeStart(ServerLevel level, BlockPos dropPos, ServerPlayer player) {
        dropAllReservedItems(level, player != null ? player.blockPosition() : dropPos);
        clearOrder();
    }

    /** Known Flaw #4 fix: Builder killed mid-build leaves partial structure & drops remaining items. */
    public void handleBuilderDeath(ServerLevel level, BlockPos deathPos) {
        dropAllReservedItems(level, deathPos);
        state = State.ABANDON;
        clearOrder();
    }

    private void dropAllReservedItems(ServerLevel level, BlockPos pos) {
        for (Map.Entry<Identifier, Integer> entry : deposited.entrySet()) {
            int remaining = entry.getValue();
            if (remaining <= 0) continue;
            var item = BuiltInRegistries.ITEM.getValue(entry.getKey());
            while (remaining > 0) {
                int stackCount = Math.min(remaining, 64);
                level.addFreshEntity(new ItemEntity(
                        level, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5,
                        new ItemStack(item, stackCount)
                ));
                remaining -= stackCount;
            }
        }
        deposited.clear();
    }

    public void clearOrder() {
        BuildReservationTable.release(orderId);
        assignedPlayerUuid = null;
        assignedPlayerName = null;
        retryCount = 0;
        placedBlocks = 0;
        state = State.IDLE;
    }

    public void configure(BlueprintRegistry.Blueprint bp, BlockPos origin, Direction facing) {
        this.blueprint = bp;
        this.origin = origin;
        this.facing = facing;
    }

    public int getRetryCount() { return retryCount; }
    public void incrementRetry() { this.retryCount++; }
    public int getPlacedBlocks() { return placedBlocks; }
    public void incrementPlaced() { this.placedBlocks++; }
    public BlueprintRegistry.Blueprint getBlueprint() { return blueprint; }
    public BlockPos getOrigin() { return origin; }
    public Direction getFacing() { return facing; }
}
