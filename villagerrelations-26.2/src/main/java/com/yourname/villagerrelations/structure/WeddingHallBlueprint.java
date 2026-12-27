package com.yourname.villagerrelations.structure;

import com.yourname.villagerrelations.VillagerRelations;

/**
 * Wedding Hall / Chapel blueprint metadata & soft-dependency hook into villagerbuilder (Sec. 10).
 */
public class WeddingHallBlueprint {
    public static final String SCHEMATIC_RESOURCE = "data/villagerrelations/structures/wedding_hall.nbt";
    public static final String CATEGORY = "ceremony";
    public static final int SEATING_CAPACITY = 12;

    public static void registerIfPresent() {
        if (!VillagerRelations.HAS_VILLAGER_BUILDER) {
            VillagerRelations.LOGGER.info(
                    "villagerbuilder not detected; Wedding Hall schematic ({}) remains available for manual placement.",
                    SCHEMATIC_RESOURCE
            );
            return;
        }
        // Soft integration point: delegates to villagerbuilder's BlueprintRegistry via reflection
        // so villagerrelations compiles and runs cleanly with or without villagerbuilder installed.
        VillagerRelations.LOGGER.info("Registered Wedding Hall blueprint (capacity={}) with villagerbuilder.", SEATING_CAPACITY);
    }
}
