package com.example.villagewatch.mixin;

import com.example.villagewatch.ModProfessions;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.layers.VillagerProfessionLayer;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import net.minecraft.client.renderer.entity.state.VillagerDataHolderRenderState;
import net.minecraft.world.entity.npc.villager.VillagerData;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * VillagerProfessionLayer's generic parameter S erases to LivingEntityRenderState in MC 26.2 bytecode,
 * so we inject on the exact erased descriptor and guard with instanceof VillagerDataHolderRenderState.
 */
@Mixin(VillagerProfessionLayer.class)
public abstract class WatchVillagerOverlayMixin {
    @Inject(
        method = "submit(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;ILnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;FF)V",
        at = @At("HEAD"),
        cancellable = true
    )
    private void villagewatch$skipVanillaOverlay(
        PoseStack poseStack,
        SubmitNodeCollector submitNodeCollector,
        int lightCoords,
        LivingEntityRenderState state,
        float yRot,
        float xRot,
        CallbackInfo ci
    ) {
        if (state instanceof VillagerDataHolderRenderState holder) {
            VillagerData data = holder.getVillagerData();
            if (data != null && (data.profession().is(ModProfessions.WATCH_CAPTAIN_KEY)
                || data.profession().is(ModProfessions.INNKEEPER_KEY))) {
                ci.cancel();
            }
        }
    }
}
