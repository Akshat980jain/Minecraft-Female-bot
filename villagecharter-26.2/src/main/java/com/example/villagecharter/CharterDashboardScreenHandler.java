package com.example.villagecharter;

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class CharterDashboardScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.DashboardPayload snapshot;

    public CharterDashboardScreenHandler(int syncId, Inventory playerInv, ModScreenHandlers.DashboardPayload payload) {
        super(ModScreenHandlers.DASHBOARD_HANDLER, syncId);
        this.snapshot = payload;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) { return ItemStack.EMPTY; }

    @Override
    public boolean stillValid(Player player) { return true; }
}
