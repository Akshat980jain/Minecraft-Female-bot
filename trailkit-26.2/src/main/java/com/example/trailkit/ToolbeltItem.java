package com.example.trailkit;

import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.ItemTags;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;

public final class ToolbeltItem extends Item {
    public ToolbeltItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_TOOLBELT) return InteractionResult.PASS;
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            ItemStack current = sp.getOffhandItem();
            int candidate = findNextToolSlot(sp);
            if (candidate >= 0) {
                ItemStack picked = sp.getInventory().getItem(candidate);
                sp.getInventory().setItem(candidate, current.copy());
                sp.setItemInHand(InteractionHand.OFF_HAND, picked.copy());
                level.playSound(null, sp.blockPosition(), SoundEvents.ARMOR_EQUIP_LEATHER.value(), SoundSource.PLAYERS, 0.85f, 1.1f);
                sp.sendSystemMessage(Component.literal("§6[Toolbelt] §fQuick-swapped §e" + picked.getHoverName().getString() + "§f to off-hand."));
            } else {
                sp.sendSystemMessage(Component.literal("§e[Toolbelt] §fNo spare tool (pickaxe, axe, shovel, or shears) found in pouch."));
            }
        }
        return InteractionResult.SUCCESS;
    }

    private static boolean isSupportedTool(ItemStack s) {
        return !s.isEmpty() && (
            s.is(ItemTags.PICKAXES) || s.is(ItemTags.AXES)
            || s.is(ItemTags.SHOVELS) || s.is(ItemTags.HOES)
            || s.is(net.minecraft.world.item.Items.SHEARS)
        );
    }

    private static boolean sameToolKind(ItemStack a, ItemStack b) {
        if (a.is(ItemTags.PICKAXES)) return b.is(ItemTags.PICKAXES);
        if (a.is(ItemTags.AXES)) return b.is(ItemTags.AXES);
        if (a.is(ItemTags.SHOVELS)) return b.is(ItemTags.SHOVELS);
        if (a.is(ItemTags.HOES)) return b.is(ItemTags.HOES);
        if (a.is(net.minecraft.world.item.Items.SHEARS)) return b.is(net.minecraft.world.item.Items.SHEARS);
        return false;
    }

    public static void tryAutoSwapLowDurability(ServerPlayer player) {
        ItemStack main = player.getMainHandItem();
        if (!isSupportedTool(main) || !main.isDamageableItem()) return;
        int remaining = main.getMaxDamage() - main.getDamageValue();
        if (remaining > TrailKitMod.LOW_DURABILITY_THRESHOLD) return;

        int invSize = player.getInventory().getContainerSize();
        for (int i = 0; i < invSize; i++) {
            ItemStack candidate = player.getInventory().getItem(i);
            if (candidate == main || candidate.isEmpty() || !candidate.isDamageableItem() || !sameToolKind(main, candidate)) continue;
            int backupRemaining = candidate.getMaxDamage() - candidate.getDamageValue();
            if (backupRemaining > TrailKitMod.LOW_DURABILITY_THRESHOLD) {
                player.getInventory().setItem(i, main.copy());
                player.setItemInHand(InteractionHand.MAIN_HAND, candidate.copy());
                player.level().playSound(null, player.blockPosition(), SoundEvents.ARMOR_EQUIP_LEATHER.value(), SoundSource.PLAYERS, 0.9f, 1.25f);
                player.sendSystemMessage(Component.literal("§a[Toolbelt Guard] §fSaved low tool (§c" + remaining + "§f left) — swapped in fresh backup!"));
                return;
            }
        }
    }

    private static int findNextToolSlot(ServerPlayer player) {
        int size = player.getInventory().getContainerSize();
        for (int i = 9; i < size; i++) {
            ItemStack s = player.getInventory().getItem(i);
            if (isSupportedTool(s)) {
                return i;
            }
        }
        return -1;
    }
}
