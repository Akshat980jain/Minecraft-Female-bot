package com.example.villagewatch;

import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;

public final class WatchHornItem extends Item {
    public WatchHornItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!VillageWatchMod.ENABLE_RAID_HORN) {
            return InteractionResult.PASS;
        }
        if (!SoundEvents.GOAT_HORN_SOUND_VARIANTS.isEmpty()) {
            level.playSound(null, player.blockPosition(), SoundEvents.GOAT_HORN_SOUND_VARIANTS.get(0).value(), SoundSource.PLAYERS, 1.0f, 1.0f);
        }
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            serverLevel.sendParticles(ParticleTypes.NOTE, sp.getX(), sp.getY() + 2.0, sp.getZ(), 8, 0.8, 0.3, 0.8, 0.05);
            WatchPatrolService.rallyGuardsNear(serverLevel, sp.blockPosition(), sp, true);
            sp.getCooldowns().addCooldown(player.getItemInHand(hand), 80);
            sp.sendOverlayMessage(Component.literal("§cWatch Horn: §fSounded the village watch call!"));
        }
        return InteractionResult.SUCCESS;
    }
}
