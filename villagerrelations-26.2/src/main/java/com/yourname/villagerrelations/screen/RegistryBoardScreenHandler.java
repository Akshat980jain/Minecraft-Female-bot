package com.yourname.villagerrelations.screen;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.phys.Vec3;

/**
 * 5-tab Village Registry Board menu (Sec. 11 & Sec. 22.2):
 * 1. Resident Directory
 * 2. Family Housing Map
 * 3. Standing Ledger
 * 4. Elections
 * 5. Help (always-visible status icon key + 7 guide pages)
 */
public class RegistryBoardScreenHandler extends AbstractContainerMenu {
    private final BlockPos boardPos;

    public RegistryBoardScreenHandler(int containerId, Inventory inv, BlockPos boardPos) {
        super(MRRegistries.REGISTRY_BOARD_SCREEN_HANDLER, containerId);
        this.boardPos = boardPos;
    }

    public BlockPos getBoardPos() {
        return boardPos;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        return ItemStack.EMPTY;
    }

    @Override
    public boolean stillValid(Player player) {
        return player.distanceToSqr(Vec3.atCenterOf(boardPos)) <= 64.0;
    }
}
