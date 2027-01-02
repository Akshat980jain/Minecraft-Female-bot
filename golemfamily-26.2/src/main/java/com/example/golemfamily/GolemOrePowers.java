package com.example.golemfamily;

import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.phys.AABB;

/**
 * Distinct ambient particle auras, supportive village buffs, and melee combat powers
 * for all 11 Ore Golem types. Fires gently on staggered server ticks to stay TPS-friendly.
 */
public final class GolemOrePowers {
    private GolemOrePowers() {}

    public static void tickAndCombat(
            ServerLevel level,
            IronGolem golem,
            GolemOre ore,
            GolemSize size,
            GolemLifeStage stage,
            int ageTicks
    ) {
        if (ore == null) return;
        double scale = (stage == GolemLifeStage.BABY ? 0.55 : 1.0) * size.renderScale;

        // 1) Subtle ambient aura particles every 35 ticks
        if (ageTicks % 35 == 0) {
            emitAmbientAura(level, golem, ore, scale);
        }

        // 2) Supportive village / weather powers every 100 ticks
        if (ageTicks % 100 == 0 && stage != GolemLifeStage.BABY) {
            applyPassiveAura(level, golem, ore);
        }

        // 3) Combat swing power: IronGolem sets attackAnimationTick to 10 on each melee attack
        if (golem.getAttackAnimationTick() == 10) {
            LivingEntity target = golem.getTarget();
            if (target != null && target.isAlive() && target.distanceToSqr(golem) <= 16.0) {
                applyCombatPower(level, golem, target, ore, scale);
            }
        }
    }

    private static void emitAmbientAura(ServerLevel level, IronGolem golem, GolemOre ore, double scale) {
        double x = golem.getX();
        double y = golem.getY() + 1.15 * scale;
        double z = golem.getZ();
        switch (ore) {
            case COAL -> level.sendParticles(ParticleTypes.SMOKE, x, y, z, 2, 0.3, 0.35, 0.3, 0.01);
            case COPPER -> level.sendParticles(level.isThundering() ? ParticleTypes.ELECTRIC_SPARK : ParticleTypes.WAX_OFF, x, y, z, 2, 0.3, 0.35, 0.3, 0.02);
            case GOLD -> level.sendParticles(ParticleTypes.WAX_ON, x, y, z, 2, 0.35, 0.35, 0.35, 0.01);
            case REDSTONE -> level.sendParticles(ParticleTypes.ELECTRIC_SPARK, x, y, z, 2, 0.35, 0.35, 0.35, 0.03);
            case LAPIS -> level.sendParticles(ParticleTypes.ENCHANT, x, y + 0.3, z, 3, 0.35, 0.35, 0.35, 0.05);
            case QUARTZ -> level.sendParticles(ParticleTypes.END_ROD, x, y, z, 1, 0.25, 0.35, 0.25, 0.01);
            case AMETHYST -> level.sendParticles(ParticleTypes.PORTAL, x, y, z, 2, 0.3, 0.35, 0.3, 0.04);
            case EMERALD -> level.sendParticles(ParticleTypes.HAPPY_VILLAGER, x, y, z, 2, 0.35, 0.35, 0.35, 0.02);
            case DIAMOND -> level.sendParticles(ParticleTypes.SNOWFLAKE, x, y, z, 2, 0.3, 0.35, 0.3, 0.02);
            case NETHERITE -> level.sendParticles(ParticleTypes.SOUL_FIRE_FLAME, x, y, z, 2, 0.3, 0.35, 0.3, 0.015);
            case BRONZE -> level.sendParticles(ParticleTypes.WAX_ON, x, y, z, 2, 0.3, 0.35, 0.3, 0.015);
            case ROSE_GOLD -> level.sendParticles(ParticleTypes.CHERRY_LEAVES, x, y + 0.25, z, 2, 0.3, 0.3, 0.3, 0.02);
            case STARFORGE -> {
                level.sendParticles(ParticleTypes.END_ROD, x, y, z, 2, 0.35, 0.35, 0.35, 0.02);
                level.sendParticles(ParticleTypes.SNOWFLAKE, x, y + 0.15, z, 1, 0.25, 0.25, 0.25, 0.01);
            }
            default -> {}
        }
    }

    private static void applyPassiveAura(ServerLevel level, IronGolem golem, GolemOre ore) {
        AABB area = golem.getBoundingBox().inflate(6.0);
        switch (ore) {
            case COPPER -> {
                if (level.isThundering()) {
                    golem.addEffect(new MobEffectInstance(MobEffects.SPEED, 140, 0, true, false));
                }
            }
            case GOLD -> {
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, area)) {
                    player.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 120, 0, true, false));
                }
            }
            case LAPIS -> {
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, area)) {
                    player.addEffect(new MobEffectInstance(MobEffects.RESISTANCE, 140, 0, true, false));
                }
            }
            case EMERALD -> {
                AABB villageBox = golem.getBoundingBox().inflate(8.0);
                for (Villager villager : level.getEntitiesOfClass(Villager.class, villageBox)) {
                    if (villager.getHealth() < villager.getMaxHealth()) {
                        villager.heal(3.0f);
                        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, villager.getX(), villager.getY() + 1.5, villager.getZ(), 3, 0.25, 0.25, 0.25, 0.02);
                    }
                }
            }
            case NETHERITE -> golem.addEffect(new MobEffectInstance(MobEffects.FIRE_RESISTANCE, 200, 0, true, false));
            case BRONZE -> {
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, area)) {
                    player.addEffect(new MobEffectInstance(MobEffects.RESISTANCE, 120, 0, true, false));
                }
            }
            case ROSE_GOLD -> {
                AABB healBox = golem.getBoundingBox().inflate(8.0);
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, healBox)) {
                    player.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 120, 0, true, false));
                }
                for (Villager villager : level.getEntitiesOfClass(Villager.class, healBox)) {
                    if (villager.getHealth() < villager.getMaxHealth()) {
                        villager.heal(3.0f);
                        level.sendParticles(ParticleTypes.CHERRY_LEAVES, villager.getX(), villager.getY() + 1.5, villager.getZ(), 3, 0.25, 0.25, 0.25, 0.02);
                    }
                }
            }
            case STARFORGE -> {
                golem.addEffect(new MobEffectInstance(MobEffects.FIRE_RESISTANCE, 240, 0, true, false));
                for (ServerPlayer player : level.getEntitiesOfClass(ServerPlayer.class, golem.getBoundingBox().inflate(8.0))) {
                    player.addEffect(new MobEffectInstance(MobEffects.RESISTANCE, 140, 1, true, false));
                }
            }
            default -> {}
        }
    }

    private static void applyCombatPower(
            ServerLevel level,
            IronGolem golem,
            LivingEntity target,
            GolemOre ore,
            double scale
    ) {
        double tx = target.getX();
        double ty = target.getY() + target.getBbHeight() * 0.6;
        double tz = target.getZ();
        double dx = tx - golem.getX();
        double dz = tz - golem.getZ();
        double dist = Math.max(0.01, Math.sqrt(dx * dx + dz * dz));
        double nx = dx / dist;
        double nz = dz / dist;

        switch (ore) {
            case IRON -> level.sendParticles(ParticleTypes.CRIT, tx, ty, tz, 6, 0.25, 0.25, 0.25, 0.08);
            case COAL -> {
                target.setRemainingFireTicks(Math.max(target.getRemainingFireTicks(), 60));
                level.sendParticles(ParticleTypes.FLAME, tx, ty, tz, 10, 0.3, 0.3, 0.3, 0.05);
            }
            case COPPER -> {
                target.push(nx * 0.35, 0.18, nz * 0.35);
                level.sendParticles(ParticleTypes.ELECTRIC_SPARK, tx, ty, tz, 14, 0.35, 0.35, 0.35, 0.12);
                golem.playSound(SoundEvents.EXPERIENCE_ORB_PICKUP, 0.6f, 1.8f);
            }
            case GOLD -> level.sendParticles(ParticleTypes.WAX_ON, tx, ty, tz, 10, 0.3, 0.3, 0.3, 0.08);
            case REDSTONE -> {
                target.push(nx * 0.6, 0.26, nz * 0.6);
                level.sendParticles(ParticleTypes.ELECTRIC_SPARK, tx, ty, tz, 16, 0.4, 0.35, 0.4, 0.16);
            }
            case LAPIS -> {
                target.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, 80, 0));
                level.sendParticles(ParticleTypes.ENCHANT, tx, ty, tz, 14, 0.35, 0.4, 0.35, 0.12);
            }
            case QUARTZ -> {
                target.addEffect(new MobEffectInstance(MobEffects.GLOWING, 120, 0));
                level.sendParticles(ParticleTypes.END_ROD, tx, ty, tz, 10, 0.3, 0.35, 0.3, 0.08);
            }
            case AMETHYST -> {
                target.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 80, 0));
                level.sendParticles(ParticleTypes.PORTAL, tx, ty, tz, 12, 0.35, 0.35, 0.35, 0.1);
                golem.playSound(SoundEvents.BELL_BLOCK, 0.4f, 1.75f);
            }
            case EMERALD -> level.sendParticles(ParticleTypes.HAPPY_VILLAGER, tx, ty, tz, 8, 0.3, 0.3, 0.3, 0.05);
            case DIAMOND -> {
                target.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 60, 1));
                target.push(nx * 0.4, 0.2, nz * 0.4);
                level.sendParticles(ParticleTypes.SNOWFLAKE, tx, ty, tz, 14, 0.35, 0.35, 0.35, 0.08);
            }
            case NETHERITE -> {
                target.setRemainingFireTicks(Math.max(target.getRemainingFireTicks(), 100));
                target.push(nx * 0.72 * scale, 0.3, nz * 0.72 * scale);
                level.sendParticles(ParticleTypes.SOUL_FIRE_FLAME, tx, ty, tz, 14, 0.4, 0.35, 0.4, 0.07);
                level.sendParticles(ParticleTypes.EXPLOSION, tx, ty, tz, 1, 0.1, 0.1, 0.1, 0.0);
                golem.playSound(SoundEvents.ANVIL_USE, 0.45f, 0.65f);
            }
            case BRONZE -> {
                golem.addEffect(new MobEffectInstance(MobEffects.RESISTANCE, 80, 0, true, false));
                target.push(nx * 0.42, 0.2, nz * 0.42);
                level.sendParticles(ParticleTypes.WAX_ON, tx, ty, tz, 10, 0.3, 0.3, 0.3, 0.08);
            }
            case ROSE_GOLD -> {
                golem.heal(2.0f);
                level.sendParticles(ParticleTypes.CHERRY_LEAVES, tx, ty, tz, 12, 0.35, 0.35, 0.35, 0.06);
                golem.playSound(SoundEvents.BELL_BLOCK, 0.35f, 1.9f);
            }
            case STARFORGE -> {
                target.setRemainingFireTicks(Math.max(target.getRemainingFireTicks(), 80));
                target.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 80, 1));
                target.push(nx * 0.85 * scale, 0.34, nz * 0.85 * scale);
                level.sendParticles(ParticleTypes.END_ROD, tx, ty, tz, 14, 0.45, 0.4, 0.45, 0.1);
                level.sendParticles(ParticleTypes.SNOWFLAKE, tx, ty, tz, 12, 0.4, 0.35, 0.4, 0.08);
                level.sendParticles(ParticleTypes.EXPLOSION, tx, ty, tz, 1, 0.1, 0.1, 0.1, 0.0);
                golem.playSound(SoundEvents.ANVIL_USE, 0.55f, 0.9f);
            }
        }
    }
}
