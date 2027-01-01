package com.example.golemfamily.data;

import java.util.UUID;

public interface IronGolemFamilyAccess {
    GolemGender golemfamily$getGender();
    void golemfamily$setGender(GolemGender gender);
    boolean golemfamily$isGenderInitialized();
    void golemfamily$ensureInitialized();

    GolemLifeStage golemfamily$getLifeStage();
    void golemfamily$setLifeStage(GolemLifeStage stage);

    GolemSize golemfamily$getSize();
    void golemfamily$setSize(GolemSize size);

    GolemOre golemfamily$getOre();
    void golemfamily$setOre(GolemOre ore);

    String golemfamily$getFamilyId();
    void golemfamily$setFamilyId(String familyId);

    MutationTrait golemfamily$getMutationTrait();
    void golemfamily$setMutationTrait(MutationTrait trait);

    UUID golemfamily$getParentA();
    UUID golemfamily$getParentB();
    void golemfamily$setParents(UUID parentA, UUID parentB);
    UUID golemfamily$getMate();
    void golemfamily$setMate(UUID mate);

    int golemfamily$getPregnancyTicks();
    void golemfamily$setPregnancyTicks(int ticks);
    int golemfamily$getAgeTicks();
    void golemfamily$setAgeTicks(int ticks);

    boolean golemfamily$hasPoppyOffering();
    void golemfamily$setPoppyOffering(boolean value);
    int golemfamily$getPoppyTimer();
    void golemfamily$setPendingFather(UUID fatherId);
}
