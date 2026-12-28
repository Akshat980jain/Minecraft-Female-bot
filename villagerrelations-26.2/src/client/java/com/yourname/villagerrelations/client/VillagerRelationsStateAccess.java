package com.yourname.villagerrelations.client;

/**
 * Duck interface implemented on VillagerRenderState via VillagerRenderStateMixin
 * to pass relationship, civic, ceremony, and baby outfit flags into the client render layer.
 */
public interface VillagerRelationsStateAccess {
    boolean vr$isElder();
    void vr$setElder(boolean value);

    boolean vr$isMayor();
    void vr$setMayor(boolean value);

    boolean vr$isCeremonyPose();
    void vr$setCeremonyPose(boolean value);

    boolean vr$isDoubleBedOccupant();
    void vr$setDoubleBedOccupant(boolean value);

    boolean vr$isFemale();
    void vr$setFemale(boolean value);
}
