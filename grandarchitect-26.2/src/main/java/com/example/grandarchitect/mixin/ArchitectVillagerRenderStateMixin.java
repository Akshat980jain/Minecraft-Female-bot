package com.example.grandarchitect.mixin;

import com.example.grandarchitect.ArchitectRenderStateAccess;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

@Mixin(VillagerRenderState.class)
public abstract class ArchitectVillagerRenderStateMixin implements ArchitectRenderStateAccess {
    @Unique
    private boolean gaWorking = false;

    @Override
    public boolean ga$isWorking() {
        return this.gaWorking;
    }

    @Override
    public void ga$setWorking(boolean working) {
        this.gaWorking = working;
    }
}
