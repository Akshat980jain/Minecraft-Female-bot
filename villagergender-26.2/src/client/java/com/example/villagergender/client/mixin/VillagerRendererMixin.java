package com.example.villagergender.client.mixin;

import com.example.villagergender.VillagerGenderAccess;
import com.example.villagergender.client.VillagerGenderClient;
import com.example.villagergender.client.VillagerGenderStateAccess;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.npc.villager.Villager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(VillagerRenderer.class)
public abstract class VillagerRendererMixin {
    // Extraction phase: copy gender and village biome key from Villager into VillagerRenderState
    @Inject(method = "extractRenderState(Lnet/minecraft/world/entity/npc/villager/Villager;Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;F)V", at = @At("TAIL"))
    private void villagergender$extractGender(
            Villager entity, VillagerRenderState state, float partialTick, CallbackInfo ci) {
        if (!(state instanceof VillagerGenderStateAccess stateAccess)) return;
        boolean isFemale = entity instanceof VillagerGenderAccess access
                && access.villagergender$getGender().isFemale();
        stateAccess.villagergender$setFemale(isFemale);
        String biomeKey = entity.getVillagerData().type().unwrapKey()
                .map(key -> key.identifier().getPath())
                .orElse("plains");
        stateAccess.villagergender$setBiomeType(biomeKey);
    }

    // Draw phase: swap crisp 64x64 baby textures (boy + girl) first, then adult female biome/base texture
    @Inject(method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;)Lnet/minecraft/resources/Identifier;", at = @At("HEAD"), cancellable = true)
    private void villagergender$swapFemaleTexture(
            VillagerRenderState state, CallbackInfoReturnable<Identifier> cir) {
        if (!(state instanceof VillagerGenderStateAccess stateAccess)) return;
        if (state.isBaby) {
            Identifier babyTex = stateAccess.villagergender$isFemale()
                    ? VillagerGenderClient.FEMALE_BABY_TEXTURE
                    : VillagerGenderClient.MALE_BABY_TEXTURE;
            if (VillagerGenderClient.hasTextureResource(babyTex)) {
                cir.setReturnValue(babyTex);
                return;
            }
        }
        if (stateAccess.villagergender$isFemale()) {
            cir.setReturnValue(VillagerGenderClient.getFemaleTexture(stateAccess.villagergender$getBiomeType()));
        }
    }
}
