package com.example.grandarchitect;

import net.minecraft.core.BlockPos;
import net.minecraft.world.Container;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;

public final class SupplyDepotScreenHandler extends AbstractContainerMenu {
    public static final int DEPOT_SLOTS = SupplyDepotBlockEntity.SIZE;
    private static final int PLAYER_INV_END = DEPOT_SLOTS + 36;

    public final Container depotContainer;
    public final BlockPos depotPos;

    public SupplyDepotScreenHandler(int syncId, Inventory playerInv, BlockPos pos) {
        this(syncId, playerInv, new SimpleContainer(DEPOT_SLOTS), pos);
    }

    public SupplyDepotScreenHandler(int syncId, Inventory playerInv, Container depotContainer, BlockPos depotPos) {
        super(ModScreenHandlers.SUPPLY_DEPOT_HANDLER, syncId);
        this.depotContainer = depotContainer;
        this.depotPos = depotPos;

        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                this.addSlot(new Slot(depotContainer, col + row * 9, 8 + col * 18, 24 + row * 18));
            }
        }

        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                this.addSlot(new Slot(playerInv, col + row * 9 + 9, 8 + col * 18, 92 + row * 18));
            }
        }

        for (int col = 0; col < 9; col++) {
            this.addSlot(new Slot(playerInv, col, 8 + col * 18, 150));
        }
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        Slot slot = this.slots.get(index);
        if (slot == null || !slot.hasItem()) {
            return ItemStack.EMPTY;
        }
        ItemStack stack = slot.getItem();
        ItemStack original = stack.copy();

        if (index < DEPOT_SLOTS) {
            if (!this.moveItemStackTo(stack, DEPOT_SLOTS, PLAYER_INV_END, true)) {
                return ItemStack.EMPTY;
            }
        } else {
            if (!this.moveItemStackTo(stack, 0, DEPOT_SLOTS, false)) {
                return ItemStack.EMPTY;
            }
        }

        if (stack.isEmpty()) {
            slot.set(ItemStack.EMPTY);
        } else {
            slot.setChanged();
        }
        if (stack.getCount() == original.getCount()) {
            return ItemStack.EMPTY;
        }
        slot.onTake(player, stack);
        return original;
    }

    @Override
    public boolean stillValid(Player player) {
        return this.depotContainer.stillValid(player);
    }
}
