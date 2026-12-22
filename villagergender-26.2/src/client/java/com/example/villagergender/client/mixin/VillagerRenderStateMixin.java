package com.example.villagergender.client.mixin;

import com.example.villagergender.client.VillagerGenderStateAccess;
import net.minecraft.client.renderer.entity.state.VillagerRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

@Mixin(VillagerRenderState.class)
public abstract class VillagerRenderStateMixin implements VillagerGenderStateAccess {
    @Unique
    private boolean villagergender$female = false;

    @Unique
    private String villagergender$biomeType = "plains";

    @Override
    @Unique
    public boolean villagergender$isFemale() {
        return this.villagergender$female;
    }

    @Override
    @Unique
    public void villagergender$setFemale(boolean female) {
        this.villagergender$female = female;
    }

    @Override
    @Unique
    public String villagergender$getBiomeType() {
        return this.villagergender$biomeType;
    }

    @Override
    @Unique
    public void villagergender$setBiomeType(String biomeType) {
        this.villagergender$biomeType = biomeType == null ? "plains" : biomeType;
    }
}
