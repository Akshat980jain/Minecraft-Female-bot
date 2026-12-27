package com.yourname.villagerrelations.item;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.component.TooltipDisplay;

import java.util.function.Consumer;

public class WeddingRingItem extends Item {
    private final String tierName;
    private final int standingBonus;

    public WeddingRingItem(Properties properties, String tierName, int standingBonus) {
        super(properties);
        this.tierName = tierName;
        this.standingBonus = standingBonus;
    }

    public String getTierName() { return tierName; }
    public int getStandingBonus() { return standingBonus; }

    @SuppressWarnings("deprecation")
    @Override
    public void appendHoverText(ItemStack stack, TooltipContext context, TooltipDisplay tooltipDisplay,
                                Consumer<Component> tooltipAdder, TooltipFlag flag) {
        tooltipAdder.accept(Component.literal(tierName + " ceremony ring").withStyle(ChatFormatting.GRAY));
        if (standingBonus > 0) {
            tooltipAdder.accept(Component.literal("+" + standingBonus + " bonus standing")
                    .withStyle(ChatFormatting.GOLD));
        }
    }
}
