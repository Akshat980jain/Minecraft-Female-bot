package com.example.golemfamily.client.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import com.example.golemfamily.client.GolemFamilyClient;
import com.example.golemfamily.client.IronGolemRenderStateAccess;
import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import net.minecraft.client.renderer.entity.IronGolemRenderer;
import net.minecraft.client.renderer.entity.state.IronGolemRenderState;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.animal.golem.IronGolem;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(IronGolemRenderer.class)
public abstract class IronGolemRendererMixin {
    @Inject(
            method = "extractRenderState(Lnet/minecraft/world/entity/animal/golem/IronGolem;Lnet/minecraft/client/renderer/entity/state/IronGolemRenderState;F)V",
            at = @At("TAIL")
    )
    private void gf$extract(IronGolem entity, IronGolemRenderState state, float tickDelta, CallbackInfo ci) {
        if (!(entity instanceof IronGolemFamilyAccess entityAccess) || !(state instanceof IronGolemRenderStateAccess stateAccess)) {
            return;
        }
        GolemGender gender = entityAccess.golemfamily$getGender();
        GolemLifeStage stage = entityAccess.golemfamily$getLifeStage();
        GolemSize size = entityAccess.golemfamily$getSize();
        GolemOre ore = entityAccess.golemfamily$getOre();
        stateAccess.golemfamily$setGender(gender);
        stateAccess.golemfamily$setLifeStage(stage);
        stateAccess.golemfamily$setSize(size);
        stateAccess.golemfamily$setOre(ore);

        // Combine base stage/gender silhouette scale with the chosen Size tier multiplier.
        float stageScale = 1.0f;
        if (stage == GolemLifeStage.BABY) {
            stageScale = 0.55f;
        } else if (gender == GolemGender.FEMALE) {
            stageScale = 0.92f;
        } else if (stage == GolemLifeStage.ELDER) {
            stageScale = 0.96f;
        }
        state.scale = stageScale * size.renderScale;
    }

    @Inject(
            method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/IronGolemRenderState;)Lnet/minecraft/resources/Identifier;",
            at = @At("HEAD"),
            cancellable = true
    )
    private void gf$selectTexture(IronGolemRenderState state, CallbackInfoReturnable<Identifier> cir) {
        if (!(state instanceof IronGolemRenderStateAccess access)) return;
        cir.setReturnValue(GolemFamilyClient.getVariantTexture(
                access.golemfamily$getOre(),
                access.golemfamily$getGender(),
                access.golemfamily$getLifeStage()
        ));
    }

    // Optional fine non-uniform silhouette tweak when IronGolemRenderer exposes scale() directly;
    // require = 0 guarantees zero Mixin crash on MC 26.2 builds where scale lives only on LivingEntityRenderer.
    @Inject(
            method = "scale(Lnet/minecraft/client/renderer/entity/state/IronGolemRenderState;Lcom/mojang/blaze3d/vertex/PoseStack;)V",
            at = @At("TAIL"),
            require = 0
    )
    private void gf$scale(IronGolemRenderState state, PoseStack poseStack, CallbackInfo ci) {
        if (!(state instanceof IronGolemRenderStateAccess access)) return;
        if (access.golemfamily$getLifeStage() == GolemLifeStage.BABY) {
            return;
        }
        if (true && access.golemfamily$getGender() == GolemGender.FEMALE) {
            poseStack.scale(0.98f, 1.02f, 0.98f);
        }
    }
}
