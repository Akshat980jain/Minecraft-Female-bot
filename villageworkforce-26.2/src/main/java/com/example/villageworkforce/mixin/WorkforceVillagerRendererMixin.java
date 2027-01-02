package com.example.villageworkforce.mixin;

import com.example.villageworkforce.WorkforceRenderStateAccess;
import com.example.villageworkforce.WorkforceWorkerAccess;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.world.entity.npc.villager.Villager;
import org.joml.Quaternionf;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(VillagerRenderer.class)
public abstract class WorkforceVillagerRendererMixin {
    @Inject(
        method = "extractRenderState(Lnet/minecraft/world/entity/npc/villager/Villager;Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;F)V",
        at = @At("TAIL"),
        require = 0
    )
    private void villageworkforce$extractWorkState(
        Villager villager,
        VillagerRenderState state,
        float partialTick,
        CallbackInfo ci
    ) {
        if (!(villager instanceof WorkforceWorkerAccess va) || !(state instanceof WorkforceRenderStateAccess sa)) {
            return;
        }
        boolean working = va.vw$isWorking();
        sa.vw$setWorking(working);
        if (working) {
            state.xRot += (float) Math.sin(state.ageInTicks * 0.52F) * 14.0F;
        }
    }

    @Inject(
        method = "scale(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;Lcom/mojang/blaze3d/vertex/PoseStack;)V",
        at = @At("TAIL"),
        require = 0
    )
    private void villageworkforce$animateWorkingPose(
        VillagerRenderState state,
        PoseStack poseStack,
        CallbackInfo ci
    ) {
        if (!(state instanceof WorkforceRenderStateAccess sa) || !sa.vw$isWorking()) {
            return;
        }
        float wave = (float) Math.sin(state.ageInTicks * 0.52F);
        float absWave = Math.abs(wave);
        poseStack.translate(0.0F, -absWave * 0.04F, 0.0F);
        poseStack.scale(1.0F + absWave * 0.03F, 1.0F - absWave * 0.06F, 1.0F + absWave * 0.03F);
        poseStack.mulPose(new Quaternionf().rotateX((float) Math.toRadians(5.0F + wave * 9.0F)));
    }
}
