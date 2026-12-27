package com.yourname.villagerrelations.mixin;

import com.yourname.villagerrelations.block.DoubleBedBlock;
import com.yourname.villagerrelations.data.RelationshipComponent;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Injects SynchedEntityData, ValueInput/ValueOutput Codec persistence, daily decay/mourning ticks,
 * and idle standing checks (Sec. 17).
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

    @Inject(method = "tick", at = @At("TAIL"))
    private void vr$tickRelationships(CallbackInfo ci) {
        Villager self = (Villager) (Object) this;
        if (!(self.level() instanceof ServerLevel serverLevel)) {
            return;
        }
        RelationshipComponent rc = RelationshipComponent.get(self);
        rc.tickMourning(self);

        boolean doubleOccupant = self.isSleeping()
                && self.getSleepingPos().isPresent()
                && serverLevel.getBlockState(self.getSleepingPos().get()).getBlock() instanceof DoubleBedBlock
                && rc.getSpouseUuid() != null;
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
