package com.example.villagewatch;

import java.util.List;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

public final class WatchPatrolService {
    private WatchPatrolService() {}

    public static int countNearbyGuards(ServerLevel level, BlockPos center) {
        AABB box = new AABB(center).inflate(VillageWatchMod.PATROL_RADIUS, 8, VillageWatchMod.PATROL_RADIUS);
        int guards = 0;
        for (Villager v : level.getEntitiesOfClass(Villager.class, box)) {
            if (v.getVillagerData().profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
                guards++;
            }
        }
        return guards;
    }

    public static void rallyGuardsNear(ServerLevel level, BlockPos center, ServerPlayer player, boolean alertMode) {
        AABB box = new AABB(center).inflate(VillageWatchMod.PATROL_RADIUS, 8, VillageWatchMod.PATROL_RADIUS);
        List<Villager> villagers = level.getEntitiesOfClass(Villager.class, box);
        int guards = 0;
        for (Villager v : villagers) {
            if (v.getVillagerData().profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
                v.getNavigation().moveTo(center.getX() + 0.5, center.getY() + 0.1, center.getZ() + 0.5, alertMode ? 1.05 : 0.78);
                guards++;
            }
        }
        level.sendParticles(
            alertMode ? ParticleTypes.CRIT : ParticleTypes.FLAME,
            center.getX() + 0.5,
            center.getY() + 1.3,
            center.getZ() + 0.5,
            8,
            0.5,
            0.35,
            0.5,
            0.02
        );
        if (player != null) {
            player.sendSystemMessage(Component.literal(
                "§c[Village Watch] §fRallied §e" + guards + "§f Watch Captain" + (guards == 1 ? "" : "s")
                    + " within §e" + VillageWatchMod.PATROL_RADIUS + "m§f."
            ));
        }
    }

    private static final java.util.Map<String, Long> LAST_MARKET_BELL_DAY = new java.util.HashMap<>();

    public static void clearState() {
        LAST_MARKET_BELL_DAY.clear();
    }

    public static void tickLevel(ServerLevel level, long ticks) {
        if (ticks % 240 != 0) return;
        long clock = level.getOverworldClockTime();
        long day = clock / 24000L;
        long tod = Math.floorMod(clock, 24000L);

        if (VillageWatchMod.ENABLE_MARKET_BELL && tod >= 2000L && tod <= 3200L) {
            String dimKey = level.dimension().identifier().toString();
            Long lastDay = LAST_MARKET_BELL_DAY.get(dimKey);
            if (lastDay == null || lastDay != day) {
                for (ServerPlayer player : level.players()) {
                    BlockPos board = findNearbyBlock(level, player.blockPosition(), ModBlocks.NOTICE_BOARD, 16, 4);
                    if (board != null) {
                        LAST_MARKET_BELL_DAY.put(dimKey, day);
                        level.playSound(null, board, net.minecraft.sounds.SoundEvents.BELL_BLOCK, net.minecraft.sounds.SoundSource.BLOCKS, 1.1f, 1.0f);
                        level.sendParticles(ParticleTypes.NOTE, board.getX() + 0.5, board.getY() + 1.4, board.getZ() + 0.5, 6, 0.5, 0.3, 0.5, 0.04);
                        player.sendOverlayMessage(Component.literal("§e[Market Bell] §fMorning shift has begun in the village!"));
                        break;
                    }
                }
            }
        }

        if (!VillageWatchMod.ENABLE_DUSK_PATROLS) return;
        if (tod < 11500L || tod > 23500L) return;

        int patrolStep = (int) ((ticks / 240L) % 4L);
        int radius = Math.max(8, Math.min(VillageWatchMod.PATROL_RADIUS, 28));
        int ox = (patrolStep == 0) ? 8 : (patrolStep == 1 ? 0 : (patrolStep == 2 ? -8 : 0));
        int oz = (patrolStep == 0) ? 0 : (patrolStep == 1 ? 8 : (patrolStep == 2 ? 0 : -8));

        java.util.Set<java.util.UUID> movedGuards = new java.util.HashSet<>();
        for (ServerPlayer player : level.players()) {
            BlockPos c = player.blockPosition();
            BlockPos post = findNearbyBlock(level, c, ModBlocks.GUARD_POST, radius, 6);
            BlockPos anchor = post != null ? post : c;
            if (post != null) {
                level.sendParticles(ParticleTypes.FLAME, post.getX() + 0.5, post.getY() + 1.2, post.getZ() + 0.5, 2, 0.2, 0.15, 0.2, 0.008);
            }
            AABB box = new AABB(anchor).inflate(radius, 8, radius);
            for (Villager v : level.getEntitiesOfClass(Villager.class, box)) {
                if (!movedGuards.add(v.getUUID())) continue;
                if (v.isSleeping()) continue;
                if (v.getVillagerData().profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
                    BlockPos waypoint = anchor.offset(ox, 0, oz);
                    if (level.isLoaded(waypoint)) {
                        v.getNavigation().moveTo(waypoint.getX() + 0.5, v.getY(), waypoint.getZ() + 0.5, 0.78);
                    }
                }
            }
        }
    }

    private static BlockPos findNearbyBlock(ServerLevel level, BlockPos center, net.minecraft.world.level.block.Block target, int radius, int yRange) {
        int r = Math.min(radius, 12);
        int yr = Math.min(yRange, 4);
        for (int dx = -r; dx <= r; dx++) {
            for (int dz = -r; dz <= r; dz++) {
                for (int dy = -yr; dy <= yr; dy++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    if (level.isLoaded(p) && level.getBlockState(p).is(target)) {
                        return p;
                    }
                }
            }
        }
        return null;
    }
}
