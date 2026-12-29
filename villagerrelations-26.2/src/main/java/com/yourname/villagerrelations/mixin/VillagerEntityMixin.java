package com.yourname.villagerrelations.mixin;

import com.yourname.villagerrelations.block.CradleBlock;
import com.yourname.villagerrelations.block.DoubleBedBlock;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.data.RelationshipState;
import com.yourname.villagerrelations.data.VillagerRelationsAccess;
import com.yourname.villagerrelations.profession.OfficiantBrain;
import net.minecraft.core.BlockPos;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.AgeableMob;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Injects SynchedEntityData, ValueInput/ValueOutput Codec persistence, daily decay/mourning ticks,
 * Officiant ceremony execution, DoubleBed provisional claiming, and Cradle newborn anchoring (Sec. 8, 9, 10, 17).
 *
 * CRITICAL: All EntityDataAccessor fields MUST be declared directly inside this @Mixin(Villager.class)
 * so they register during Villager.<clinit> before SynchedEntityData.Builder allocates itemsById.
 */
@Mixin(Villager.class)
public abstract class VillagerEntityMixin implements VillagerRelationsAccess {
    @Unique
    private static final EntityDataAccessor<Integer> VR_RELATIONSHIP_STATE =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);
    @Unique
    private static final EntityDataAccessor<Integer> VR_AFFECTION_LEVEL =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);
    @Unique
    private static final EntityDataAccessor<String> VR_SPOUSE_UUID =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.STRING);
    @Unique
    private static final EntityDataAccessor<String> VR_COURTING_UUID =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.STRING);
    @Unique
    private static final EntityDataAccessor<Long> VR_MARRIAGE_DAY =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.LONG);
    @Unique
    private static final EntityDataAccessor<Integer> VR_STANDING_SCORE =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.INT);
    @Unique
    private static final EntityDataAccessor<Long> VR_WIDOWED_SINCE =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.LONG);
    @Unique
    private static final EntityDataAccessor<Boolean> VR_CEREMONY_POSE =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);
    @Unique
    private static final EntityDataAccessor<Boolean> VR_BED_DOUBLE_OCCUPANT =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);
    @Unique
    private static final EntityDataAccessor<Boolean> VR_IS_ELDER =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);
    @Unique
    private static final EntityDataAccessor<Boolean> VR_IS_MAYOR =
            SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);

    @Unique
    private long vr$lastCheckedDay = -1L;

    @Inject(method = "defineSynchedData", at = @At("TAIL"))
    private void vr$initRelationshipData(SynchedEntityData.Builder builder, CallbackInfo ci) {
        builder.define(VR_RELATIONSHIP_STATE, RelationshipState.SINGLE.getOrdinalId());
        builder.define(VR_AFFECTION_LEVEL, 0);
        builder.define(VR_SPOUSE_UUID, "");
        builder.define(VR_COURTING_UUID, "");
        builder.define(VR_MARRIAGE_DAY, -1L);
        builder.define(VR_STANDING_SCORE, 0);
        builder.define(VR_WIDOWED_SINCE, -1L);
        builder.define(VR_CEREMONY_POSE, false);
        builder.define(VR_BED_DOUBLE_OCCUPANT, false);
        builder.define(VR_IS_ELDER, false);
        builder.define(VR_IS_MAYOR, false);
    }

    @Inject(method = "addAdditionalSaveData", at = @At("TAIL"))
    private void vr$writeRelationshipData(ValueOutput output, CallbackInfo ci) {
        Villager self = (Villager) (Object) this;
        output.store(RelationshipComponent.NBT_KEY, RelationshipComponent.CODEC,
                RelationshipComponent.get(self).toData());
    }

    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void vr$readRelationshipData(ValueInput input, CallbackInfo ci) {
        Villager self = (Villager) (Object) this;
        input.read(RelationshipComponent.NBT_KEY, RelationshipComponent.CODEC).ifPresent(data -> {
            RelationshipComponent rc = RelationshipComponent.get(self);
            rc.fromData(data);
            rc.syncToTracker(self);
        });
    }

    @Inject(
            method = "getBreedOffspring(Lnet/minecraft/server/level/ServerLevel;Lnet/minecraft/world/entity/AgeableMob;)Lnet/minecraft/world/entity/npc/villager/Villager;",
            at = @At("RETURN")
    )
    private void vr$anchorNewbornToCradle(ServerLevel level, AgeableMob otherParent, CallbackInfoReturnable<Villager> cir) {
        Villager baby = cir.getReturnValue();
        if (baby == null) {
            return;
        }
        Villager self = (Villager) (Object) this;
        Villager partner = otherParent instanceof Villager v ? v : null;
        CradleBlock.tryAnchorNewborn(level, baby, self, partner);
    }

    @Inject(method = "tick", at = @At("TAIL"))
    private void vr$tickRelationships(CallbackInfo ci) {
        Villager self = (Villager) (Object) this;
        if (!(self.level() instanceof ServerLevel serverLevel)) {
            return;
        }
        RelationshipComponent rc = RelationshipComponent.get(self);
        rc.tickMourning(self);

        // Drive Officiant ceremony AI reliably when a wedding is queued
        if (self.tickCount % 5 == 0) {
            OfficiantBrain.tickOfficiant(serverLevel, self);
        }

        // Release Cradle anchor periodically once a villager matures into an adult
        if (!self.isBaby() && self.tickCount % 100 == 0) {
            CradleBlock.releaseIfGrown(serverLevel, self);
        }

        boolean doubleOccupant = false;
        if (self.isSleeping() && self.getSleepingPos().isPresent()) {
            BlockPos sleepPos = self.getSleepingPos().get();
            if (serverLevel.isLoaded(sleepPos) && serverLevel.getBlockState(sleepPos).getBlock() instanceof DoubleBedBlock) {
                DoubleBedBlock.tryProvisionalClaim(serverLevel, sleepPos, self);
                doubleOccupant = rc.getSpouseUuid() != null;
            }
        }
        if (this.vr$isDoubleBedOccupant() != doubleOccupant) {
            this.vr$setDoubleBedOccupant(doubleOccupant);
        }

        long currentDay = serverLevel.getOverworldClockTime() / 24000L;
        if (vr$lastCheckedDay == -1L) {
            vr$lastCheckedDay = currentDay;
        } else if (currentDay > vr$lastCheckedDay) {
            vr$lastCheckedDay = currentDay;
            rc.tickDaily(self, serverLevel, currentDay);
        }
    }

    // --- VillagerRelationsAccess implementation ---

    @Override @Unique public int vr$getRelationshipState() {
        return ((Villager) (Object) this).getEntityData().get(VR_RELATIONSHIP_STATE);
    }
    @Override @Unique public void vr$setRelationshipState(int ordinal) {
        ((Villager) (Object) this).getEntityData().set(VR_RELATIONSHIP_STATE, ordinal);
    }

    @Override @Unique public int vr$getAffectionLevel() {
        return ((Villager) (Object) this).getEntityData().get(VR_AFFECTION_LEVEL);
    }
    @Override @Unique public void vr$setAffectionLevel(int value) {
        ((Villager) (Object) this).getEntityData().set(VR_AFFECTION_LEVEL, value);
    }

    @Override @Unique public String vr$getSpouseUuidStr() {
        return ((Villager) (Object) this).getEntityData().get(VR_SPOUSE_UUID);
    }
    @Override @Unique public void vr$setSpouseUuidStr(String value) {
        ((Villager) (Object) this).getEntityData().set(VR_SPOUSE_UUID, value == null ? "" : value);
    }

    @Override @Unique public String vr$getCourtingUuidStr() {
        return ((Villager) (Object) this).getEntityData().get(VR_COURTING_UUID);
    }
    @Override @Unique public void vr$setCourtingUuidStr(String value) {
        ((Villager) (Object) this).getEntityData().set(VR_COURTING_UUID, value == null ? "" : value);
    }

    @Override @Unique public long vr$getMarriageDay() {
        return ((Villager) (Object) this).getEntityData().get(VR_MARRIAGE_DAY);
    }
    @Override @Unique public void vr$setMarriageDay(long day) {
        ((Villager) (Object) this).getEntityData().set(VR_MARRIAGE_DAY, day);
    }

    @Override @Unique public int vr$getStandingScore() {
        return ((Villager) (Object) this).getEntityData().get(VR_STANDING_SCORE);
    }
    @Override @Unique public void vr$setStandingScore(int score) {
        ((Villager) (Object) this).getEntityData().set(VR_STANDING_SCORE, score);
    }

    @Override @Unique public long vr$getWidowedSince() {
        return ((Villager) (Object) this).getEntityData().get(VR_WIDOWED_SINCE);
    }
    @Override @Unique public void vr$setWidowedSince(long day) {
        ((Villager) (Object) this).getEntityData().set(VR_WIDOWED_SINCE, day);
    }

    @Override @Unique public boolean vr$isCeremonyPose() {
        return ((Villager) (Object) this).getEntityData().get(VR_CEREMONY_POSE);
    }
    @Override @Unique public void vr$setCeremonyPose(boolean value) {
        ((Villager) (Object) this).getEntityData().set(VR_CEREMONY_POSE, value);
    }

    @Override @Unique public boolean vr$isDoubleBedOccupant() {
        return ((Villager) (Object) this).getEntityData().get(VR_BED_DOUBLE_OCCUPANT);
    }
    @Override @Unique public void vr$setDoubleBedOccupant(boolean value) {
        ((Villager) (Object) this).getEntityData().set(VR_BED_DOUBLE_OCCUPANT, value);
    }

    @Override @Unique public boolean vr$isElder() {
        return ((Villager) (Object) this).getEntityData().get(VR_IS_ELDER);
    }
    @Override @Unique public void vr$setElder(boolean value) {
        ((Villager) (Object) this).getEntityData().set(VR_IS_ELDER, value);
    }

    @Override @Unique public boolean vr$isMayor() {
        return ((Villager) (Object) this).getEntityData().get(VR_IS_MAYOR);
    }
    @Override @Unique public void vr$setMayor(boolean value) {
        ((Villager) (Object) this).getEntityData().set(VR_IS_MAYOR, value);
    }
}
