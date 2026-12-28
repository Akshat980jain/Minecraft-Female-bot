package com.yourname.villagerrelations.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.client.model.npc.VillagerModel;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.RenderLayer;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import net.minecraft.resources.Identifier;

/**
 * Custom MC 26.2 RenderLayer applying Villager Relations overlay textures keyed off
 * IS_ELDER, IS_MAYOR, CEREMONY_POSE, Officiant profession, and baby state.
 */
public class VillagerRelationsOverlayLayer extends RenderLayer<VillagerRenderState, VillagerModel> {
    private static final Identifier OFFICIANT_TEX =
            Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "textures/entity/villager/profession/officiant.png");
    private static final Identifier ELDER_TEX =
            Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "textures/entity/villager/overlay/elder_overlay.png");
    private static final Identifier MAYOR_TEX =
            Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "textures/entity/villager/overlay/mayor_sash.png");
    private static final Identifier BRIDE_CROWN_TEX =
            Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "textures/entity/villager/overlay/bride_flower_crown.png");
    private static final Identifier BABY_BOY_TEX =
            Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "textures/entity/villager/overlay/baby_boy_outfit.png");
    private static final Identifier BABY_GIRL_TEX =
            Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, "textures/entity/villager/overlay/baby_girl_outfit.png");

    public VillagerRelationsOverlayLayer(RenderLayerParent<VillagerRenderState, VillagerModel> parent) {
        super(parent);
    }

    @Override
    public void submit(
            PoseStack poseStack,
            SubmitNodeCollector collector,
            int packedLight,
            VillagerRenderState state,
            float yRot,
            float xRot
    ) {
        if (state.isInvisible || !(state instanceof VillagerRelationsStateAccess access)) {
            return;
        }

        int order = 1;
        if (state.isBaby) {
            Identifier babyTex = access.vr$isFemale() ? BABY_GIRL_TEX : BABY_BOY_TEX;
            coloredCutoutModelCopyLayerRender(this.getParentModel(), babyTex, poseStack, collector, packedLight, state, -1, order++);
            return;
        }

        if (state.villagerData != null && state.villagerData.profession().is(MRRegistries.OFFICIANT_KEY)) {
            coloredCutoutModelCopyLayerRender(this.getParentModel(), OFFICIANT_TEX, poseStack, collector, packedLight, state, -1, order++);
        }

        if (access.vr$isElder()) {
            coloredCutoutModelCopyLayerRender(this.getParentModel(), ELDER_TEX, poseStack, collector, packedLight, state, -1, order++);
        }

        if (access.vr$isMayor()) {
            coloredCutoutModelCopyLayerRender(this.getParentModel(), MAYOR_TEX, poseStack, collector, packedLight, state, -1, order++);
        }

        if (access.vr$isCeremonyPose()) {
            coloredCutoutModelCopyLayerRender(this.getParentModel(), BRIDE_CROWN_TEX, poseStack, collector, packedLight, state, -1, order);
        }
    }
}
