package com.example.villagewatch;

import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;

public final class HearthStewItem extends Item {
    public HearthStewItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            int ticks = VillageWatchMod.STEW_WARMTH_SECONDS * 20;
            if (VillageWatchMod.ENABLE_HEARTH_STEW_BUFFS) {
                sp.addEffect(new MobEffectInstance(MobEffects.REGENERATION, Math.min(ticks, 200), 0, true, false));
                sp.addEffect(new MobEffectInstance(MobEffects.SATURATION, 40, 0, true, false));
            }
            level.playSound(null, sp.blockPosition(), SoundEvents.GENERIC_EAT.value(), SoundSource.PLAYERS, 0.9f, 1.0f);
            serverLevel.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, sp.getX(), sp.getY() + 1.4, sp.getZ(), 5, 0.25, 0.2, 0.25, 0.01);
            sp.sendSystemMessage(Component.literal("§6[Hearth] §fWarmed by a steaming bowl of Hearth Stew."));
            if (!sp.getAbilities().instabuild) {
                stack.shrink(1);
            }
        }
        return InteractionResult.SUCCESS;
    }
}
