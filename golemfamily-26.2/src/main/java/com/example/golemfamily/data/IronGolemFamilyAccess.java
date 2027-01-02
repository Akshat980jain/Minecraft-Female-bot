package com.example.golemfamily.data;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.NonNullList;
import net.minecraft.world.item.ItemStack;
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

    // Worker job & animation state
    GolemJobRole golemfamily$getJobRole();
    void golemfamily$setJobRole(GolemJobRole role);
    boolean golemfamily$isWorkerActive();
    void golemfamily$setWorkerActive(boolean active);
    int golemfamily$getWorkTimer();
    void golemfamily$setWorkTimer(int ticks);

    BlockPos golemfamily$getWorkAnchor();
    int golemfamily$getTargetY();
    int golemfamily$getWorkRadius();
    void golemfamily$setWorkAnchor(BlockPos pos, int targetY, int radius);

    BlockPos golemfamily$getRouteStart();
    BlockPos golemfamily$getRouteEnd();
    void golemfamily$setMasonRoute(BlockPos start, BlockPos end);
    void golemfamily$clearMasonRoute();

    int golemfamily$getHaulPhase();
    void golemfamily$setHaulPhase(int phase);
    BlockPos golemfamily$getHaulSource();
    BlockPos golemfamily$getHaulDest();
    UUID golemfamily$getOwnerPlayer();
    void golemfamily$assignHaulTask(BlockPos source, BlockPos dest, UUID ownerPlayer);
    void golemfamily$clearHaulTask();

    NonNullList<ItemStack> golemfamily$getCargoItems();
    boolean golemfamily$isCargoDouble();
    boolean golemfamily$isCargoTrapped();
    Direction golemfamily$getCargoFacing();
    void golemfamily$setCargoMeta(boolean isDouble, boolean isTrapped, Direction facing);
}
