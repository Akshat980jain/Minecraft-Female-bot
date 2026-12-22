package com.example.villagergender;

import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

/**
 * Determines which player-gifted items speed up villager courtship and pairing.
 */
public final class VillagerGiftHandler {
    private VillagerGiftHandler() {}

    public static boolean isCourtshipGift(ItemStack stack) {
        if (stack.isEmpty()) return false;
        return stack.is(Items.POPPY)
                || stack.is(Items.DANDELION)
                || stack.is(Items.SUNFLOWER)
                || stack.is(Items.BREAD);
    }

    public static int affinityBoost(ItemStack stack) {
        if (stack.is(Items.SUNFLOWER)) return 3;
        if (stack.is(Items.POPPY) || stack.is(Items.DANDELION)) return 2;
        if (stack.is(Items.BREAD)) return 1;
        return 0;
    }
}
