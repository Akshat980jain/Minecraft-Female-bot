package com.example.villagergender.client.mixin;

import com.example.villagergender.client.VillagerGenderStateAccess;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.layers.VillagerProfessionLayer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Suppresses vanilla villager profession clothing/hat overlays on female villagers.
 * Verify exact submit(...) descriptor in your IDE against the decompiled MC 26.2 jar
 * (see MC26_VERIFICATION.md).
 */
@Mixin(VillagerProfessionLayer.class)
public abstract class VillagerProfessionLayerMixin {
    @Inject(method = "submit", at = @At("HEAD"), cancellable = true)
    private void villagergender$hideOverlaysOnFemale(
            PoseStack poseStack,
            SubmitNodeCollector collector,
            int packedLight,
            VillagerRenderState state,
            float yRot,
            float xRot,
            CallbackInfo ci
    ) {
        if (((VillagerGenderStateAccess) state).villagergender$isFemale()) {
            ci.cancel();
        }
    }
}
