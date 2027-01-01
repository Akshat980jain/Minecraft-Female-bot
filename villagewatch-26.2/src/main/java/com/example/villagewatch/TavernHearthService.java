package com.example.villagewatch;

import java.util.List;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

public final class TavernHearthService {
    private TavernHearthService() {}

    public static int countNearbyVillagers(ServerLevel level, BlockPos kettlePos) {
        AABB box = new AABB(kettlePos).inflate(10, 4, 10);
        return level.getEntitiesOfClass(Villager.class, box).size();
    }

    public static void serveWarmthAround(ServerLevel level, BlockPos kettlePos, ServerPlayer player) {
        if (VillageWatchMod.ENABLE_HEARTH_STEW_BUFFS && player != null) {
            player.addEffect(new MobEffectInstance(MobEffects.REGENERATION, Math.min(VillageWatchMod.STEW_WARMTH_SECONDS * 20, 200), 0, true, false));
        }
        AABB box = new AABB(kettlePos).inflate(10, 4, 10);
        List<Villager> locals = level.getEntitiesOfClass(Villager.class, box);
        for (Villager v : locals) {
            if (!v.isSleeping()) {
                v.getNavigation().moveTo(kettlePos.getX() + 1.2, kettlePos.getY(), kettlePos.getZ() + 1.2, 0.65);
            }
        }
        level.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, kettlePos.getX() + 0.5, kettlePos.getY() + 1.2, kettlePos.getZ() + 0.5, 6, 0.25, 0.2, 0.25, 0.015);
        if (player != null) {
            player.sendSystemMessage(Component.literal("§6[Hearth Kettle] §fShared steaming stew warmth with §e" + locals.size() + "§f nearby villagers."));
        }
    }

    public static void sendNoticeBoardDigest(ServerPlayer player, long dayTime) {
        long tod = dayTime % 24000L;
        String shift = tod < 4000L ? "Morning Drill"
            : tod < 10000L ? "Market Bell"
            : tod < 14000L ? "Dusk Patrol"
            : "Hearth Evening";
        player.sendSystemMessage(Component.literal("§e[Notice Board] §fShift: §6" + shift + " §7| §fPatrol: §e" + VillageWatchMod.PATROL_RADIUS + "m §7| §fSpecial: §6Hearth Stew"));
    }

    public static void tickLevel(ServerLevel level, long ticks) {
        if (!VillageWatchMod.ENABLE_EVENING_GATHERINGS || ticks % 240 != 0) return;
        long tod = Math.floorMod(level.getOverworldClockTime(), 24000L);
        if (tod < 12000L || tod > 21000L) return;
        java.util.Set<BlockPos> handled = new java.util.HashSet<>();
        for (ServerPlayer player : level.players()) {
            BlockPos hearth = findNearbyHearth(level, player.blockPosition(), 16, 4);
            if (hearth == null || !handled.add(hearth)) continue;
            level.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, hearth.getX() + 0.5, hearth.getY() + 1.2, hearth.getZ() + 0.5, 2, 0.2, 0.15, 0.2, 0.012);
            AABB box = new AABB(hearth).inflate(10, 4, 10);
            for (Villager v : level.getEntitiesOfClass(Villager.class, box)) {
                if (!v.isSleeping() && v.distanceToSqr(hearth.getX() + 0.5, hearth.getY(), hearth.getZ() + 0.5) > 9.0) {
                    v.getNavigation().moveTo(hearth.getX() + 1.2, hearth.getY(), hearth.getZ() + 1.2, 0.65);
                }
            }
        }
    }

    private static BlockPos findNearbyHearth(ServerLevel level, BlockPos center, int radius, int yRange) {
        int r = Math.min(radius, 12);
        int yr = Math.min(yRange, 4);
        BlockPos campfireFallback = null;
        for (int dx = -r; dx <= r; dx++) {
            for (int dz = -r; dz <= r; dz++) {
                for (int dy = -yr; dy <= yr; dy++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    if (!level.isLoaded(p)) continue;
                    var state = level.getBlockState(p);
                    if (state.is(ModBlocks.HEARTH_KETTLE)) {
                        return p;
                    }
                    if (campfireFallback == null
                        && state.is(net.minecraft.world.level.block.Blocks.CAMPFIRE)
                        && state.hasProperty(net.minecraft.world.level.block.CampfireBlock.LIT)
                        && state.getValue(net.minecraft.world.level.block.CampfireBlock.LIT)) {
                        campfireFallback = p;
                    }
                }
            }
        }
        return campfireFallback;
    }
}
