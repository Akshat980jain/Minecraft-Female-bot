package com.example.villagergender.mixin;

import com.example.villagergender.Gender;
import com.example.villagergender.VillagerGenderMod;
import net.minecraft.world.entity.npc.wanderingtrader.WanderingTrader;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Adds persistent gender tracking to WanderingTrader mobs (override texture via resource pack
 * at assets/villagergender/textures/entity/wandering_trader/female.png).
 */
@Mixin(WanderingTrader.class)
public abstract class WanderingTraderMixin {
    @Unique
    private int villagergender$traderGender = -1;

    @Inject(method = "addAdditionalSaveData", at = @At("TAIL"))
    private void villagergender$saveTraderGender(ValueOutput output, CallbackInfo ci) {
        WanderingTrader self = (WanderingTrader) (Object) this;
        if (this.villagergender$traderGender < 0) {
            int bucket = Math.floorMod(self.getUUID().hashCode(), 100);
            this.villagergender$traderGender = bucket < (VillagerGenderMod.FEMALE_SPAWN_CHANCE * 100) ? 1 : 0;
        }
        output.putInt(VillagerGenderMod.NBT_GENDER_KEY, this.villagergender$traderGender);
    }

    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void villagergender$loadTraderGender(ValueInput input, CallbackInfo ci) {
        this.villagergender$traderGender = input.getIntOr(VillagerGenderMod.NBT_GENDER_KEY, -1);
    }

    @Unique
    public Gender villagergender$getTraderGender() {
        return Gender.fromId(this.villagergender$traderGender);
    }
}
