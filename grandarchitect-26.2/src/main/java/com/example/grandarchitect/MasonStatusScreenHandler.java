package com.example.grandarchitect;

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class MasonStatusScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.MasonOpenPayload snapshot;

    public MasonStatusScreenHandler(int syncId, Inventory inv, ModScreenHandlers.MasonOpenPayload payload) {
        super(ModScreenHandlers.MASON_HANDLER, syncId);
        this.snapshot = payload;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) { return ItemStack.EMPTY; }

    @Override
    public boolean stillValid(Player player) { return true; }
}
