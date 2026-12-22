package com.example.villagergender.client;

import java.util.UUID;

/**
 * Deterministic cosmetic animation timing for sleeping eyes, blinking, and subtle robe sway.
 */
public final class VillagerAnimationHelper {
    private VillagerAnimationHelper() {}

    public static boolean isBlinking(UUID uuid, int tickCount, boolean isSleeping) {
        if (isSleeping) {
            return true;
        }
        int offset = Math.floorMod(uuid.hashCode(), 97);
        int cycle = (tickCount + offset) % 100;
        return cycle >= 96;
    }

    public static float computeIdleRobeSway(float ageInTicks, float walkSpeed) {
        return (float) Math.sin(ageInTicks * 0.08F) * (0.015F + walkSpeed * 0.06F);
    }
}
