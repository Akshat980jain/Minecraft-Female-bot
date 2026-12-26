package com.example.trailkit;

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
import net.minecraft.world.level.Level;

public final class ThermosFlaskItem extends Item {
    public ThermosFlaskItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_THERMOS_FLASK) return InteractionResult.PASS;
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            sp.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 100, 0, true, false));
            sp.addEffect(new MobEffectInstance(MobEffects.SPEED, 160, 0, true, false));
            sp.getCooldowns().addCooldown(player.getItemInHand(hand), 240);
            level.playSound(null, sp.blockPosition(), SoundEvents.GENERIC_EAT.value(), SoundSource.PLAYERS, 0.75f, 1.25f);
            serverLevel.sendParticles(ParticleTypes.CLOUD, sp.getX(), sp.getY() + 1.4, sp.getZ(), 4, 0.2, 0.15, 0.2, 0.01);
            sp.sendSystemMessage(Component.literal("§b[Thermos Flask] §fSipped warm trail tea — refreshed & steady!"));
        }
        return InteractionResult.SUCCESS;
    }
}
