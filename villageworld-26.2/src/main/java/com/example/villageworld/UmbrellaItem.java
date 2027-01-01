package com.example.villageworld;

import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class UmbrellaItem extends Item {
    public UmbrellaItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!VillageWorldMod.ENABLE_STORM_UMBRELLAS) {
            return InteractionResult.PASS;
        }
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel) {
            if (level.isRaining()) {
                player.addEffect(new MobEffectInstance(MobEffects.SPEED, 200, 0, true, false));
                serverLevel.sendParticles(ParticleTypes.SPLASH, player.getX(), player.getY() + 2.2, player.getZ(), 10, 0.45, 0.1, 0.45, 0.04);
                player.sendSystemMessage(Component.literal("§b[Umbrella] §fSheltered from the rain — brisk walking speed granted."));
            } else {
                player.sendSystemMessage(Component.literal("§e[Umbrella] §fSkies are clear right now. Hold it when storms roll in!"));
            }
        }
        return InteractionResult.SUCCESS;
    }
}
