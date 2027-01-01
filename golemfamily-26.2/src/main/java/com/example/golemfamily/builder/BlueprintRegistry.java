package com.example.golemfamily.builder;

import net.minecraft.core.Direction;
import net.minecraft.resources.Identifier;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Shared Blueprint Registry used by both Builder Villagers and on-demand Golem Village placement.
 * Fixed worker counts prepare for deferred v2 Builder Leader (small=1, medium=3, large=6).
 */
public final class BlueprintRegistry {
    public enum WorkerTier {
        SMALL(1),
        MEDIUM(3),
        LARGE(6);

        public final int recommendedWorkers;

        WorkerTier(int recommendedWorkers) {
            this.recommendedWorkers = recommendedWorkers;
        }
    }

    public record Blueprint(
            String id,
            String displayName,
            int widthX,
            int lengthZ,
            int heightY,
            WorkerTier workerTier,
            boolean isFarm,
            Map<Identifier, Integer> requiredMaterials
    ) {
        /** Known Flaw #7 fix: axis-swap footprint when facing EAST or WEST. */
        public int rotatedWidth(Direction facing) {
            return (facing == Direction.EAST || facing == Direction.WEST) ? lengthZ : widthX;
        }

        public int rotatedLength(Direction facing) {
            return (facing == Direction.EAST || facing == Direction.WEST) ? widthX : lengthZ;
        }
    }

    private static final Map<String, Blueprint> REGISTRY = new LinkedHashMap<>();

    static {
        register(new Blueprint(
                "small_house",
                "Small Villager House",
                7, 5, 5,
                WorkerTier.SMALL,
                false,
                Map.ofEntries(Map.entry(Identifier.parse("minecraft:oak_planks"), 64), Map.entry(Identifier.parse("minecraft:cobblestone"), 48), Map.entry(Identifier.parse("minecraft:glass_pane"), 8), Map.entry(Identifier.parse("minecraft:oak_door"), 1))
        ));
        register(new Blueprint(
                "wheat_farm",
                "Irrigated Wheat Farm",
                9, 7, 3,
                WorkerTier.MEDIUM,
                true,
                Map.ofEntries(Map.entry(Identifier.parse("minecraft:oak_log"), 16), Map.entry(Identifier.parse("minecraft:dirt"), 40), Map.entry(Identifier.parse("minecraft:wheat_seeds"), 36), Map.entry(Identifier.parse("minecraft:water_bucket"), 2))
        ));
        register(new Blueprint(
                "golem_nursery",
                "Golem Nursery Pen",
                11, 7, 5,
                WorkerTier.MEDIUM,
                false,
                Map.ofEntries(Map.entry(Identifier.parse("minecraft:mossy_cobblestone"), 72), Map.entry(Identifier.parse("minecraft:iron_bars"), 24), Map.entry(Identifier.parse("minecraft:poppy"), 8), Map.entry(Identifier.parse("minecraft:lantern"), 4))
        ));
        register(new Blueprint(
                "golem_village_hall",
                "Golem Village Hall",
                15, 11, 9,
                WorkerTier.LARGE,
                false,
                Map.ofEntries(Map.entry(Identifier.parse("minecraft:stone_bricks"), 160), Map.entry(Identifier.parse("minecraft:iron_block"), 12), Map.entry(Identifier.parse("minecraft:moss_block"), 40), Map.entry(Identifier.parse("minecraft:lantern"), 12))
        ));
        register(new Blueprint(
                "golem_statue_regular",
                "Ore Golem Monument",
                5, 3, 7,
                WorkerTier.SMALL,
                false,
                Map.ofEntries(Map.entry(Identifier.parse("minecraft:stone_bricks"), 12), Map.entry(Identifier.parse("minecraft:iron_block"), 11), Map.entry(Identifier.parse("minecraft:redstone_lamp"), 1))
        ));
        register(new Blueprint(
                "golem_statue_large",
                "Colossal Ore Golem Build",
                5, 5, 10,
                WorkerTier.LARGE,
                false,
                Map.ofEntries(Map.entry(Identifier.parse("minecraft:stone_bricks"), 25), Map.entry(Identifier.parse("minecraft:iron_block"), 38), Map.entry(Identifier.parse("minecraft:lantern"), 4))
        ));
        register(new Blueprint(
                "golem_foundry_pad",
                "Ore Golem Foundry Pad",
                9, 9, 2,
                WorkerTier.MEDIUM,
                false,
                Map.ofEntries(Map.entry(Identifier.parse("minecraft:stone_bricks"), 32), Map.entry(Identifier.parse("minecraft:iron_block"), 16), Map.entry(Identifier.parse("minecraft:lantern"), 4), Map.entry(Identifier.parse("minecraft:anvil"), 1))
        ));
    }

    private BlueprintRegistry() {}

    public static void register(Blueprint blueprint) {
        REGISTRY.put(blueprint.id(), blueprint);
    }

    public static Blueprint get(String id) {
        return REGISTRY.get(id);
    }

    public static Collection<Blueprint> all() {
        return REGISTRY.values();
    }
}
