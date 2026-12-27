package com.yourname.villagerrelations.mixin.client;

import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.RelationshipState;
import net.minecraft.ChatFormatting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.world.entity.npc.villager.Villager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Appends relationship status icon alongside existing villager nametag/gender symbols in MC 26.2 extractRenderState (Sec. 5.1 & 5.2).
 */
@Mixin(VillagerRenderer.class)
public abstract class VillagerEntityRendererMixin {
    @Inject(
            method = "extractRenderState(Lnet/minecraft/world/entity/npc/villager/Villager;Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;F)V",
            at = @At("TAIL"),
            require = 0
    )
    private void vr$appendStatusIcon(Villager villager, VillagerRenderState state, float partialTick, CallbackInfo ci) {
        VRConfig.ClientConfig cfg = VRConfig.get().client;
        if (!cfg.showRelationshipIcons) {
            return;
        }
        int ordinal = villager.getEntityData().get(RelationshipComponent.RELATIONSHIP_STATE);
        RelationshipState relState = RelationshipState.fromOrdinal(ordinal);
        if (relState == RelationshipState.SINGLE && !cfg.showAffectionTooltip) {
            return;
        }

        MutableComponent out = state.nameTag != null
                ? state.nameTag.copy()
                : villager.getDisplayName().copy();

        if (relState != RelationshipState.SINGLE) {
            out.append(Component.literal(" " + relState.getGlyph())
                    .withStyle(s -> s.withColor(relState.getColorHex())));
        }

        // Optional power-user tooltip while sneaking (Sec. 5.2)
        Minecraft client = Minecraft.getInstance();
        if (cfg.showAffectionTooltip && client.player != null && client.player.isShiftKeyDown()) {
            int aff = villager.getEntityData().get(RelationshipComponent.AFFECTION_LEVEL);
            out.append(Component.literal(" [" + aff + "%]").withStyle(ChatFormatting.GRAY));
        }

        state.nameTag = out;
    }
}
