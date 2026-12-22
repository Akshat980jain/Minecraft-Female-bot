package com.example.golemfamily.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.CropBlock;
import net.minecraft.world.level.block.FarmlandBlock;
import net.minecraft.world.level.block.state.BlockState;

/**
 * Design Spec §3.6: Farms cannot be treated as a plain NBT stamp.
 * Hydrates farmland adjacent to water and places crops in valid growth states.
 */
public final class FarmPostPlacementValidator {
    private FarmPostPlacementValidator() {}

    public static void validateAndHydrate(ServerLevel level, BlockPos min, BlockPos max) {
        BlockPos.MutableBlockPos cursor = new BlockPos.MutableBlockPos();
        for (int x = min.getX(); x <= max.getX(); x++) {
            for (int y = min.getY(); y <= max.getY(); y++) {
                for (int z = min.getZ(); z <= max.getZ(); z++) {
                    cursor.set(x, y, z);
                    BlockState state = level.getBlockState(cursor);
                    if (state.is(Blocks.FARMLAND) && hasNearbyWater(level, cursor)) {
                        level.setBlock(cursor, state.setValue(FarmlandBlock.MOISTURE, FarmlandBlock.MAX_MOISTURE), 3);
                        BlockPos above = cursor.above();
                        if (level.getBlockState(above).isAir()) {
                            level.setBlock(above, Blocks.WHEAT.defaultBlockState().setValue(CropBlock.AGE, 0), 3);
                        }
                    }
                }
            }
        }
    }

    private static boolean hasNearbyWater(ServerLevel level, BlockPos pos) {
        for (BlockPos check : BlockPos.betweenClosed(pos.offset(-4, 0, -4), pos.offset(4, 1, 4))) {
            if (level.getFluidState(check).isSource()) {
                return true;
            }
        }
        return false;
    }
}
