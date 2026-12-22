package com.example.villagergender;

import net.minecraft.world.entity.npc.villager.Villager;

/**
 * Validates that two villagers have opposite genders and are not close relatives (parents/children/siblings) before breeding.
 */
public final class VillagerGenderBreeding {
    private VillagerGenderBreeding() {}

    public static boolean canPairBreed(Villager first, Villager second) {
        return getBreedBlockReason(first, second) == null;
    }

    /** Returns null when allowed, or a human-readable reason explaining why breeding was blocked. */
    public static String getBreedBlockReason(Villager first, Villager second) {
        if (first == null || second == null) {
            return "Missing villager partner";
        }
        if (first == second) {
            return "Same villager cannot breed with itself";
        }
        if (first instanceof VillagerGenderAccess a && second instanceof VillagerGenderAccess b) {
            // Ensure /summon'd or backfilled villagers never stay stuck at default MALE
            a.villagergender$ensureGenderInitialized();
            b.villagergender$ensureGenderInitialized();

            boolean requireOpposite = VillagerGenderConfig.get().requireOppositeGenderToBreed;
            if (requireOpposite && a.villagergender$getGender() == b.villagergender$getGender()) {
                return "Same gender (both " + a.villagergender$getGender().name() + ")";
            }
            boolean avoidInbreeding = VillagerGenderConfig.get().avoidCloseRelativeBreeding;
            if (avoidInbreeding && a.villagergender$getFamilyData().isCloseRelative(first.getUUID(), second.getUUID(), b.villagergender$getFamilyData())) {
                return "Close relatives (parent/child/sibling)";
            }
            return null;
        }
        return null;
    }
}
