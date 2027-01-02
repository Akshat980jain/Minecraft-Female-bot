package com.example.villageworkforce.mixin;

import com.example.villageworkforce.WorkforceRenderStateAccess;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

@Mixin(VillagerRenderState.class)
public abstract class WorkforceVillagerRenderStateMixin implements WorkforceRenderStateAccess {
    @Unique
    private boolean vw$working = false;

    @Override
    @Unique
    public boolean vw$isWorking() {
        return this.vw$working;
    }

    @Override
    @Unique
    public void vw$setWorking(boolean working) {
        this.vw$working = working;
    }
}
