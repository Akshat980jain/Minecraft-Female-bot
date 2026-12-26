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
            if (sp.isShiftKeyDown()) {
                BlockPos erased = BuilderKitMod.removeChalkMarkerNear(serverLevel.dimension().identifier(), target, 3.0);
                if (erased != null) {
                    level.playSound(null, erased, SoundEvents.BRUSH_GENERIC, SoundSource.PLAYERS, 0.7f, 0.8f);
                    sp.sendOverlayMessage(Component.literal("§fChalk: §eErased marker at " + erased.getX() + ", " + erased.getY() + ", " + erased.getZ()));
                } else {
                    sp.sendOverlayMessage(Component.literal("§fChalk: §7No marker within 3 blocks to erase"));
                }
                return InteractionResult.SUCCESS;
            }

            int total = BuilderKitMod.addChalkMarker(serverLevel.dimension().identifier(), target);
            double x = target.getX() + 0.5;
            double y = target.getY() + 0.25;
            double z = target.getZ() + 0.5;
            if (BuilderKitMod.ENABLE_BREADCRUMB_DOTS) {
                serverLevel.sendParticles(ParticleTypes.GLOW, x, y, z, 8, 0.2, 0.1, 0.2, 0.01);
            }
            if (BuilderKitMod.ENABLE_CHALK_ARROWS) {
                serverLevel.sendParticles(ParticleTypes.WAX_OFF, x, y + 0.15, z, 6, 0.18, 0.1, 0.18, 0.02);
            }
            level.playSound(null, target, SoundEvents.BRUSH_GENERIC, SoundSource.PLAYERS, 0.7f, 1.3f);
            sp.sendOverlayMessage(Component.literal("§fChalk marker saved §7(§e" + total + " active§7 — Sneak+Click to erase)"));
        }
        return InteractionResult.SUCCESS;
    }
}
