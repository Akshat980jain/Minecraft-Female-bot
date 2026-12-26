package com.example.villagewatch.mixin;

import com.example.villagewatch.ModProfessions;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.layers.VillagerProfessionLayer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(VillagerProfessionLayer.class)
public abstract class WatchVillagerOverlayMixin {
    @Inject(method = "submit", at = @At("HEAD"), cancellable = true)
    private void villagewatch$skipVanillaOverlay(
        PoseStack poseStack,
        SubmitNodeCollector collector,
        int packedLight,
        VillagerRenderState state,
        float netHeadYaw,
        float headPitch,
        CallbackInfo ci
    ) {
        if (state.villagerData == null) return;
        if (state.villagerData.profession().is(ModProfessions.WATCH_CAPTAIN_KEY)
            || state.villagerData.profession().is(ModProfessions.INNKEEPER_KEY)) {
            ci.cancel();
        }
    }
}
