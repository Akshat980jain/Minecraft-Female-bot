package com.example.grandarchitect.mixin;

import com.example.grandarchitect.ArchitectWorkerAccess;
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
public abstract class ArchitectVillagerEntityMixin implements ArchitectWorkerAccess {
    @Unique
    private static final EntityDataAccessor<Boolean> GA_WORKING =
        SynchedEntityData.defineId(Villager.class, EntityDataSerializers.BOOLEAN);

    @Inject(method = "defineSynchedData(Lnet/minecraft/network/syncher/SynchedEntityData$Builder;)V", at = @At("TAIL"))
    private void grandarchitect$defineWorkState(SynchedEntityData.Builder builder, CallbackInfo ci) {
        builder.define(GA_WORKING, false);
    }

    @Override
    public boolean ga$isWorking() {
        return ((Villager) (Object) this).getEntityData().get(GA_WORKING);
    }

    @Override
    public void ga$setWorking(boolean working) {
        Villager self = (Villager) (Object) this;
        if (self.getEntityData().get(GA_WORKING) != working) {
            self.getEntityData().set(GA_WORKING, working);
        }
    }
}
