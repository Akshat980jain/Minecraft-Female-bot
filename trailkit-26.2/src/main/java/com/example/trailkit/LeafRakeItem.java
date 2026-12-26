package com.example.trailkit;

import java.util.List;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.ItemTags;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;

public final class LeafRakeItem extends Item {
    public LeafRakeItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_LEAF_RAKE) return InteractionResult.PASS;
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            AABB box = sp.getBoundingBox().inflate(8.0, 4.0, 8.0);
            List<ItemEntity> drops = serverLevel.getEntitiesOfClass(ItemEntity.class, box);
            int gathered = 0;
            for (ItemEntity drop : drops) {
                ItemStack stack = drop.getItem();
                if (isLeafSweepTarget(stack)) {
                    drop.setPos(sp.getX(), sp.getY() + 0.4, sp.getZ());
                    gathered++;
                }
            }
            level.playSound(null, sp.blockPosition(), SoundEvents.BRUSH_GENERIC, SoundSource.PLAYERS, 0.85f, 1.15f);
            serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, sp.getX(), sp.getY() + 0.6, sp.getZ(), 6, 0.8, 0.25, 0.8, 0.01);
            sp.sendSystemMessage(Component.literal("§a[Leaf Rake] §fSwept §e" + gathered + "§f loose drop(s) to your feet."));
        }
        return InteractionResult.SUCCESS;
    }

    private static boolean isLeafSweepTarget(ItemStack s) {
        return s.is(ItemTags.SAPLINGS)
            || s.is(ItemTags.LEAVES)
            || s.is(Items.STICK)
            || s.is(Items.APPLE)
            || s.is(Items.WHEAT_SEEDS)
            || s.is(Items.BEETROOT_SEEDS)
            || s.is(Items.MELON_SEEDS)
            || s.is(Items.PUMPKIN_SEEDS);
    }
}
