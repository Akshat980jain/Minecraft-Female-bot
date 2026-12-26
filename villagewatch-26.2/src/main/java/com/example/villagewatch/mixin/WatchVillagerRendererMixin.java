package com.example.villagewatch.mixin;

import com.example.villagewatch.ModProfessions;
import com.example.villagewatch.VillageWatchMod;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.resources.Identifier;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(VillagerRenderer.class)
public abstract class WatchVillagerRendererMixin {
    @Unique
    private static final Identifier WATCH_CAPTAIN_TEX = VillageWatchMod.id("textures/entity/watch_captain.png");
    @Unique
    private static final Identifier INNKEEPER_TEX = VillageWatchMod.id("textures/entity/innkeeper.png");

    @Inject(method = "getTextureLocation(Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;)Lnet/minecraft/resources/Identifier;", at = @At("HEAD"), cancellable = true)
    private void villagewatch$swapCustomTexture(VillagerRenderState state, CallbackInfoReturnable<Identifier> cir) {
        if (state.villagerData == null) return;
        if (state.villagerData.profession().is(ModProfessions.WATCH_CAPTAIN_KEY)) {
            cir.setReturnValue(WATCH_CAPTAIN_TEX);
        } else if (state.villagerData.profession().is(ModProfessions.INNKEEPER_KEY)) {
            cir.setReturnValue(INNKEEPER_TEX);
        }
    }
}
