package net.buildermod.villager.blueprint;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraft.world.level.levelgen.structure.BoundingBox;
import org.jspecify.annotations.Nullable;
import net.buildermod.villager.BuilderVillagerMod;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public final class BlueprintRegistry {
    public record BlockPlacement(BlockPos pos, BlockState state, boolean isDoor) {}

    private static final Map<Identifier, BlueprintEntry> ENTRIES = new LinkedHashMap<>();

    public static void register(BlueprintEntry entry) {
        ENTRIES.put(entry.id(), entry);
    }

    public static Optional<BlueprintEntry> get(Identifier id) {
        return Optional.ofNullable(ENTRIES.get(id));
    }

    public static Collection<BlueprintEntry> all() {
        return ENTRIES.values();
    }

    public static void registerDefaults() {
        ENTRIES.clear();

        register(new BlueprintEntry(
            BuilderVillagerMod.id("small_house"),
            "Small House", "Housing", BlueprintTier.SMALL,
            BuilderVillagerMod.id("housing/small_house"),
            5, 5, 5, Direction.NORTH, false,
            Map.of(Items.COBBLESTONE, 25, Items.OAK_PLANKS, 19, Items.OAK_LOG, 8,
                   Items.DARK_OAK_STAIRS, 40, Items.GLASS_PANE, 3, Items.OAK_DOOR, 1, Items.TORCH, 1)
        ));

        register(new BlueprintEntry(
            BuilderVillagerMod.id("oak_cottage"),
            "Oak Cottage", "Housing", BlueprintTier.MEDIUM,
            BuilderVillagerMod.id("housing/oak_cottage"),
            9, 6, 5, Direction.NORTH, false,
            Map.of(Items.OAK_PLANKS, 52, Items.COBBLESTONE, 50, Items.DARK_OAK_STAIRS, 36,
                   Items.SPRUCE_PLANKS, 18, Items.OAK_LOG, 16, Items.GLASS_PANE, 8,
                   Items.STONE_BRICKS, 4, Items.TORCH, 2, Items.OAK_DOOR, 1)
        ));

        register(new BlueprintEntry(
            BuilderVillagerMod.id("wheat_farmstead"),
            "Wheat Farmstead", "Farms", BlueprintTier.MEDIUM,
            BuilderVillagerMod.id("farms/wheat_farmstead"),
            9, 7, 2, Direction.NORTH, true,
            Map.of(Items.FARMLAND, 30, Items.WHEAT_SEEDS, 30, Items.OAK_LOG, 27,
                   Items.OAK_FENCE, 27, Items.WATER_BUCKET, 5, Items.TORCH, 2, Items.COBBLESTONE, 1)
        ));

        register(new BlueprintEntry(
            BuilderVillagerMod.id("watchtower"),
            "Watchtower", "Utility", BlueprintTier.SMALL,
            BuilderVillagerMod.id("utility/watchtower"),
            4, 4, 8, Direction.NORTH, false,
            Map.of(Items.STONE_BRICKS, 47, Items.OAK_LOG, 20, Items.SPRUCE_PLANKS, 16,
                   Items.IRON_BARS, 8, Items.OAK_FENCE, 8, Items.TORCH, 4, Items.OAK_DOOR, 1)
        ));

        register(new BlueprintEntry(
            BuilderVillagerMod.id("village_hall"),
            "Village Hall", "Housing", BlueprintTier.LARGE,
            BuilderVillagerMod.id("housing/village_hall"),
            12, 7, 6, Direction.NORTH, false,
            Map.of(Items.DARK_OAK_STAIRS, 96, Items.OAK_PLANKS, 60, Items.STONE_BRICKS, 42,
                   Items.COBBLESTONE, 42, Items.OAK_LOG, 24, Items.SPRUCE_PLANKS, 24,
                   Items.GLASS_PANE, 14, Items.OAK_DOOR, 2, Items.TORCH, 2)
        ));

        register(new BlueprintEntry(
            BuilderVillagerMod.id("storage_barn"),
            "Storage Barn", "Utility", BlueprintTier.LARGE,
            BuilderVillagerMod.id("utility/storage_barn"),
            12, 6, 5, Direction.NORTH, false,
            Map.of(Items.SPRUCE_PLANKS, 78, Items.COBBLESTONE, 72, Items.DARK_OAK_STAIRS, 72,
                   Items.OAK_LOG, 12, Items.HAY_BLOCK, 11, Items.OAK_FENCE, 2, Items.TORCH, 2)
        ));
    }

    /**
     * Generates the ordered, rotation-adjusted world block placements for any built-in blueprint,
     * optionally filtered to a single worker's assigned BoundingBox zone (bottom-to-top Y order).
     */
    public static List<BlockPlacement> buildPlacementPlan(
        BlueprintEntry entry,
        BlockPos origin,
        Direction facing,
        @Nullable BoundingBox zoneFilter
    ) {
        List<BlockPlacement> plan = new ArrayList<>();
        String path = entry.id().getPath();
        Direction doorFacing = facing == null ? Direction.NORTH : facing;

        switch (path) {
            case "small_house" -> addSmallHouse(plan, origin, doorFacing, entry.width(), entry.length(), zoneFilter);
            case "oak_cottage" -> addOakCottage(plan, origin, doorFacing, entry.width(), entry.length(), zoneFilter);
            case "wheat_farmstead" -> addWheatFarmstead(plan, origin, doorFacing, entry.width(), entry.length(), zoneFilter);
            case "watchtower" -> addWatchtower(plan, origin, doorFacing, entry.width(), entry.length(), zoneFilter);
            case "village_hall" -> addVillageHall(plan, origin, doorFacing, entry.width(), entry.length(), zoneFilter);
            case "storage_barn" -> addStorageBarn(plan, origin, doorFacing, entry.width(), entry.length(), zoneFilter);
            case "wedding_hall" -> addWeddingHall(plan, origin, doorFacing, entry.width(), entry.length(), zoneFilter);
            default -> addSmallHouse(plan, origin, doorFacing, entry.width(), entry.length(), zoneFilter);
        }

        plan.sort(Comparator
            .comparingInt((BlockPlacement p) -> p.pos().getY())
            .thenComparingInt(p -> p.pos().getZ())
            .thenComparingInt(p -> p.pos().getX()));
        return plan;
    }

    private static void addBlock(
        List<BlockPlacement> plan,
        BlockPos origin,
        Direction facing,
        int w, int l,
        int lx, int ly, int lz,
        BlockState state,
        boolean isDoor,
        @Nullable BoundingBox zoneFilter
    ) {
        BlockPos worldPos = RotationHelper.transformLocalOffset(origin, lx, ly, lz, w, l, facing);
        if (zoneFilter != null && !zoneFilter.isInside(worldPos)) {
            return;
        }
        plan.add(new BlockPlacement(worldPos, state, isDoor));
    }

    private static BlockState oakDoorLower(Direction facing) {
        return Blocks.OAK_DOOR.defaultBlockState()
            .setValue(DoorBlock.FACING, facing)
            .setValue(DoorBlock.HALF, DoubleBlockHalf.LOWER);
    }

    private static BlockState roofStair(int x, int w) {
        Direction dir = x < w / 2 ? Direction.EAST : Direction.WEST;
        return Blocks.DARK_OAK_STAIRS.defaultBlockState()
            .setValue(net.minecraft.world.level.block.StairBlock.FACING, dir);
    }

    private static void addSmallHouse(List<BlockPlacement> plan, BlockPos origin, Direction facing, int w, int l, @Nullable BoundingBox zone) {
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 0, z, Blocks.COBBLESTONE.defaultBlockState(), false, zone);
            }
        }
        for (int y = 1; y <= 2; y++) {
            for (int x = 0; x < w; x++) {
                for (int z = 0; z < l; z++) {
                    boolean edge = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                    if (!edge) continue;
                    boolean corner = (x == 0 || x == w - 1) && (z == 0 || z == l - 1);
                    if (x == 2 && z == 0) {
                        if (y == 1) addBlock(plan, origin, facing, w, l, x, y, z, oakDoorLower(facing), true, zone);
                        continue;
                    }
                    if (y == 2 && ((x == 2 && z == l - 1) || ((x == 0 || x == w - 1) && z == 2))) {
                        addBlock(plan, origin, facing, w, l, x, y, z, Blocks.GLASS_PANE.defaultBlockState(), false, zone);
                        continue;
                    }
                    addBlock(plan, origin, facing, w, l, x, y, z, (corner ? Blocks.OAK_LOG : Blocks.OAK_PLANKS).defaultBlockState(), false, zone);
                }
            }
        }
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 3, z, roofStair(x, w), false, zone);
            }
        }
        for (int x = 1; x < w - 1; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 4, z, roofStair(x, w), false, zone);
            }
        }
        addBlock(plan, origin, facing, w, l, 2, 2, 2, Blocks.TORCH.defaultBlockState(), false, zone);
    }

    private static void addOakCottage(List<BlockPlacement> plan, BlockPos origin, Direction facing, int w, int l, @Nullable BoundingBox zone) {
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                boolean corner = (x == 0 || x == w - 1) && (z == 0 || z == l - 1);
                addBlock(plan, origin, facing, w, l, x, 0, z, (corner ? Blocks.STONE_BRICKS : Blocks.COBBLESTONE).defaultBlockState(), false, zone);
            }
        }
        for (int y = 1; y <= 3; y++) {
            for (int x = 0; x < w; x++) {
                for (int z = 0; z < l; z++) {
                    boolean edge = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                    if (!edge) continue;
                    boolean corner = (x == 0 || x == w - 1) && (z == 0 || z == l - 1);
                    boolean midPost = x == 4 && (z == 0 || z == l - 1);
                    if (x == 4 && z == 0 && y <= 2) {
                        if (y == 1) addBlock(plan, origin, facing, w, l, x, y, z, oakDoorLower(facing), true, zone);
                        continue;
                    }
                    if (y == 2 && (x == 2 || x == 6) && (z == 0 || z == l - 1)) {
                        addBlock(plan, origin, facing, w, l, x, y, z, Blocks.GLASS_PANE.defaultBlockState(), false, zone);
                        continue;
                    }
                    if (y == 2 && (x == 0 || x == w - 1) && (z == 2 || z == 3)) {
                        addBlock(plan, origin, facing, w, l, x, y, z, Blocks.GLASS_PANE.defaultBlockState(), false, zone);
                        continue;
                    }
                    addBlock(plan, origin, facing, w, l, x, y, z, ((corner || midPost) ? Blocks.OAK_LOG : Blocks.OAK_PLANKS).defaultBlockState(), false, zone);
                }
            }
        }
        for (int x = 0; x < w; x++) {
            for (int z = 1; z < l - 1; z++) {
                addBlock(plan, origin, facing, w, l, x, 4, z, Blocks.DARK_OAK_STAIRS.defaultBlockState(), false, zone);
            }
            addBlock(plan, origin, facing, w, l, x, 4, 0, Blocks.SPRUCE_PLANKS.defaultBlockState(), false, zone);
            addBlock(plan, origin, facing, w, l, x, 4, l - 1, Blocks.SPRUCE_PLANKS.defaultBlockState(), false, zone);
        }
        addBlock(plan, origin, facing, w, l, 1, 2, 1, Blocks.TORCH.defaultBlockState(), false, zone);
        addBlock(plan, origin, facing, w, l, 7, 2, 1, Blocks.TORCH.defaultBlockState(), false, zone);
    }

    private static void addWheatFarmstead(List<BlockPlacement> plan, BlockPos origin, Direction facing, int w, int l, @Nullable BoundingBox zone) {
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                boolean border = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                if (border) {
                    if (x == 4 && z == 0) {
                        addBlock(plan, origin, facing, w, l, x, 0, z, Blocks.COBBLESTONE.defaultBlockState(), false, zone);
                    } else {
                        addBlock(plan, origin, facing, w, l, x, 0, z, Blocks.OAK_LOG.defaultBlockState(), false, zone);
                        addBlock(plan, origin, facing, w, l, x, 1, z, Blocks.OAK_FENCE.defaultBlockState(), false, zone);
                    }
                    continue;
                }
                if (z == 3 && x >= 2 && x <= 6) {
                    addBlock(plan, origin, facing, w, l, x, 0, z, Blocks.WATER.defaultBlockState(), false, zone);
                    continue;
                }
                addBlock(plan, origin, facing, w, l, x, 0, z, Blocks.FARMLAND.defaultBlockState(), false, zone);
                addBlock(plan, origin, facing, w, l, x, 1, z, Blocks.WHEAT.defaultBlockState(), false, zone);
            }
        }
        addBlock(plan, origin, facing, w, l, 0, 1, 0, Blocks.TORCH.defaultBlockState(), false, zone);
        addBlock(plan, origin, facing, w, l, w - 1, 1, l - 1, Blocks.TORCH.defaultBlockState(), false, zone);
    }

    private static void addWatchtower(List<BlockPlacement> plan, BlockPos origin, Direction facing, int w, int l, @Nullable BoundingBox zone) {
        for (int y = 0; y < 8; y++) {
            for (int x = 0; x < w; x++) {
                for (int z = 0; z < l; z++) {
                    boolean edge = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                    boolean corner = (x == 0 || x == w - 1) && (z == 0 || z == l - 1);
                    if (y == 0) {
                        addBlock(plan, origin, facing, w, l, x, y, z, Blocks.STONE_BRICKS.defaultBlockState(), false, zone);
                    } else if (y <= 5) {
                        if (!edge) continue;
                        if (y == 1 && x == 1 && z == 0) {
                            addBlock(plan, origin, facing, w, l, x, y, z, oakDoorLower(facing), true, zone);
                            continue;
                        }
                        if ((y == 3 || y == 4) && (x == 1 || x == 2) && (z == 0 || z == l - 1)) {
                            addBlock(plan, origin, facing, w, l, x, y, z, Blocks.IRON_BARS.defaultBlockState(), false, zone);
                            continue;
                        }
                        addBlock(plan, origin, facing, w, l, x, y, z, (corner ? Blocks.OAK_LOG : Blocks.STONE_BRICKS).defaultBlockState(), false, zone);
                    } else if (y == 6) {
                        addBlock(plan, origin, facing, w, l, x, y, z, Blocks.SPRUCE_PLANKS.defaultBlockState(), false, zone);
                    } else {
                        if (corner) addBlock(plan, origin, facing, w, l, x, y, z, Blocks.TORCH.defaultBlockState(), false, zone);
                        else if (edge) addBlock(plan, origin, facing, w, l, x, y, z, Blocks.OAK_FENCE.defaultBlockState(), false, zone);
                    }
                }
            }
        }
    }

    private static void addVillageHall(List<BlockPlacement> plan, BlockPos origin, Direction facing, int w, int l, @Nullable BoundingBox zone) {
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 0, z, ((x + z) % 2 == 0 ? Blocks.STONE_BRICKS : Blocks.COBBLESTONE).defaultBlockState(), false, zone);
            }
        }
        for (int y = 1; y <= 3; y++) {
            for (int x = 0; x < w; x++) {
                for (int z = 0; z < l; z++) {
                    boolean edge = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                    if (!edge) continue;
                    boolean pillar = x == 0 || x == w - 1 || x == 4 || x == 7;
                    if ((x == 5 || x == 6) && z == 0 && y <= 2) {
                        if (y == 1) addBlock(plan, origin, facing, w, l, x, y, z, oakDoorLower(facing), true, zone);
                        continue;
                    }
                    if (y == 2 && !pillar && (z == 0 || z == l - 1)) {
                        addBlock(plan, origin, facing, w, l, x, y, z, Blocks.GLASS_PANE.defaultBlockState(), false, zone);
                        continue;
                    }
                    addBlock(plan, origin, facing, w, l, x, y, z, ((pillar && (z == 0 || z == l - 1)) ? Blocks.OAK_LOG : Blocks.OAK_PLANKS).defaultBlockState(), false, zone);
                }
            }
        }
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 4, z, (z == 0 || z == l - 1 ? Blocks.SPRUCE_PLANKS : Blocks.DARK_OAK_STAIRS).defaultBlockState(), false, zone);
            }
            for (int z = 2; z <= 4; z++) {
                addBlock(plan, origin, facing, w, l, x, 5, z, Blocks.DARK_OAK_STAIRS.defaultBlockState(), false, zone);
            }
        }
        addBlock(plan, origin, facing, w, l, 2, 2, 3, Blocks.TORCH.defaultBlockState(), false, zone);
        addBlock(plan, origin, facing, w, l, 9, 2, 3, Blocks.TORCH.defaultBlockState(), false, zone);
    }

    private static void addStorageBarn(List<BlockPlacement> plan, BlockPos origin, Direction facing, int w, int l, @Nullable BoundingBox zone) {
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 0, z, Blocks.COBBLESTONE.defaultBlockState(), false, zone);
            }
        }
        for (int x = 2; x <= 4; x++) {
            for (int z = 2; z <= 3; z++) {
                addBlock(plan, origin, facing, w, l, x, 1, z, Blocks.HAY_BLOCK.defaultBlockState(), false, zone);
            }
        }
        addBlock(plan, origin, facing, w, l, 3, 2, 2, Blocks.HAY_BLOCK.defaultBlockState(), false, zone);
        for (int x = 8; x <= 9; x++) {
            for (int z = 2; z <= 3; z++) {
                addBlock(plan, origin, facing, w, l, x, 1, z, Blocks.HAY_BLOCK.defaultBlockState(), false, zone);
            }
        }
        for (int y = 1; y <= 3; y++) {
            for (int x = 0; x < w; x++) {
                for (int z = 0; z < l; z++) {
                    boolean edge = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                    if (!edge) continue;
                    boolean corner = (x == 0 || x == w - 1) && (z == 0 || z == l - 1);
                    if ((x == 5 || x == 6) && z == 0 && y <= 2) continue;
                    if (y == 2 && (x == 2 || x == 9) && z == l - 1) {
                        addBlock(plan, origin, facing, w, l, x, y, z, Blocks.OAK_FENCE.defaultBlockState(), false, zone);
                        continue;
                    }
                    addBlock(plan, origin, facing, w, l, x, y, z, (corner ? Blocks.OAK_LOG : Blocks.SPRUCE_PLANKS).defaultBlockState(), false, zone);
                }
            }
        }
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 4, z, roofStair(x, w), false, zone);
            }
        }
        addBlock(plan, origin, facing, w, l, 5, 3, 0, Blocks.TORCH.defaultBlockState(), false, zone);
        addBlock(plan, origin, facing, w, l, 6, 3, 0, Blocks.TORCH.defaultBlockState(), false, zone);
    }

    private static void addWeddingHall(List<BlockPlacement> plan, BlockPos origin, Direction facing, int w, int l, @Nullable BoundingBox zone) {
        int midX = w / 2;
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 0, z, Blocks.STONE_BRICKS.defaultBlockState(), false, zone);
                if (x == midX && z >= 1 && z <= l - 3) {
                    addBlock(plan, origin, facing, w, l, x, 1, z, BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", "red_carpet")).defaultBlockState(), false, zone);
                }
            }
        }
        for (int y = 1; y <= 4; y++) {
            for (int x = 0; x < w; x++) {
                for (int z = 0; z < l; z++) {
                    boolean edge = x == 0 || x == w - 1 || z == 0 || z == l - 1;
                    if (!edge) continue;
                    boolean corner = (x == 0 || x == w - 1) && (z == 0 || z == l - 1);
                    if (x == midX && z == 0 && y <= 2) {
                        if (y == 1) addBlock(plan, origin, facing, w, l, x, y, z, oakDoorLower(facing), true, zone);
                        continue;
                    }
                    if ((y == 2 || y == 3) && (x == 0 || x == w - 1) && z % 3 == 0 && !corner) {
                        addBlock(plan, origin, facing, w, l, x, y, z, Blocks.GLASS_PANE.defaultBlockState(), false, zone);
                        continue;
                    }
                    addBlock(plan, origin, facing, w, l, x, y, z, (corner ? Blocks.OAK_LOG : Blocks.OAK_PLANKS).defaultBlockState(), false, zone);
                }
            }
        }
        // Pews flanking the red carpet aisle
        for (int z = 3; z <= l - 5; z += 2) {
            for (int x = 2; x <= midX - 2; x++) {
                addBlock(plan, origin, facing, w, l, x, 1, z, Blocks.OAK_STAIRS.defaultBlockState().setValue(net.minecraft.world.level.block.StairBlock.FACING, Direction.SOUTH), false, zone);
            }
            for (int x = midX + 2; x <= w - 3; x++) {
                addBlock(plan, origin, facing, w, l, x, 1, z, Blocks.OAK_STAIRS.defaultBlockState().setValue(net.minecraft.world.level.block.StairBlock.FACING, Direction.SOUTH), false, zone);
            }
        }
        // Pitched chapel roof
        for (int x = 0; x < w; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 5, z, roofStair(x, w), false, zone);
            }
        }
        for (int x = 2; x < w - 2; x++) {
            for (int z = 0; z < l; z++) {
                addBlock(plan, origin, facing, w, l, x, 6, z, roofStair(x, w), false, zone);
            }
        }
        // Lanterns & ceremonial dais
        addBlock(plan, origin, facing, w, l, midX - 2, 1, l - 3, Blocks.LANTERN.defaultBlockState(), false, zone);
        addBlock(plan, origin, facing, w, l, midX + 2, 1, l - 3, Blocks.LANTERN.defaultBlockState(), false, zone);
        addBlock(plan, origin, facing, w, l, midX - 2, 1, 2, Blocks.LANTERN.defaultBlockState(), false, zone);
        addBlock(plan, origin, facing, w, l, midX + 2, 1, 2, Blocks.LANTERN.defaultBlockState(), false, zone);
        addBlock(plan, origin, facing, w, l, midX, 1, l - 2, Blocks.STONE_BRICKS.defaultBlockState(), false, zone);
    }
}
