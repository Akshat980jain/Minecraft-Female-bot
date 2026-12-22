package com.example.villagergender.mixin;

import com.example.villagergender.VillagerGenderAccess;
import com.example.villagergender.VillagerGenderConfig;
import com.example.villagergender.VillagerGenderMod;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.npc.villager.Villager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Injects villager voice pitch scaling on LivingEntity#getVoicePitch,
 * because Villager inherits getVoicePitch() from LivingEntity without overriding it.
 */
@Mixin(LivingEntity.class)
public abstract class LivingEntityVoiceMixin {
    @Inject(method = "getVoicePitch()F", at = @At("RETURN"), cancellable = true)
    private void villagergender$femaleVoicePitch(CallbackInfoReturnable<Float> cir) {
        if (!((Object) this instanceof Villager villager) || !(villager instanceof VillagerGenderAccess access)) {
            return;
        }
        float pitch = cir.getReturnValue();
        VillagerGenderConfig cfg = VillagerGenderConfig.get();
        if (cfg.enableFemaleVoicePitch && access.villagergender$getGender().isFemale()) {
            float scale = cfg.femaleVoicePitchScale >= 1.0F && cfg.femaleVoicePitchScale <= 1.5F
                    ? cfg.femaleVoicePitchScale
                    : VillagerGenderMod.FEMALE_VOICE_PITCH_SCALE;
            pitch *= scale;
        }
        if (villager.isBaby()) {
            pitch *= 1.12F;
        }
        int jitterBucket = Math.floorMod(villager.getUUID().hashCode(), 13) - 6;
        pitch *= 1.0F + (jitterBucket * 0.01F);
        cir.setReturnValue(Math.max(0.65F, Math.min(1.90F, pitch)));
    }
}
