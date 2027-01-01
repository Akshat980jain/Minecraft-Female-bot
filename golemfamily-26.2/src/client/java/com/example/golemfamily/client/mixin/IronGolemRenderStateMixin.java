package com.example.golemfamily.client.mixin;

import com.example.golemfamily.client.IronGolemRenderStateAccess;
import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import net.minecraft.client.renderer.entity.state.IronGolemRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

@Mixin(IronGolemRenderState.class)
public abstract class IronGolemRenderStateMixin implements IronGolemRenderStateAccess {
    @Unique private GolemGender gfGender = GolemGender.MALE;
    @Unique private GolemLifeStage gfStage = GolemLifeStage.ADULT;
    @Unique private GolemSize gfSize = GolemSize.REGULAR;
    @Unique private GolemOre gfOre = GolemOre.IRON;

    @Override public GolemGender golemfamily$getGender() { return gfGender; }
    @Override public void golemfamily$setGender(GolemGender gender) { this.gfGender = gender; }
    @Override public GolemLifeStage golemfamily$getLifeStage() { return gfStage; }
    @Override public void golemfamily$setLifeStage(GolemLifeStage stage) { this.gfStage = stage; }
    @Override public GolemSize golemfamily$getSize() { return gfSize; }
    @Override public void golemfamily$setSize(GolemSize size) { this.gfSize = size; }
    @Override public GolemOre golemfamily$getOre() { return gfOre; }
    @Override public void golemfamily$setOre(GolemOre ore) { this.gfOre = ore; }
}
