package com.example.villageworkforce.mixin;

import com.example.villageworkforce.WorkforceWorkerAccess;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.world.entity.npc.villager.Villager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Villager.class)
public abstract class WorkforceVillagerEntityMixin implements WorkforceWorkerAccess {
    @Unique
    private static final EntityDataAccessor<Boolean> VW_WORKING =
        SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);

    @Inject(method = "defineSynchedData", at = @At("TAIL"))
    private void villageworkforce$defineWorkData(SynchedEntityData.Builder builder, CallbackInfo ci) {
        builder.define(VW_WORKING, false);
    }

    @Override
    @Unique
    public boolean vw$isWorking() {
        return ((Villager) (Object) this).getEntityData().get(VW_WORKING);
    }

    @Override
    @Unique
    public void vw$setWorking(boolean working) {
        Villager self = (Villager) (Object) this;
        if (self.getEntityData().get(VW_WORKING) != working) {
            self.getEntityData().set(VW_WORKING, working);
        }
    }
}
