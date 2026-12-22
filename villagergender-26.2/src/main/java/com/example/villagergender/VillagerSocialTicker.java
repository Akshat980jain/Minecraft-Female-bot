package com.example.villagergender;

import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.npc.villager.Villager;

/**
 * Periodically spawns subtle heart particles between paired villagers and forms spouse bonds.
 */
public final class VillagerSocialTicker {
    private VillagerSocialTicker() {}

    public static void emitCoupleHearts(ServerLevel level, Villager a, Villager b) {
        if (a == null || b == null) return;
        double mx = (a.getX() + b.getX()) * 0.5;
        double my = Math.max(a.getY(), b.getY()) + 1.9;
        double mz = (a.getZ() + b.getZ()) * 0.5;
        level.sendParticles(ParticleTypes.HEART, mx, my, mz, 2, 0.25, 0.15, 0.25, 0.02);
    }
}
