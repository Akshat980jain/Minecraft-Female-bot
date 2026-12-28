package com.yourname.villagerrelations.mixin.client;

import com.yourname.villagerrelations.client.VillagerRelationsStateAccess;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

/**
 * Stores Villager Relations overlay flags on VillagerRenderState for MC 26.2 submit-phase rendering.
 */
@Mixin(VillagerRenderState.class)
public abstract class VillagerRenderStateMixin implements VillagerRelationsStateAccess {
    @Unique private boolean vr$elder = false;
    @Unique private boolean vr$mayor = false;
    @Unique private boolean vr$ceremonyPose = false;
    @Unique private boolean vr$doubleBedOccupant = false;
    @Unique private boolean vr$female = false;

    @Override @Unique public boolean vr$isElder() { return this.vr$elder; }
    @Override @Unique public void vr$setElder(boolean value) { this.vr$elder = value; }

    @Override @Unique public boolean vr$isMayor() { return this.vr$mayor; }
    @Override @Unique public void vr$setMayor(boolean value) { this.vr$mayor = value; }

    @Override @Unique public boolean vr$isCeremonyPose() { return this.vr$ceremonyPose; }
    @Override @Unique public void vr$setCeremonyPose(boolean value) { this.vr$ceremonyPose = value; }

    @Override @Unique public boolean vr$isDoubleBedOccupant() { return this.vr$doubleBedOccupant; }
    @Override @Unique public void vr$setDoubleBedOccupant(boolean value) { this.vr$doubleBedOccupant = value; }

    @Override @Unique public boolean vr$isFemale() { return this.vr$female; }
    @Override @Unique public void vr$setFemale(boolean value) { this.vr$female = value; }
}
