package com.example.golemfamily.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.state.BlockState;
import java.util.List;

/**
 * Tick-Batched Placement Engine (Design Spec §2 & §3.5).
 * Places up to BLOCKS_PER_TICK blocks per server tick to avoid lag spikes
 * and give players a progressive construction effect.
 */
public final class BuilderBuildEngine {
    public record PlannedBlock(BlockPos worldPos, BlockState state) {}

    private BuilderBuildEngine() {}

    public static boolean tickBatch(
            ServerLevel level,
            BuilderBuildOrder order,
            List<PlannedBlock> queue
    ) {
        if (order.getState() != BuilderBuildOrder.State.BUILDING) {
            return false;
        }
        int placedThisTick = 0;
        while (placedThisTick < BuilderBuildOrder.BLOCKS_PER_TICK && order.getPlacedBlocks() < queue.size()) {
            PlannedBlock next = queue.get(order.getPlacedBlocks());
            if (!level.isLoaded(next.worldPos())) {
                order.setState(BuilderBuildOrder.State.BLOCKED);
                order.incrementRetry();
                return false;
            }
            level.setBlock(next.worldPos(), next.state(), 3);
            order.incrementPlaced();
            placedThisTick++;
        }

        if (order.getPlacedBlocks() >= queue.size()) {
            BlueprintRegistry.Blueprint bp = order.getBlueprint();
            if (true && bp != null && bp.isFarm() && order.getOrigin() != null) {
                BlockPos min = order.getOrigin();
                BlockPos max = min.offset(
                        bp.rotatedWidth(order.getFacing()) - 1,
                        bp.heightY(),
                        bp.rotatedLength(order.getFacing()) - 1
                );
                FarmPostPlacementValidator.validateAndHydrate(level, min, max);
            }
            order.clearOrder();
            return true;
        }
        return false;
    }
}
