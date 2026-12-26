package com.example.villagergender.client.mixin;

import com.example.villagergender.client.VillagerGenderStateAccess;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.layers.VillagerProfessionLayer;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Suppresses vanilla villager profession clothing/hat overlays on female villagers.
 * VillagerProfessionLayer's generic type parameter S erases to LivingEntityRenderState in bytecode
 * and is shared with ZombieVillagerRenderer, so we match LivingEntityRenderState and guard via instanceof.
 */
@Mixin(VillagerProfessionLayer.class)
public abstract class VillagerProfessionLayerMixin {
    @Inject(
            method = "submit(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;ILnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V",
            at = @At("HEAD"),
            cancellable = true
    )
    private void villagergender$hideOverlaysOnFemale(
            PoseStack poseStack,
            SubmitNodeCollector collector,
            int packedLight,
            LivingEntityRenderState state,
            float yRot,
            float xRot,
            CallbackInfo ci
    ) {
        if (state instanceof VillagerGenderStateAccess access) {
            if (state.isBaby) {
                ci.cancel();
                return;
            }
            if (access.villagergender$isFemale()) {
                ci.cancel();
            }
        }
    }
}
