package com.example.golemfamily.client.mixin;

import com.example.golemfamily.client.IronGolemRenderStateAccess;
import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import net.minecraft.client.renderer.entity.state.IronGolemRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

@Mixin(IronGolemRenderState.class)
public abstract class IronGolemRenderStateMixin implements IronGolemRenderStateAccess {
    @Unique private GolemGender gfGender = GolemGender.MALE;
    @Unique private GolemLifeStage gfStage = GolemLifeStage.ADULT;

    @Override public GolemGender golemfamily$getGender() { return gfGender; }
    @Override public void golemfamily$setGender(GolemGender gender) { this.gfGender = gender; }
    @Override public GolemLifeStage golemfamily$getLifeStage() { return gfStage; }
    @Override public void golemfamily$setLifeStage(GolemLifeStage stage) { this.gfStage = stage; }
}
