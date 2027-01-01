package com.example.villageworld;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.CampfireBlock;
import net.minecraft.world.phys.AABB;

public final class WeatherLifeService {
    private WeatherLifeService() {}

    public static void tickLevel(ServerLevel level, long ticks) {
        if (ticks % 200 != 0) return;
        long timeOfDay = Math.floorMod(level.getOverworldClockTime(), 24000L);
        boolean duskOrNight = timeOfDay >= 12000L && timeOfDay <= 23000L;
        boolean raining = level.isRaining();
        if (!duskOrNight && !raining) return;

        for (ServerPlayer player : level.players()) {
            BlockPos center = player.blockPosition();
            if (VillageWorldMod.ENABLE_DUSK_LANTERNS && duskOrNight) {
                sparkNearbyLanterns(level, center, 10, 4);
            }
            if (VillageWorldMod.ENABLE_WEATHER_OUTFITS && raining && VillageWorldMod.ENABLE_STORM_UMBRELLAS) {
                boolean holdingUmbrella = player.getMainHandItem().is(ModBlocks.UMBRELLA)
                    || player.getOffhandItem().is(ModBlocks.UMBRELLA);
                if (holdingUmbrella) {
                    player.addEffect(new MobEffectInstance(MobEffects.SPEED, 220, 0, true, false));
                    level.sendParticles(ParticleTypes.SPLASH, player.getX(), player.getY() + 2.2, player.getZ(), 5, 0.35, 0.08, 0.35, 0.03);
                }
            }
            if (VillageWorldMod.ENABLE_FIREPLACE_HUDDLING && raining) {
                BlockPos campfire = findNearbyCampfire(level, center, 10);
                if (campfire != null) {
                    AABB box = new AABB(campfire).inflate(12, 5, 12);
                    for (Villager v : level.getEntitiesOfClass(Villager.class, box)) {
                        if (!v.isSleeping()) {
                            v.getNavigation().moveTo(campfire.getX() + 1.5, campfire.getY(), campfire.getZ() + 1.5, 0.65);
                            if (VillageWorldMod.ENABLE_WEATHER_OUTFITS) {
                                level.sendParticles(ParticleTypes.HAPPY_VILLAGER, v.getX(), v.getY() + 1.8, v.getZ(), 1, 0.2, 0.2, 0.2, 0.01);
                            }
                        }
                    }
                }
            }
        }
    }

    private static void sparkNearbyLanterns(ServerLevel level, BlockPos center, int radius, int yRange) {
        int sparked = 0;
        for (int dx = -radius; dx <= radius; dx++) {
            for (int dz = -radius; dz <= radius; dz++) {
                for (int dy = -yRange; dy <= yRange; dy++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    if (!level.isLoaded(p)) continue;
                    var state = level.getBlockState(p);
                    if (state.is(ModBlocks.ROAD_LANTERN) || state.is(Blocks.LANTERN)) {
                        level.sendParticles(ParticleTypes.FLAME, p.getX() + 0.5, p.getY() + 0.65, p.getZ() + 0.5, 1, 0.1, 0.1, 0.1, 0.005);
                        if (++sparked >= 6) return;
                    }
                }
            }
        }
    }

    private static BlockPos findNearbyCampfire(ServerLevel level, BlockPos center, int radius) {
        for (int dx = -radius; dx <= radius; dx++) {
            for (int dz = -radius; dz <= radius; dz++) {
                for (int dy = -3; dy <= 3; dy++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    if (!level.isLoaded(p)) continue;
                    var state = level.getBlockState(p);
                    if (state.is(Blocks.CAMPFIRE)
                        && state.hasProperty(CampfireBlock.LIT)
                        && state.getValue(CampfireBlock.LIT)) {
                        return p;
                    }
                }
            }
        }
        return null;
    }
}
