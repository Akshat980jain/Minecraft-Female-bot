package com.example.grandarchitect;

import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class ArchitectCommandScreenHandler extends AbstractContainerMenu {
    public final BlockPos tablePos;
    public final ModScreenHandlers.ArchitectOpenPayload snapshot;

    public ArchitectCommandScreenHandler(int syncId, Inventory playerInv, ModScreenHandlers.ArchitectOpenPayload payload) {
        this(syncId, playerInv, payload.tablePos(), payload);
    }

    public ArchitectCommandScreenHandler(int syncId, Inventory playerInv, BlockPos tablePos, ModScreenHandlers.ArchitectOpenPayload payload) {
        super(ModScreenHandlers.ARCHITECT_HANDLER, syncId);
        this.tablePos = tablePos;
        this.snapshot = payload;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        return ItemStack.EMPTY;
    }

    @Override
    public boolean stillValid(Player player) {
        return player.distanceToSqr(tablePos.getX() + 0.5, tablePos.getY() + 0.5, tablePos.getZ() + 0.5) <= 64.0;
    }
}
