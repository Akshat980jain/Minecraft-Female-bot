package com.yourname.villagerrelations.screen;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

/**
 * Server-authoritative Gift Exchange & Affection panel menu (Sec. 6.2).
 */
public class GiftExchangeScreenHandler extends AbstractContainerMenu {
    private final BlockPos targetPos;

    public GiftExchangeScreenHandler(int containerId, Inventory inv, BlockPos targetPos) {
        super(MRRegistries.GIFT_EXCHANGE_SCREEN_HANDLER, containerId);
        this.targetPos = targetPos;
    }

    public BlockPos getTargetPos() {
        return targetPos;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        return ItemStack.EMPTY;
    }

    @Override
    public boolean stillValid(Player player) {
        return true;
    }
}
