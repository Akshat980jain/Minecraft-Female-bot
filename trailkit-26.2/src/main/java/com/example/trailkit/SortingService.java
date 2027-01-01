package com.example.trailkit;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.Container;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.entity.BlockEntity;

public final class SortingService {
    private SortingService() {}

    public static void quickStashNearby(ServerLevel level, BlockPos center, ServerPlayer player) {
        int movedItems = 0;
        int containersScanned = 0;

        for (BlockPos pos : BlockPos.betweenClosed(center.offset(-6, -2, -6), center.offset(6, 2, 6))) {
            BlockEntity be = level.getBlockEntity(pos);
            if (!(be instanceof Container container)) continue;
            containersScanned++;

            for (int pSlot = 9; pSlot < 36; pSlot++) {
                ItemStack stack = player.getInventory().getItem(pSlot);
                if (stack.isEmpty() || !containerHasItem(container, stack)) continue;

                int before = stack.getCount();
                insertIntoContainer(container, stack);
                int moved = before - stack.getCount();
                if (moved > 0) {
                    movedItems += moved;
                    container.setChanged();
                }
            }
        }

        level.playSound(null, center, SoundEvents.ITEM_PICKUP, SoundSource.BLOCKS, 0.8f, 1.15f);
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, center.getX() + 0.5, center.getY() + 1.2, center.getZ() + 0.5, 5, 0.4, 0.25, 0.4, 0);
        player.sendSystemMessage(Component.literal(
            "§6[Deposit Lectern] §fStashed §a" + movedItems + "§f item(s) across §e" + containersScanned + "§f nearby container(s)."
        ));
    }

    private static boolean containerHasItem(Container container, ItemStack sample) {
        for (int i = 0; i < container.getContainerSize(); i++) {
            ItemStack s = container.getItem(i);
            if (!s.isEmpty() && ItemStack.isSameItemSameComponents(s, sample)) {
                return true;
            }
        }
        return false;
    }

    private static void insertIntoContainer(Container container, ItemStack incoming) {
        for (int i = 0; i < container.getContainerSize() && !incoming.isEmpty(); i++) {
            if (!container.canPlaceItem(i, incoming)) continue;
            ItemStack slot = container.getItem(i);
            if (!slot.isEmpty() && ItemStack.isSameItemSameComponents(slot, incoming) && slot.getCount() < slot.getMaxStackSize()) {
                int add = Math.min(incoming.getCount(), slot.getMaxStackSize() - slot.getCount());
                slot.grow(add);
                incoming.shrink(add);
            }
        }
        for (int i = 0; i < container.getContainerSize() && !incoming.isEmpty(); i++) {
            if (!container.canPlaceItem(i, incoming)) continue;
            if (container.getItem(i).isEmpty()) {
                container.setItem(i, incoming.copy());
                incoming.setCount(0);
            }
        }
    }
}
