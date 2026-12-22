package com.example.golemfamily.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Player;

/**
 * Design Spec §3.2 & §3.3 (Known Flaws #1, #2, #6, #8):
 * - Right-click always opens this GUI; material deposits enter via the deposit slot only.
 * - Auto-closes if the player walks beyond MAX_BUILD_RANGE (32 blocks).
 * - Checklist display values are clamped to 100% of required amount.
 */
public class BuilderOrderScreenHandler {
    private final BlockPos builderPos;
    private final BuilderBuildOrder order;

    public BuilderOrderScreenHandler(BlockPos builderPos, BuilderBuildOrder order) {
        this.builderPos = builderPos;
        this.order = order;
    }

    public boolean stillValid(Player player) {
        return player.blockPosition().distSqr(builderPos)
                <= (double) BuilderBuildOrder.MAX_BUILD_RANGE * BuilderBuildOrder.MAX_BUILD_RANGE;
    }

    public BuilderBuildOrder getOrder() {
        return order;
    }
}
