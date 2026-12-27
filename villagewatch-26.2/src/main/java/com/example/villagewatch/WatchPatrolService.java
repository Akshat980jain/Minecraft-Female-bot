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

    public static void tickLevel(ServerLevel level, long ticks) {
        if (!VillageWatchMod.ENABLE_DUSK_PATROLS || ticks % 240 != 0) return;
        long tod = level.getOverworldClockTime() % 24000L;
        if (tod < 11500L || tod > 23500L) return;
        for (ServerPlayer player : level.players()) {
            BlockPos c = player.blockPosition();
            level.sendParticles(ParticleTypes.FLAME, c.getX() + 0.5, c.getY() + 2.2, c.getZ() + 0.5, 1, 3.0, 0.4, 3.0, 0.008);
        }
    }
}
