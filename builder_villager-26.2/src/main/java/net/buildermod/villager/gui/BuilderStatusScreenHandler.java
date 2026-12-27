package net.buildermod.villager.gui;

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;
import net.buildermod.villager.registry.ModScreenHandlers;

public final class BuilderStatusScreenHandler extends AbstractContainerMenu {
    public final ModScreenHandlers.BuilderStatusPayload snapshot;

    public BuilderStatusScreenHandler(int syncId, Inventory playerInv, ModScreenHandlers.BuilderStatusPayload payload) {
        super(ModScreenHandlers.BUILDER_STATUS_HANDLER, syncId);
        this.snapshot = payload;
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
