package com.example.trailkit;

import net.minecraft.core.BlockPos;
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
import net.minecraft.world.level.block.Blocks;

public final class RoastingStickItem extends Item {
    public RoastingStickItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!TrailKitMod.ENABLE_ROASTING_STICK) return InteractionResult.PASS;
        ItemStack stack = player.getItemInHand(hand);
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            boolean nearFire = isCampfireNearby(serverLevel, sp.blockPosition());
            if (nearFire) {
                sp.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 140, 0, true, false));
                sp.addEffect(new MobEffectInstance(MobEffects.SATURATION, 40, 0, true, false));
                level.playSound(null, sp.blockPosition(), SoundEvents.GENERIC_EAT.value(), SoundSource.PLAYERS, 0.9f, 1.1f);
                serverLevel.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, sp.getX(), sp.getY() + 1.3, sp.getZ(), 5, 0.25, 0.2, 0.25, 0.01);
                sp.sendSystemMessage(Component.literal("§6[Roasting Stick] §fGolden toasted marshmallow! Cozy warmth applied."));
                if (!sp.getAbilities().instabuild) {
                    stack.shrink(1);
                }
            } else {
                sp.sendSystemMessage(Component.literal("§e[Roasting Stick] §fMove within 5 blocks of a campfire to roast."));
            }
        }
        return InteractionResult.SUCCESS;
    }

    private static boolean isCampfireNearby(ServerLevel level, BlockPos center) {
        for (BlockPos pos : BlockPos.betweenClosed(center.offset(-5, -2, -5), center.offset(5, 2, 5))) {
            var state = level.getBlockState(pos);
            if ((state.is(Blocks.CAMPFIRE) || state.is(Blocks.SOUL_CAMPFIRE))
                && state.hasProperty(net.minecraft.world.level.block.CampfireBlock.LIT)
                && state.getValue(net.minecraft.world.level.block.CampfireBlock.LIT)) {
                return true;
            }
        }
        return false;
    }
}
