package com.example.golemfamily.worker;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

/**
 * Shared safety guard preventing Mason and Village Leveler golems from ever
 * modifying houses, chests, beds, workstations, crops, or modded structures.
 * Uses version-proof registry path checks so MC 26.2 and future builds stay safe.
 */
public final class GolemBlockSafety {
    private GolemBlockSafety() {}

    public static boolean isProtectedBlock(ServerLevel level, BlockPos pos, BlockState state) {
        if (state == null || state.isAir()) return false;
        if (level.getBlockEntity(pos) != null) return true;

        Block b = state.getBlock();
        if (b == Blocks.BEDROCK || b == Blocks.OBSIDIAN || b == Blocks.CRYING_OBSIDIAN
                || b == Blocks.END_PORTAL_FRAME || b == Blocks.SPAWNER || b == Blocks.BELL
                || b == Blocks.CRAFTING_TABLE || b == Blocks.FURNACE || b == Blocks.BLAST_FURNACE
                || b == Blocks.SMOKER || b == Blocks.SMITHING_TABLE || b == Blocks.CARTOGRAPHY_TABLE
                || b == Blocks.FLETCHING_TABLE || b == Blocks.LOOM || b == Blocks.STONECUTTER
                || b == Blocks.GRINDSTONE || b == Blocks.COMPOSTER || b == Blocks.LECTERN
                || b == Blocks.BREWING_STAND || b == Blocks.CAULDRON || b == Blocks.WATER_CAULDRON
                || b == Blocks.BARREL || b == Blocks.CHEST || b == Blocks.TRAPPED_CHEST
                || b == Blocks.ENDER_CHEST || b == Blocks.HOPPER || b == Blocks.FARMLAND
                || b == Blocks.BEACON || b == Blocks.CONDUIT || b == Blocks.ANVIL
                || b == Blocks.CHIPPED_ANVIL || b == Blocks.DAMAGED_ANVIL
                || b == Blocks.ENCHANTING_TABLE || b == Blocks.BOOKSHELF) {
            return true;
        }

        String path = BuiltInRegistries.BLOCK.getKey(b).getPath();
        String ns = BuiltInRegistries.BLOCK.getKey(b).getNamespace();
        // Protect blocks added by our village/building mods (workstations, double beds, cradles, desks, lanterns)
        if (!"minecraft".equals(ns)) {
            return true;
        }

        return path.endsWith("_bed")
                || path.endsWith("_door")
                || path.endsWith("_trapdoor")
                || path.endsWith("_fence")
                || path.endsWith("_fence_gate")
                || path.endsWith("_wall")
                || path.endsWith("_stairs")
                || path.endsWith("_slab")
                || path.endsWith("_sign")
                || path.endsWith("_hanging_sign")
                || path.endsWith("_banner")
                || path.endsWith("_planks")
                || path.endsWith("_log")
                || path.endsWith("_wood")
                || path.endsWith("_glass")
                || path.endsWith("_pane")
                || path.endsWith("_carpet")
                || path.endsWith("_wool")
                || path.endsWith("_bricks")
                || path.endsWith("_shulker_box")
                || path.endsWith("_lantern")
                || path.endsWith("_torch")
                || path.contains("chest")
                || path.contains("barrel")
                || path.contains("furnace")
                || path.contains("terracotta")
                || path.contains("concrete")
                || path.contains("glazed")
                || path.contains("cradle")
                || path.contains("torch")
                || path.contains("lantern")
                || path.contains("campfire")
                || path.contains("rail")
                || path.contains("redstone")
                || path.contains("piston")
                || path.contains("repeater")
                || path.contains("comparator")
                || path.contains("lever")
                || path.contains("button")
                || path.contains("pressure_plate")
                || path.contains("wheat")
                || path.contains("carrots")
                || path.contains("potatoes")
                || path.contains("beetroots")
                || path.contains("melon_stem")
                || path.contains("pumpkin_stem")
                || path.contains("crop")
                || path.contains("farmland")
                || path.contains("sapling")
                || path.contains("path")
                || path.equals("cobblestone")
                || path.equals("mossy_cobblestone")
                || path.equals("stone_bricks")
                || path.equals("hay_block")
                || path.equals("ladder")
                || path.equals("scaffolding")
                || path.equals("spawner")
                || path.equals("iron_bars")
                || path.equals("chain");
    }

    /** True if this block is natural terrain safe for the Village Leveler to trim or fill. */
    public static boolean isNaturalTerrain(BlockState state) {
        if (state == null) return false;
        Block b = state.getBlock();
        return b == Blocks.GRASS_BLOCK
                || b == Blocks.DIRT
                || b == Blocks.COARSE_DIRT
                || b == Blocks.PODZOL
                || b == Blocks.MYCELIUM
                || b == Blocks.ROOTED_DIRT
                || b == Blocks.SAND
                || b == Blocks.RED_SAND
                || b == Blocks.GRAVEL
                || b == Blocks.CLAY
                || b == Blocks.STONE
                || b == Blocks.ANDESITE
                || b == Blocks.DIORITE
                || b == Blocks.GRANITE
                || b == Blocks.TUFF
                || b == Blocks.DEEPSLATE
                || b == Blocks.SNOW
                || b == Blocks.SNOW_BLOCK
                || b == Blocks.SHORT_GRASS
                || b == Blocks.TALL_GRASS
                || b == Blocks.FERN
                || b == Blocks.LARGE_FERN
                || b == Blocks.DEAD_BUSH
                || b == Blocks.DANDELION
                || b == Blocks.POPPY;
    }

    public static boolean isSolidFloorForChest(ServerLevel level, BlockPos floorPos) {
        BlockState state = level.getBlockState(floorPos);
        if (state.isAir()) return false;
        Block b = state.getBlock();
        if (b == Blocks.WATER || b == Blocks.LAVA || b == Blocks.FIRE || b == Blocks.MAGMA_BLOCK || b == Blocks.CACTUS) {
            return false;
        }
        return state.blocksMotion();
    }

    public static boolean isReplaceableForChest(ServerLevel level, BlockPos pos) {
        BlockState state = level.getBlockState(pos);
        if (state.isAir()) return true;
        Block b = state.getBlock();
        if (b == Blocks.LAVA || b == Blocks.FIRE || b == Blocks.WATER) return false;
        return state.canBeReplaced() && level.getBlockEntity(pos) == null;
    }

    public static boolean isWaterOrGap(ServerLevel level, BlockPos pos) {
        BlockState state = level.getBlockState(pos);
        return state.isAir() || state.getBlock() == Blocks.WATER;
    }
}
