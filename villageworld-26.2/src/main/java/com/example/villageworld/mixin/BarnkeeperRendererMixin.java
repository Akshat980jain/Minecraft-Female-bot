package com.example.villageworld.mixin;

import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.resources.Identifier;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import com.example.villageworld.ModProfessions;
import com.example.villageworld.VillageWorldMod;

@Mixin(VillagerRenderer.class)
public abstract class BarnkeeperRendererMixin {
    @Unique private static final Identifier BARNKEEPER_TEX = VillageWorldMod.id("textures/entity/barnkeeper.png");

    @Inject(method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;)Lnet/minecraft/resources/Identifier;", at = @At("HEAD"), cancellable = true)
    private void villageWorld$swapBarnkeeperTex(VillagerRenderState state, CallbackInfoReturnable<Identifier> cir) {
        if (state.villagerData != null && state.villagerData.profession().is(ModProfessions.BARNKEEPER_KEY)) {
            cir.setReturnValue(BARNKEEPER_TEX);
        }
    }
}
