package com.example.grandarchitect;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;

public final class SitePropsManager {
    private SitePropsManager() {}

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    public static void placeAnchorFlags(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_SITE_ANCHOR_FLAGS || bp == null || !state.placedAnchorFlags.isEmpty()) return;
        Block marker = vanillaBlock("yellow_terracotta");
        Block post = vanillaBlock("oak_fence");
        Block flag = vanillaBlock("blue_wool");
        int[][] corners = { { -1, -1 }, { bp.width, -1 }, { -1, bp.length }, { bp.width, bp.length } };
        for (int[] c : corners) {
            BlockPos base = bp.toWorldPos(state.origin, c[0], 0, c[1], state.facing);
            BlockPos mid = bp.toWorldPos(state.origin, c[0], 1, c[1], state.facing);
            BlockPos top = bp.toWorldPos(state.origin, c[0], 2, c[1], state.facing);
            setTracked(level, base, marker, state.placedAnchorFlags);
            setTracked(level, mid, post, state.placedAnchorFlags);
            setTracked(level, top, flag, state.placedAnchorFlags);
        }
    }

    public static void placeConstructionProps(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        if (!GrandArchitectMod.ENABLE_SCAFFOLDING_AND_CRANES || bp == null || !state.placedScaffolding.isEmpty()) return;
        Block scaff = vanillaBlock("scaffolding");
        Block mast = vanillaBlock("spruce_log");
        Block jib = vanillaBlock("oak_planks");
        Block chain = vanillaBlock("iron_chain");

        int midZ = bp.length / 2;
        int sh = Math.max(2, bp.height - 1);
        for (int y = 0; y < sh; y++) {
            setTracked(level, bp.toWorldPos(state.origin, -1, y, midZ, state.facing), scaff, state.placedScaffolding);
            setTracked(level, bp.toWorldPos(state.origin, bp.width, y, midZ, state.facing), scaff, state.placedScaffolding);
        }
        int craneH = bp.height + 2;
        for (int y = 0; y <= craneH; y++) {
            setTracked(level, bp.toWorldPos(state.origin, -2, y, 0, state.facing), mast, state.placedScaffolding);
        }
        int arm = Math.min(6, Math.max(3, bp.width / 2));
        for (int ax = 1; ax <= arm; ax++) {
            setTracked(level, bp.toWorldPos(state.origin, -2 + ax, craneH, 0, state.facing), jib, state.placedScaffolding);
        }
        for (int cy = craneH - 1; cy >= Math.max(2, craneH - 4); cy--) {
            setTracked(level, bp.toWorldPos(state.origin, -2 + arm, cy, 0, state.facing), chain, state.placedScaffolding);
        }
    }

    public static void cleanupProps(ServerLevel level, ProjectState state) {
        Block air = vanillaBlock("air");
        for (BlockPos p : state.placedScaffolding) {
            level.setBlock(p, air.defaultBlockState(), 3);
        }
        state.placedScaffolding.clear();
        for (BlockPos p : state.placedAnchorFlags) {
            level.setBlock(p, air.defaultBlockState(), 3);
        }
        state.placedAnchorFlags.clear();
    }

    private static void setTracked(ServerLevel level, BlockPos pos, Block block, java.util.List<BlockPos> bucket) {
        if (level.getBlockState(pos).isAir()) {
            level.setBlock(pos, block.defaultBlockState(), 3);
            bucket.add(pos.immutable());
        }
    }
}
