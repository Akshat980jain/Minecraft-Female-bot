package com.yourname.villagerrelations.structure;

import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Items;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.Map;

/**
 * Wedding Hall / Chapel blueprint metadata & soft-dependency hook into villagerbuilder / builder_villager (Sec. 10).
 */
public class WeddingHallBlueprint {
    public static final String SCHEMATIC_RESOURCE = "data/villagerrelations/structures/wedding_hall.nbt";
    public static final String CATEGORY = "ceremony";
    public static final int WIDTH = 11;
    public static final int LENGTH = 13;
    public static final int HEIGHT = 8;
    public static final int SEATING_CAPACITY = 12;

    public static void registerIfPresent() {
        if (!VillagerRelations.HAS_VILLAGER_BUILDER) {
            VillagerRelations.LOGGER.info(
                    "villagerbuilder/builder_villager not detected; Wedding Hall schematic ({}) remains available for manual placement.",
                    SCHEMATIC_RESOURCE
            );
            return;
        }
        try {
            Class<?> registryClass = Class.forName("net.buildermod.villager.blueprint.BlueprintRegistry");
            Class<?> entryClass = Class.forName("net.buildermod.villager.blueprint.BlueprintEntry");
            Class<?> tierClass = Class.forName("net.buildermod.villager.blueprint.BlueprintTier");

            Object largeTier = Enum.valueOf(tierClass.asSubclass(Enum.class), "LARGE");
            Identifier blueprintId = Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "wedding_hall");
            Identifier templateId = Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "wedding_hall");

            Map<Item, Integer> materials = Map.of(
                    Items.STONE_BRICKS, 110,
                    Items.OAK_PLANKS, 160,
                    Items.OAK_LOG, 16,
                    Items.DARK_OAK_STAIRS, 130,
                    Items.OAK_STAIRS, 12,
                    BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", "red_carpet")), 10,
                    Items.LANTERN, 4,
                    MRRegistries.ALTAR_STAND.asItem(), 1,
                    MRRegistries.REGISTRY_BOARD.asItem(), 1
            );

            Constructor<?> ctor = entryClass.getConstructor(
                    Identifier.class, String.class, String.class, tierClass,
                    Identifier.class, int.class, int.class, int.class,
                    Direction.class, boolean.class, Map.class
            );
            Object entry = ctor.newInstance(
                    blueprintId, "Wedding Hall", CATEGORY, largeTier,
                    templateId, WIDTH, LENGTH, HEIGHT,
                    Direction.SOUTH, false, materials
            );
            Method registerMethod = registryClass.getMethod("register", entryClass);
            registerMethod.invoke(null, entry);

            VillagerRelations.LOGGER.info("Registered Wedding Hall blueprint (capacity={}) with builder mod.", SEATING_CAPACITY);
        } catch (Throwable ex) {
            VillagerRelations.LOGGER.warn("Could not register Wedding Hall blueprint reflectively; manual structure placement remains available.", ex);
        }
    }
}
