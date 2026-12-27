package com.example.villageworkforce;

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class SpecialistWorkerScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.WorkerOpenPayload snapshot;

    public SpecialistWorkerScreenHandler(int syncId, Inventory inv, ModScreenHandlers.WorkerOpenPayload payload) {
        super(ModScreenHandlers.WORKER_HANDLER, syncId);
        this.snapshot = payload;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) { return ItemStack.EMPTY; }

    @Override
    public boolean stillValid(Player player) { return true; }
}
