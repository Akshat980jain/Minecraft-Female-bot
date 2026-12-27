package com.yourname.villagerrelations.screen;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.phys.Vec3;

/**
 * 3-panel Officiant Ceremony GUI menu (Sec. 4.3):
 * Panel 1: Eligible Couples (ENGAGED within 32 blocks)
 * Panel 2: Ceremony Scheduler (Immediate / Next Morning / Next Festival)
 * Panel 3: Vow / Ring Selection (Iron / Gold / Diamond)
 */
public class OfficiantScreenHandler extends AbstractContainerMenu {
    private final BlockPos altarPos;

    public OfficiantScreenHandler(int containerId, Inventory inv, BlockPos altarPos) {
        super(MRRegistries.OFFICIANT_SCREEN_HANDLER, containerId);
        this.altarPos = altarPos;
    }

    public BlockPos getAltarPos() {
        return altarPos;
    }

    @Override
    public ItemStack quickMoveStack(Player player, int index) {
        return ItemStack.EMPTY;
    }

    @Override
    public boolean stillValid(Player player) {
        return player.distanceToSqr(Vec3.atCenterOf(altarPos)) <= 64.0;
    }
}
