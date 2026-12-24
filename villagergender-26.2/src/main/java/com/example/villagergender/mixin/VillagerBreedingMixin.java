package com.example.villagergender.mixin;

import com.example.villagergender.Gender;
import com.example.villagergender.VillagerGenderAccess;
import com.example.villagergender.VillagerGenderBreeding;
import com.example.villagergender.VillagerGenderConfig;
import com.example.villagergender.VillagerGenderMod;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.AgeableMob;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.ai.memory.MemoryModuleType;
import net.minecraft.world.entity.npc.villager.Villager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Enforces opposite-gender breeding pairs and assigns persistent gender, names, surnames,
 * family links, and real twins (8%) to newborn baby villagers.
 */
@Mixin(Villager.class)
public abstract class VillagerBreedingMixin {
    /**
     * Per-thread re-entrancy guard for twin creation.
     * Always set to TRUE *before* creating/finalizing the twin and cleared in a finally block
     * so twin spawning can never recurse into itself or lose the primary baby on exception.
     */
    @Unique
    private static final ThreadLocal<Boolean> villagergender$spawningTwin =
            ThreadLocal.withInitial(() -> Boolean.FALSE);

    // Stop incompatible pairs (same gender / close relatives) from starting heart animations and hanging mid-breed
    @Inject(method = "customServerAiStep(Lnet/minecraft/server/level/ServerLevel;)V", at = @At("HEAD"), require = 0)
    private void villagergender$guardActiveBreedTarget(ServerLevel level, CallbackInfo ci) {
        Villager self = (Villager) (Object) this;
        VillagerGenderBreeding.resolveGender(self);
        if (self.tickCount % 10 != 0) return;
        AgeableMob target = self.getBrain().getMemory(MemoryModuleType.BREED_TARGET).orElse(null);
        if (target instanceof Villager partner) {
            String blockReason = VillagerGenderBreeding.getBreedBlockReason(self, partner);
            if (blockReason != null) {
                self.getBrain().eraseMemory(MemoryModuleType.BREED_TARGET);
                partner.getBrain().eraseMemory(MemoryModuleType.BREED_TARGET);
                level.sendParticles(
                        ParticleTypes.ANGRY_VILLAGER,
                        (self.getX() + partner.getX()) * 0.5,
                        Math.max(self.getY(), partner.getY()) + 2.0,
                        (self.getZ() + partner.getZ()) * 0.5,
                        3, 0.3, 0.2, 0.3, 0.02
                );
                for (ServerPlayer nearby : level.getPlayers(p -> p.distanceToSqr(self) <= 256.0)) {
                    nearby.sendOverlayMessage(Component.literal("Breeding blocked: " + blockReason));
                }
            }
        }
    }

    @Inject(
            method = "getBreedOffspring(Lnet/minecraft/server/level/ServerLevel;Lnet/minecraft/world/entity/AgeableMob;)Lnet/minecraft/world/entity/npc/villager/Villager;",
            at = @At("HEAD"),
            cancellable = true
    )
    private void villagergender$checkOppositeGenderPair(
            ServerLevel level,
            AgeableMob otherParent,
            CallbackInfoReturnable<Villager> cir
    ) {
        Villager self = (Villager) (Object) this;
        if (otherParent instanceof Villager partner) {
            Gender genderA = VillagerGenderBreeding.resolveGender(self);
            Gender genderB = VillagerGenderBreeding.resolveGender(partner);
            String blockReason = VillagerGenderBreeding.getBreedBlockReason(self, partner);
            String outcome = VillagerGenderBreeding.classifyOutcome(blockReason);
            VillagerGenderMod.LOGGER.debug(
                    "[{}] getBreedOffspring check: parentA={} ({}), parentB={} ({}), outcome={}",
                    VillagerGenderMod.MOD_ID, self.getUUID(), genderA.name(), partner.getUUID(), genderB.name(), outcome
            );
            if (blockReason != null) {
                self.getBrain().eraseMemory(MemoryModuleType.BREED_TARGET);
                partner.getBrain().eraseMemory(MemoryModuleType.BREED_TARGET);
                level.sendParticles(
                        ParticleTypes.ANGRY_VILLAGER,
                        (self.getX() + partner.getX()) * 0.5,
                        Math.max(self.getY(), partner.getY()) + 2.0,
                        (self.getZ() + partner.getZ()) * 0.5,
                        3, 0.3, 0.2, 0.3, 0.02
                );
                for (ServerPlayer nearby : level.getPlayers(p -> p.distanceToSqr(self) <= 256.0)) {
                    nearby.sendOverlayMessage(Component.literal("Breeding blocked: " + blockReason));
                }
                VillagerGenderMod.LOGGER.info("[{}] Blocked villager breeding: {}", VillagerGenderMod.MOD_ID, blockReason);
                cir.setReturnValue(null);
            }
        }
    }

    @Inject(
            method = "getBreedOffspring(Lnet/minecraft/server/level/ServerLevel;Lnet/minecraft/world/entity/AgeableMob;)Lnet/minecraft/world/entity/npc/villager/Villager;",
            at = @At("RETURN")
    )
    private void villagergender$assignBabyGender(
            ServerLevel level,
            AgeableMob otherParent,
            CallbackInfoReturnable<Villager> cir
    ) {
        Villager baby = cir.getReturnValue();
        if (baby == null) return;
        baby.setAge(-24000);
        Villager self = (Villager) (Object) this;
        VillagerGenderBreeding.assignBabyAppearance(self, otherParent, baby);
        VillagerGenderBreeding.linkFamilyTree(self, otherParent, baby);

        String genderLabel = baby instanceof VillagerGenderAccess acc ? acc.villagergender$getGender().name() : "UNKNOWN";
        VillagerGenderMod.LOGGER.info("[{}] Baby {} villager born!", VillagerGenderMod.MOD_ID, genderLabel);
        for (ServerPlayer nearby : level.getPlayers(p -> p.distanceToSqr(baby) <= 256.0)) {
            nearby.sendOverlayMessage(Component.literal("A baby " + genderLabel + " villager was born!"));
        }

        if (!Boolean.TRUE.equals(villagergender$spawningTwin.get())) {
            double twinChance = Math.max(0, Math.min(50, VillagerGenderConfig.get().twinChancePercent)) / 100.0;
            if (baby.getRandom().nextDouble() < twinChance) {
                villagergender$spawningTwin.set(Boolean.TRUE);
                try {
                    Villager twin = EntityTypes.VILLAGER.create(level, EntitySpawnReason.BREEDING);
                    if (twin != null) {
                        twin.setVillagerData(baby.getVillagerData());
                        twin.setAge(-24000);
                        twin.snapTo(baby.getX() + 0.35, baby.getY(), baby.getZ() + 0.35, 0.0F, 0.0F);
                        // Assign appearance & family links BEFORE finalizeSpawn so initial spawn hook preserves rolled gender
                        VillagerGenderBreeding.assignBabyAppearance(self, otherParent, twin);
                        VillagerGenderBreeding.linkFamilyTree(self, otherParent, twin);
                        twin.finalizeSpawn(level, level.getCurrentDifficultyAt(twin.blockPosition()), EntitySpawnReason.BREEDING, null);
                        level.addFreshEntity(twin);
                        level.sendParticles(ParticleTypes.HEART, twin.getX(), twin.getY() + 1.0, twin.getZ(), 4, 0.25, 0.2, 0.25, 0.02);
                        Gender gA = VillagerGenderBreeding.resolveGender(self);
                        String pBUuid = otherParent != null ? otherParent.getUUID().toString() : "none";
                        String gB = otherParent instanceof Villager p ? VillagerGenderBreeding.resolveGender(p).name() : "UNKNOWN";
                        VillagerGenderMod.LOGGER.debug(
                                "[{}] getBreedOffspring twin: parentA={} ({}), parentB={} ({}), outcome=twin-spawned, twin={}",
                                VillagerGenderMod.MOD_ID, self.getUUID(), gA.name(), pBUuid, gB, twin.getUUID()
                        );
                    }
                } catch (Throwable ex) {
                    VillagerGenderMod.LOGGER.warn("[{}] Twin spawn failed; primary baby preserved.", VillagerGenderMod.MOD_ID, ex);
                } finally {
                    villagergender$spawningTwin.set(Boolean.FALSE);
                }
            }
        }
    }
}
