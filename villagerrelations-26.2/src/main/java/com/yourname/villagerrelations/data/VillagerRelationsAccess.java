package com.yourname.villagerrelations.data;

/**
 * Duck interface implemented by VillagerEntityMixin to expose SynchedEntityData accessors
 * defined directly on Villager (required in MC 26.2 so ClassTreeIdRegistry sizes Builder
 * arrays before any Villager instance is constructed).
 */
public interface VillagerRelationsAccess {
    int vr$getRelationshipState();
    void vr$setRelationshipState(int ordinal);

    int vr$getAffectionLevel();
    void vr$setAffectionLevel(int value);

    String vr$getSpouseUuidStr();
    void vr$setSpouseUuidStr(String value);

    String vr$getCourtingUuidStr();
    void vr$setCourtingUuidStr(String value);

    long vr$getMarriageDay();
    void vr$setMarriageDay(long day);

    int vr$getStandingScore();
    void vr$setStandingScore(int score);

    long vr$getWidowedSince();
    void vr$setWidowedSince(long day);

    boolean vr$isCeremonyPose();
    void vr$setCeremonyPose(boolean value);

    boolean vr$isDoubleBedOccupant();
    void vr$setDoubleBedOccupant(boolean value);

    boolean vr$isElder();
    void vr$setElder(boolean value);

    boolean vr$isMayor();
    void vr$setMayor(boolean value);
}
