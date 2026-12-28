package com.yourname.villagerrelations.mixin;

import com.yourname.villagerrelations.block.CradleBlock;
import com.yourname.villagerrelations.block.DoubleBedBlock;
import com.yourname.villagerrelations.data.RelationshipComponent;
import com.yourname.villagerrelations.profession.OfficiantBrain;
import net.minecraft.core.BlockPos;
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
 */
@Mixin(Villager.class)
public abstract class VillagerEntityMixin {
    @Unique
    private long vr$lastCheckedDay = -1L;

    @Inject(method = "defineSynchedData", at = @At("TAIL"))
    private void vr$initRelationshipData(SynchedEntityData.Builder builder, CallbackInfo ci) {
        RelationshipComponent.initTrackedData(builder);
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
            if (serverLevel.getBlockState(sleepPos).getBlock() instanceof DoubleBedBlock) {
                DoubleBedBlock.tryProvisionalClaim(serverLevel, sleepPos, self);
                doubleOccupant = rc.getSpouseUuid() != null;
            }
        }
        if (self.getEntityData().get(RelationshipComponent.BED_DOUBLE_OCCUPANT) != doubleOccupant) {
            self.getEntityData().set(RelationshipComponent.BED_DOUBLE_OCCUPANT, doubleOccupant);
        }

        long currentDay = serverLevel.getOverworldClockTime() / 24000L;
        if (vr$lastCheckedDay == -1L) {
            vr$lastCheckedDay = currentDay;
        } else if (currentDay > vr$lastCheckedDay) {
            vr$lastCheckedDay = currentDay;
            rc.tickDaily(self, serverLevel, currentDay);
        }
    }
}
