package com.example.golemfamily.worker;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.ChestBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.ChestType;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Coordinates baton link sessions per player, double-chest partner lookups,
 * and safe spiral placement fallbacks when a chest destination is occupied.
 */
public final class GolemWorkerTaskManager {
    public record BatonSession(
            BlockPos chestPos,
            boolean isDouble,
            BlockPos routeStart
    ) {}

    public record ChestSpot(
            BlockPos primaryPos,
            BlockPos secondaryPos,
            Direction facing,
            boolean usedFallback
    ) {}

    private static final Map<UUID, BatonSession> BATON_SESSIONS = new ConcurrentHashMap<>();

    private GolemWorkerTaskManager() {}

    public static BatonSession getSession(Player player) {
        if (player == null) return null;
        return BATON_SESSIONS.get(player.getUUID());
    }

    public static void setPendingChest(Player player, BlockPos chestPos, boolean isDouble) {
        if (player == null || chestPos == null) return;
        BATON_SESSIONS.put(player.getUUID(), new BatonSession(chestPos.immutable(), isDouble, null));
    }

    public static void setPendingRouteStart(Player player, BlockPos startPos) {
        if (player == null || startPos == null) return;
        BATON_SESSIONS.put(player.getUUID(), new BatonSession(null, false, startPos.immutable()));
    }

    public static void clearSession(Player player) {
        if (player == null) return;
        BATON_SESSIONS.remove(player.getUUID());
    }

    /** Returns the connected half of a double chest, or null if single / not a chest. */
    public static BlockPos getDoubleChestPartner(ServerLevel level, BlockPos pos) {
        BlockState state = level.getBlockState(pos);
        if (!(state.getBlock() instanceof ChestBlock)) return null;
        if (!state.hasProperty(ChestBlock.TYPE) || !state.hasProperty(ChestBlock.FACING)) return null;
        ChestType type = state.getValue(ChestBlock.TYPE);
        if (type == ChestType.SINGLE) return null;
        Direction facing = state.getValue(ChestBlock.FACING);
        // Vanilla ChestBlock convention: LEFT connects clockwise relative to facing, RIGHT connects counter-clockwise.
        Direction offset = type == ChestType.LEFT ? facing.getClockWise() : facing.getCounterClockWise();
        BlockPos neighbor = pos.relative(offset);
        BlockState nState = level.getBlockState(neighbor);
        if (nState.getBlock() == state.getBlock()
                && nState.hasProperty(ChestBlock.TYPE)
                && nState.hasProperty(ChestBlock.FACING)
                && nState.getValue(ChestBlock.FACING) == facing
                && nState.getValue(ChestBlock.TYPE) != ChestType.SINGLE
                && nState.getValue(ChestBlock.TYPE) != type) {
            return neighbor;
        }
        return null;
    }

    public static boolean isChestBlock(BlockState state) {
        return state != null && (state.is(Blocks.CHEST) || state.is(Blocks.TRAPPED_CHEST));
    }

    /**
     * Finds a valid spot for a single or double chest. Checks the exact target first,
     * then spirals outward up to radius 6 (Y offsets 0, +1, -1) so blocked targets
     * still deliver safely without losing items or splitting double chests.
     */
    public static ChestSpot findSafeChestSpot(
            ServerLevel level,
            BlockPos desired,
            boolean isDouble,
            Direction facing
    ) {
        Direction safeFacing = (facing == null || !facing.getAxis().isHorizontal()) ? Direction.NORTH : facing;
        Direction pairDir = safeFacing.getClockWise();

        // 1) Try exact destination first
        if (canFitChestAt(level, desired, isDouble, pairDir)) {
            return new ChestSpot(desired, isDouble ? desired.relative(pairDir) : null, safeFacing, false);
        }

        // 2) Spiral outward up to 6 blocks, checking same Y then +1/-1
        int[] dyOrder = {0, 1, -1, 2};
        for (int radius = 1; radius <= 6; radius++) {
            for (int dy : dyOrder) {
                for (int dx = -radius; dx <= radius; dx++) {
                    for (int dz = -radius; dz <= radius; dz++) {
                        if (Math.max(Math.abs(dx), Math.abs(dz)) != radius) continue;
                        BlockPos candidate = desired.offset(dx, dy, dz);
                        if (canFitChestAt(level, candidate, isDouble, pairDir)) {
                            return new ChestSpot(
                                    candidate,
                                    isDouble ? candidate.relative(pairDir) : null,
                                    safeFacing,
                                    true
                            );
                        }
                        if (isDouble && canFitChestAt(level, candidate, true, pairDir.getOpposite())) {
                            // Swap left/right order cleanly while preserving facing
                            BlockPos leftPos = candidate.relative(pairDir.getOpposite());
                            return new ChestSpot(leftPos, candidate, safeFacing, true);
                        }
                    }
                }
            }
        }
        return null;
    }

    private static boolean canFitChestAt(ServerLevel level, BlockPos primary, boolean isDouble, Direction pairDir) {
        if (!GolemBlockSafety.isReplaceableForChest(level, primary)) return false;
        if (!GolemBlockSafety.isSolidFloorForChest(level, primary.below())) return false;
        if (!isDouble) return true;
        BlockPos secondary = primary.relative(pairDir);
        return GolemBlockSafety.isReplaceableForChest(level, secondary)
                && GolemBlockSafety.isSolidFloorForChest(level, secondary.below());
    }
}
