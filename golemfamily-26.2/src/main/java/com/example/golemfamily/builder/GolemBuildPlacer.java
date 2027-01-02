package com.example.golemfamily.builder;

import com.example.golemfamily.data.GolemOre;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

/**
 * Places permanent Ore Golem builds in the world:
 * - Golem Statues (small, regular, large voxel monuments with glowing eyes & pedestal)
 * - Ready-to-summon ore rigs (baby 1-blk, small 1x2, regular T, big twin-leg T, large 3x3 wall)
 * - Ore Foundry spawning pad (9x9 stone-brick platform with ore rim & lanterns)
 */
public final class GolemBuildPlacer {
    private GolemBuildPlacer() {}

    public static int buildStatue(ServerLevel level, BlockPos base, Direction facing, GolemOre ore, String scaleId) {
        String tier = scaleId == null ? "regular" : scaleId.toLowerCase();
        BlockState oreState = ore.getSourceBlock().defaultBlockState();
        BlockState baseStone = Blocks.STONE_BRICKS.defaultBlockState();
        BlockState cobble = Blocks.MOSSY_COBBLESTONE.defaultBlockState();
        BlockState eyeState = Blocks.REDSTONE_LAMP.defaultBlockState();
        BlockState noseState = Blocks.SMOOTH_STONE.defaultBlockState();
        BlockState crownVine = Blocks.VINE.defaultBlockState();
        if (ore == GolemOre.REDSTONE) eyeState = Blocks.GLOWSTONE.defaultBlockState();
        else if (ore == GolemOre.GOLD) eyeState = Blocks.OCHRE_FROGLIGHT.defaultBlockState();
        else if (ore == GolemOre.DIAMOND || ore == GolemOre.LAPIS) eyeState = Blocks.SEA_LANTERN.defaultBlockState();

        Direction right = facing.getClockWise();
        int placed = 0;

        if ("small".equals(tier)) {
            for (int dx = -1; dx <= 1; dx++) {
                for (int dz = -1; dz <= 1; dz++) {
                    placed += set(level, base.offset(dx, 0, dz), baseStone);
                }
            }
            placed += set(level, base.above(1), oreState);
            placed += set(level, base.above(2), oreState);
            placed += set(level, base.above(3), Blocks.CARVED_PUMPKIN.defaultBlockState());
            return placed;
        }

        if ("large".equals(tier)) {
            // 5x5 monumental pedestal
            for (int dx = -2; dx <= 2; dx++) {
                for (int dz = -2; dz <= 2; dz++) {
                    boolean edge = Math.abs(dx) == 2 || Math.abs(dz) == 2;
                    placed += set(level, base.offset(dx, 0, dz), edge ? cobble : baseStone);
                }
            }
            // Twin legs (y=1..3)
            for (int y = 1; y <= 3; y++) {
                placed += set(level, rel(base, right, facing, -1, y, 0), oreState);
                placed += set(level, rel(base, right, facing, 1, y, 0), oreState);
            }
            // Waist (y=4)
            for (int rx = -1; rx <= 1; rx++) {
                placed += set(level, rel(base, right, facing, rx, 4, 0), oreState);
            }
            // Broad torso (y=5..7) + arms (rx=-2,+2, y=3..7)
            for (int y = 5; y <= 7; y++) {
                for (int rx = -1; rx <= 1; rx++) {
                    placed += set(level, rel(base, right, facing, rx, y, 0), oreState);
                }
                placed += set(level, rel(base, right, facing, -1, y, -1), oreState);
                placed += set(level, rel(base, right, facing, 0, y, -1), oreState);
                placed += set(level, rel(base, right, facing, 1, y, -1), oreState);
            }
            for (int y = 3; y <= 7; y++) {
                placed += set(level, rel(base, right, facing, -2, y, 0), oreState);
                placed += set(level, rel(base, right, facing, 2, y, 0), oreState);
            }
            // Sculpted head + glowing eyes + nose (y=8..9)
            for (int rx = -1; rx <= 1; rx++) {
                placed += set(level, rel(base, right, facing, rx, 8, 0), oreState);
                placed += set(level, rel(base, right, facing, rx, 9, 0), oreState);
            }
            placed += set(level, rel(base, right, facing, -1, 9, 0), eyeState);
            placed += set(level, rel(base, right, facing, 1, 9, 0), eyeState);
            placed += set(level, rel(base, right, facing, 0, 8, 1), noseState);
            // Corner lanterns
            placed += set(level, base.offset(-2, 1, -2), Blocks.LANTERN.defaultBlockState());
            placed += set(level, base.offset(2, 1, -2), Blocks.LANTERN.defaultBlockState());
            placed += set(level, base.offset(-2, 1, 2), Blocks.LANTERN.defaultBlockState());
            placed += set(level, base.offset(2, 1, 2), Blocks.LANTERN.defaultBlockState());
            return placed;
        }

        // Default "regular" voxel golem statue (3x3 pedestal + legs + torso + arms + glowing eyes)
        for (int dx = -1; dx <= 1; dx++) {
            for (int dz = -1; dz <= 1; dz++) {
                placed += set(level, base.offset(dx, 0, dz), (dx == 0 && dz == 0) ? oreState : baseStone);
            }
        }
        placed += set(level, rel(base, right, facing, -1, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 1, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 2, 0), oreState);
        for (int rx = -1; rx <= 1; rx++) {
            placed += set(level, rel(base, right, facing, rx, 3, 0), oreState);
            placed += set(level, rel(base, right, facing, rx, 4, 0), oreState);
        }
        placed += set(level, rel(base, right, facing, -2, 2, 0), oreState);
        placed += set(level, rel(base, right, facing, -2, 3, 0), oreState);
        placed += set(level, rel(base, right, facing, 2, 2, 0), oreState);
        placed += set(level, rel(base, right, facing, 2, 3, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 5, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 6, 0), eyeState);
        placed += set(level, rel(base, right, facing, 0, 5, 1), noseState);
        if (level.getBlockState(rel(base, right, facing, -1, 4, 1)).isAir()) {
            placed += set(level, rel(base, right, facing, -1, 4, 1), crownVine);
        }
        return placed;
    }

    public static int buildSummonRig(ServerLevel level, BlockPos base, Direction facing, GolemOre ore, String shapeId) {
        String shape = shapeId == null ? "regular" : shapeId.toLowerCase();
        BlockState oreState = ore.sourceBlock.defaultBlockState();
        Direction right = facing.getClockWise();
        int placed = 0;

        if ("baby".equals(shape)) {
            placed += set(level, base, oreState);
            placed += set(level, base.above(1), Blocks.AIR.defaultBlockState());
            return placed;
        }
        if ("small".equals(shape)) {
            placed += set(level, base, oreState);
            placed += set(level, base.above(1), oreState);
            placed += set(level, base.above(2), Blocks.AIR.defaultBlockState());
            return placed;
        }
        if ("big".equals(shape)) {
            placed += set(level, rel(base, right, facing, -1, 0, 0), oreState);
            placed += set(level, rel(base, right, facing, 1, 0, 0), oreState);
            placed += set(level, rel(base, right, facing, 0, 1, 0), oreState);
            placed += set(level, rel(base, right, facing, -1, 2, 0), oreState);
            placed += set(level, rel(base, right, facing, 0, 2, 0), oreState);
            placed += set(level, rel(base, right, facing, 1, 2, 0), oreState);
            placed += set(level, rel(base, right, facing, 0, 3, 0), Blocks.AIR.defaultBlockState());
            return placed;
        }
        if ("large".equals(shape)) {
            for (int y = 0; y <= 2; y++) {
                for (int rx = -1; rx <= 1; rx++) {
                    placed += set(level, rel(base, right, facing, rx, y, 0), oreState);
                }
            }
            placed += set(level, rel(base, right, facing, 0, 3, 0), Blocks.AIR.defaultBlockState());
            return placed;
        }
        // Regular T-shape
        placed += set(level, rel(base, right, facing, 0, 0, 0), oreState);
        placed += set(level, rel(base, right, facing, -1, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 1, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 2, 0), Blocks.AIR.defaultBlockState());
        return placed;
    }

    public static int buildFoundryPad(ServerLevel level, BlockPos center, GolemOre ore) {
        BlockState oreState = ore.sourceBlock.defaultBlockState();
        BlockState bricks = Blocks.STONE_BRICKS.defaultBlockState();
        BlockState cobble = Blocks.COBBLESTONE.defaultBlockState();
        int placed = 0;
        for (int dx = -4; dx <= 4; dx++) {
            for (int dz = -4; dz <= 4; dz++) {
                boolean rim = Math.abs(dx) == 4 || Math.abs(dz) == 4;
                boolean innerOre = Math.abs(dx) == 2 || Math.abs(dz) == 2;
                BlockState st = rim ? bricks : (innerOre ? oreState : cobble);
                placed += set(level, center.offset(dx, 0, dz), st);
            }
        }
        placed += set(level, center.offset(-4, 1, -4), Blocks.LANTERN.defaultBlockState());
        placed += set(level, center.offset(4, 1, -4), Blocks.LANTERN.defaultBlockState());
        placed += set(level, center.offset(-4, 1, 4), Blocks.LANTERN.defaultBlockState());
        placed += set(level, center.offset(4, 1, 4), Blocks.LANTERN.defaultBlockState());
        placed += set(level, center.offset(0, 1, -3), Blocks.ANVIL.defaultBlockState());
        return placed;
    }

    private static BlockPos rel(BlockPos origin, Direction right, Direction front, int rx, int y, int fz) {
        return origin.relative(right, rx).above(y).relative(front, fz);
    }

    private static int set(ServerLevel level, BlockPos pos, BlockState state) {
        level.setBlock(pos, state, Block.UPDATE_ALL);
        return 1;
    }
}
