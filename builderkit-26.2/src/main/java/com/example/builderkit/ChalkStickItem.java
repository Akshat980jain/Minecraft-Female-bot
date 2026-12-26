package com.example.builderkit;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;

public final class ChalkStickItem extends Item {
    public ChalkStickItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_CHALK_ARROWS && !BuilderKitMod.ENABLE_BREADCRUMB_DOTS) {
            return InteractionResult.PASS;
        }
        Level level = context.getLevel();
        BlockPos target = context.getClickedPos().relative(context.getClickedFace());
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            double x = target.getX() + 0.5;
            double y = target.getY() + 0.35;
            double z = target.getZ() + 0.5;
            if (BuilderKitMod.ENABLE_BREADCRUMB_DOTS) {
                serverLevel.sendParticles(ParticleTypes.GLOW, x, y, z, 8, 0.25, 0.15, 0.25, 0.01);
            }
            if (BuilderKitMod.ENABLE_CHALK_ARROWS) {
                serverLevel.sendParticles(ParticleTypes.WAX_OFF, x, y + 0.15, z, 6, 0.18, 0.1, 0.18, 0.02);
            }
            level.playSound(null, target, SoundEvents.BRUSH_GENERIC, SoundSource.PLAYERS, 0.7f, 1.3f);
            sp.sendSystemMessage(Component.literal("§f[Chalk] §bMarked breadcrumb at §e" + target.getX() + ", " + target.getY() + ", " + target.getZ() + "§b."));
        }
        return InteractionResult.SUCCESS;
    }
}
