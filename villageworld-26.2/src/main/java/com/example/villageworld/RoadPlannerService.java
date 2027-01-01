package com.example.villageworld;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.core.Direction;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.state.BlockState;

public final class RoadPlannerService {
    private RoadPlannerService() {}

    public static void planRoadsAround(ServerLevel level, BlockPos center, ServerPlayer player) {
        int radius = 12;
        int upgraded = 0;
        int bridges = 0;
        int lanterns = 0;
        int spacing = Math.max(4, VillageWorldMod.LANTERN_SPACING);

        for (int dx = -radius; dx <= radius; dx++) {
            for (int dz = -radius; dz <= radius; dz++) {
                if (Math.abs(dx) + Math.abs(dz) > radius + 4) continue;
                for (int dy = -2; dy <= 2; dy++) {
                    BlockPos pos = center.offset(dx, dy, dz);
                    if (!level.isLoaded(pos)) continue;
                    BlockState state = level.getBlockState(pos);
                    if (state.is(Blocks.DIRT_PATH)) {
                        BlockState road = ((dx + dz) % 2 == 0)
                            ? Blocks.COBBLESTONE.defaultBlockState()
                            : Blocks.STONE_BRICKS.defaultBlockState();
                        level.setBlock(pos, road, 3);
                        upgraded++;
                        if (VillageWorldMod.ENABLE_STREET_LANTERNS
                            && Math.abs(dx) % spacing == 0
                            && Math.abs(dz) % spacing == 0
                            && level.isEmptyBlock(pos.above())
                            && level.isEmptyBlock(pos.above(2))
                            && !isAdjacentToDoorOrPost(level, pos.above())) {
                            level.setBlock(pos.above(), Blocks.OAK_FENCE.defaultBlockState(), 3);
                            level.setBlock(pos.above(2), ModBlocks.ROAD_LANTERN.defaultBlockState(), 3);
                            lanterns++;
                        }
                    } else if (VillageWorldMod.ENABLE_RIVER_BRIDGES
                        && dy == -1
                        && (Math.abs(dx) <= 1 || Math.abs(dz) <= 1)
                        && state.is(Blocks.WATER)
                        && level.isEmptyBlock(pos.above())) {
                        level.setBlock(pos.above(), Blocks.OAK_PLANKS.defaultBlockState(), 3);
                        bridges++;
                    }
                }
            }
        }

        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, center.getX() + 0.5, center.getY() + 1.5, center.getZ() + 0.5, 10, 1.0, 0.5, 1.0, 0.04);
        if (player != null) {
            player.sendSystemMessage(Component.literal(
                "§a[Road Planner] §fUpgraded §e" + upgraded + "§f path blocks, added §e" + bridges + "§f bridge planks, and placed §e" + lanterns + "§f road lanterns."
            ));
        }
    }

    private static boolean isAdjacentToDoorOrPost(ServerLevel level, BlockPos pos) {
        for (Direction dir : Direction.Plane.HORIZONTAL) {
            BlockPos n = pos.relative(dir);
            if (!level.isLoaded(n)) continue;
            BlockState ns = level.getBlockState(n);
            if (ns.getBlock() instanceof DoorBlock || ns.is(Blocks.OAK_FENCE) || ns.is(ModBlocks.SURVEYORS_POST)) {
                return true;
            }
        }
        return false;
    }
}
