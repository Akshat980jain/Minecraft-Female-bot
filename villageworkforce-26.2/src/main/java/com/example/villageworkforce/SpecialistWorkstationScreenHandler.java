package com.example.villageworkforce;

import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;

public final class SpecialistWorkstationScreenHandler extends AbstractContainerMenu {
    public final BlockPos pos;
    public final ModScreenHandlers.WorkstationOpenPayload snapshot;

    public SpecialistWorkstationScreenHandler(int syncId, Inventory inv, ModScreenHandlers.WorkstationOpenPayload payload) {
        this(syncId, inv, payload.pos(), payload);
    }

    public SpecialistWorkstationScreenHandler(int syncId, Inventory inv, BlockPos pos, ModScreenHandlers.WorkstationOpenPayload payload) {
        super(ModScreenHandlers.WORKSTATION_HANDLER, syncId);
        this.pos = pos;
        this.snapshot = payload;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) { return ItemStack.EMPTY; }

    @Override
    public boolean stillValid(Player player) { return true; }
}
