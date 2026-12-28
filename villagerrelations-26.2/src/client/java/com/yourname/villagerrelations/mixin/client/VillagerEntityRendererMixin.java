package com.yourname.villagerrelations.mixin.client;

import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.client.VillagerRelationsOverlayLayer;
import com.yourname.villagerrelations.client.VillagerRelationsStateAccess;
import com.yourname.villagerrelations.config.VRConfig;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.RelationshipState;
import net.minecraft.ChatFormatting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.npc.VillagerModel;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.MobRenderer;
import net.minecraft.client.renderer.entity.VillagerRenderer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.world.entity.npc.villager.Villager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Attaches VillagerRelationsOverlayLayer to VillagerRenderer, copies relationship/civic flags
 * into VillagerRenderState, and appends relationship status icons onto nametags in MC 26.2 (Sec. 5).
 */
@Mixin(VillagerRenderer.class)
public abstract class VillagerEntityRendererMixin extends MobRenderer<Villager, VillagerRenderState, VillagerModel> {
    protected VillagerEntityRendererMixin(EntityRendererProvider.Context context, VillagerModel model, float shadowRadius) {
        super(context, model, shadowRadius);
    }

    @Inject(method = "<init>", at = @At("TAIL"))
    private void vr$addOverlayLayer(EntityRendererProvider.Context context, CallbackInfo ci) {
        this.addLayer(new VillagerRelationsOverlayLayer(this));
    }

    @Inject(
            method = "extractRenderState(Lnet/minecraft/world/entity/npc/villager/Villager;Lnet/minecraft/client/renderer/entity/state/VillagerRenderState;F)V",
            at = @At("TAIL"),
            require = 0
    )
    private void vr$extractOverlayAndStatusIcon(Villager villager, VillagerRenderState state, float partialTick, CallbackInfo ci) {
        if (state instanceof VillagerRelationsStateAccess access) {
            access.vr$setElder(villager.getEntityData().get(RelationshipComponent.IS_ELDER));
            access.vr$setMayor(villager.getEntityData().get(RelationshipComponent.IS_MAYOR));
            access.vr$setCeremonyPose(villager.getEntityData().get(RelationshipComponent.CEREMONY_POSE));
            access.vr$setDoubleBedOccupant(villager.getEntityData().get(RelationshipComponent.BED_DOUBLE_OCCUPANT));
            access.vr$setFemale(vr$detectFemale(villager));
        }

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

    @Unique
    private static boolean vr$detectFemale(Villager villager) {
        if (VillagerRelations.HAS_VILLAGER_GENDER) {
            try {
                Class<?> accessClass = Class.forName("com.example.villagergender.VillagerGenderAccess");
                if (accessClass.isInstance(villager)) {
                    Object gender = accessClass.getMethod("villagergender$getGender").invoke(villager);
                    if (gender != null) {
                        Object isFemale = gender.getClass().getMethod("isFemale").invoke(gender);
                        return Boolean.TRUE.equals(isFemale);
                    }
                }
            } catch (Throwable ignored) {
                // Fall back to deterministic UUID parity below
            }
        }
        return (villager.getUUID().getLeastSignificantBits() & 1L) != 0L;
    }
}
