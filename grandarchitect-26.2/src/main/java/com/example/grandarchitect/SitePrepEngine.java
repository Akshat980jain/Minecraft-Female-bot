package com.example.grandarchitect;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import java.util.Set;

public final class SitePrepEngine {
    private static final Set<String> SOFT_CLUTTER = Set.of(
        "short_grass", "tall_grass", "fern", "large_fern", "dead_bush",
        "snow", "dandelion", "poppy", "blue_orchid", "allium", "azure_bluet",
        "oxeye_daisy", "cornflower", "lily_of_the_valley", "oak_leaves",
        "spruce_leaves", "birch_leaves", "jungle_leaves", "acacia_leaves", "dark_oak_leaves"
    );

    private SitePrepEngine() {}

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    public static int prepareSite(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_AUTO_TERRAIN_PREP || bp == null) return 0;
        Block air = vanillaBlock("air");
        Block cobble = vanillaBlock("cobblestone");
        int changed = 0;
        for (int x = -1; x <= bp.width; x++) {
            for (int z = -1; z <= bp.length; z++) {
                // Fill foundation pad dips under Y=0
                BlockPos floorPos = bp.toWorldPos(state.origin, x, -1, z, state.facing);
                BlockState under = level.getBlockState(floorPos);
                if (under.isAir() || under.canBeReplaced()) {
                    level.setBlock(floorPos, cobble.defaultBlockState(), 3);
                    changed++;
                }
                // Clear soft clutter inside footprint
                for (int y = 0; y <= Math.min(8, bp.height); y++) {
                    BlockPos p = bp.toWorldPos(state.origin, x, y, z, state.facing);
                    String path = BuiltInRegistries.BLOCK.getKey(level.getBlockState(p).getBlock()).getPath();
                    if (SOFT_CLUTTER.contains(path)) {
                        level.setBlock(p, air.defaultBlockState(), 3);
                        changed++;
                    }
                }
            }
        }
        state.sitePrepped = true;
        return changed;
    }
}
