package com.example.villagecharter;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.level.Level;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public final class VillageFestivalService {
    private static final Map<ResourceKey<Level>, BlockPos> ACTIVE_FESTIVALS = new ConcurrentHashMap<>();
    private static final Map<ResourceKey<Level>, Long> LAST_FESTIVAL_DAY = new ConcurrentHashMap<>();

    private VillageFestivalService() {}

    public static void triggerFestival(ServerLevel level, BlockPos pos, ServerPlayer initiator) {
        ACTIVE_FESTIVALS.put(level.dimension(), pos.immutable());
        level.playSound(null, pos, SoundEvents.BELL_BLOCK, SoundSource.BLOCKS, 1.4f, 1.1f);
        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, pos.getX() + 0.5, pos.getY() + 1.8, pos.getZ() + 0.5, 16, 1.5, 0.8, 1.5, 0.05);
        if (VillageCharterMod.ENABLE_FESTIVAL_FIREWORKS) {
            level.sendParticles(ParticleTypes.FIREWORK, pos.getX() + 0.5, pos.getY() + 4.5, pos.getZ() + 0.5, 22, 1.2, 0.8, 1.2, 0.08);
        }
        if (VillageCharterMod.ENABLE_MARKET_DISCOUNTS) {
            for (ServerPlayer sp : level.getEntitiesOfClass(ServerPlayer.class, new net.minecraft.world.phys.AABB(pos).inflate(48))) {
                sp.addEffect(new net.minecraft.world.effect.MobEffectInstance(net.minecraft.world.effect.MobEffects.HERO_OF_THE_VILLAGE, 2400, 0, true, false));
            }
        }
        if (initiator != null) {
            initiator.sendSystemMessage(Component.literal(
                "§e[Festival Day] §fThe village bell rings! Market discounts and celebrations are active nearby."
            ));
        }
    }

    public static void tickLevel(ServerLevel level, long serverTicks) {
        long worldTime = level.getOverworldClockTime();
        long day = worldTime / 24000L;
        long timeOfDay = worldTime % 24000L;
        BlockPos festivalPos = ACTIVE_FESTIVALS.get(level.dimension());

        if (festivalPos != null && level.isLoaded(festivalPos)) {
            if (serverTicks % 80 == 0) {
                level.sendParticles(ParticleTypes.NOTE, festivalPos.getX() + 0.5, festivalPos.getY() + 2.2, festivalPos.getZ() + 0.5, 4, 1.2, 0.4, 1.2, 0.4);
            }
            if (VillageCharterMod.ENABLE_FESTIVAL_FIREWORKS && timeOfDay > 12500 && timeOfDay < 15000 && serverTicks % 200 == 0) {
                level.sendParticles(ParticleTypes.FIREWORK, festivalPos.getX() + 0.5, festivalPos.getY() + 6.0, festivalPos.getZ() + 0.5, 18, 2.0, 1.2, 2.0, 0.09);
            }
        }

        if (festivalPos != null && day > 0 && day % Math.max(1, VillageCharterMod.FESTIVAL_INTERVAL_DAYS) == 0) {
            long last = LAST_FESTIVAL_DAY.getOrDefault(level.dimension(), -1L);
            if (last != day && timeOfDay >= 1000 && timeOfDay <= 1400) {
                LAST_FESTIVAL_DAY.put(level.dimension(), day);
                triggerFestival(level, festivalPos, null);
            }
        }
    }
}
