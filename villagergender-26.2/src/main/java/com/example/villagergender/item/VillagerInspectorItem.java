package com.example.villagergender.item;

import com.example.villagergender.VillagerGenderAccess;
import net.minecraft.network.chat.Component;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.npc.Villager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;

/**
 * Right-click any villager to inspect identity & family metadata in chat.
 * Register via Registry.register(BuiltInRegistries.ITEM, VillagerGenderMod.id("villager_inspector"), ...).
 */
public class VillagerInspectorItem extends Item {
    public VillagerInspectorItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult interactLivingEntity(
            ItemStack stack, Player player, LivingEntity target, InteractionHand hand) {
        if (target instanceof Villager villager && !player.level().isClientSide()) {
            if (villager instanceof VillagerGenderAccess access) {
                String summary = String.format(
                        "%s — %s (%s)",
                        villager.getName().getString(),
                        access.villagergender$getGender().name(),
                        villager.getVillagerData().type().unwrapKey()
                                .map(k -> k.identifier().getPath()).orElse("plains")
                );
                player.displayClientMessage(Component.literal(summary), false);
            }
            return InteractionResult.SUCCESS;
        }
        return InteractionResult.PASS;
    }
}
