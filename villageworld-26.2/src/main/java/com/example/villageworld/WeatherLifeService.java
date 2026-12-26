package com.example.villageworld;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.AABB;

public final class WeatherLifeService {
    private WeatherLifeService() {}

    public static void tickLevel(ServerLevel level, long ticks) {
        long timeOfDay = level.getOverworldClockTime() % 24000L;
        boolean duskOrNight = timeOfDay >= 12000L && timeOfDay <= 23000L;
        boolean raining = level.isRaining();
        if (!duskOrNight && !raining) return;

        for (ServerPlayer player : level.players()) {
            BlockPos center = player.blockPosition();
            if (VillageWorldMod.ENABLE_DUSK_LANTERNS && duskOrNight && ticks % 200 == 0) {
                level.sendParticles(ParticleTypes.FLAME, center.getX() + 0.5, center.getY() + 2.0, center.getZ() + 0.5, 1, 2.5, 0.8, 2.5, 0.01);
            }
            if (VillageWorldMod.ENABLE_FIREPLACE_HUDDLING && raining && ticks % 200 == 0) {
                BlockPos campfire = findNearbyCampfire(level, center, 10);
                if (campfire != null) {
                    AABB box = new AABB(campfire).inflate(12, 5, 12);
                    for (Villager v : level.getEntitiesOfClass(Villager.class, box)) {
                        if (!v.isSleeping()) {
                            v.getNavigation().moveTo(campfire.getX() + 1.5, campfire.getY(), campfire.getZ() + 1.5, 0.65);
                        }
                    }
                }
            }
        }
    }

    private static BlockPos findNearbyCampfire(ServerLevel level, BlockPos center, int radius) {
        for (int dx = -radius; dx <= radius; dx += 2) {
            for (int dz = -radius; dz <= radius; dz += 2) {
                for (int dy = -2; dy <= 2; dy++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    if (level.getBlockState(p).is(Blocks.CAMPFIRE)) return p;
                }
            }
        }
        return null;
    }
}
