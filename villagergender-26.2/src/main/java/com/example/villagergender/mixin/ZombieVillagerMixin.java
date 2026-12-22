package com.example.villagergender.mixin;

import com.example.villagergender.Gender;
import com.example.villagergender.VillagerGenderAccess;
import com.example.villagergender.VillagerGenderMod;
import net.minecraft.world.entity.monster.zombie.ZombieVillager;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Stores gender metadata on ZombieVillager so curing restores the original villager identity.
 * Verify exact finishConversion / conversion hook in MC26_VERIFICATION.md.
 */
@Mixin(ZombieVillager.class)
public abstract class ZombieVillagerMixin {
    @Unique
    private int villagergender$savedGender = Gender.MALE.id();

    @Unique
    private String villagergender$savedName = "";

    @Unique
    private String villagergender$savedSurname = "";

    @Inject(method = "addAdditionalSaveData", at = @At("TAIL"))
    private void villagergender$saveZombieGender(ValueOutput output, CallbackInfo ci) {
        output.putInt(VillagerGenderMod.NBT_GENDER_KEY, this.villagergender$savedGender);
        if (!this.villagergender$savedName.isEmpty()) {
            output.putString(VillagerGenderMod.NBT_GENDER_KEY + "Name", this.villagergender$savedName);
        }
        if (!this.villagergender$savedSurname.isEmpty()) {
            output.putString(VillagerGenderMod.NBT_GENDER_KEY + "Surname", this.villagergender$savedSurname);
        }
    }

    @Inject(method = "readAdditionalSaveData", at = @At("TAIL"))
    private void villagergender$loadZombieGender(ValueInput input, CallbackInfo ci) {
        this.villagergender$savedGender = input.getIntOr(VillagerGenderMod.NBT_GENDER_KEY, 0);
        this.villagergender$savedName = input.getStringOr(VillagerGenderMod.NBT_GENDER_KEY + "Name", "");
        this.villagergender$savedSurname = input.getStringOr(VillagerGenderMod.NBT_GENDER_KEY + "Surname", "");
    }

    @Unique
    public void villagergender$copyFromVillager(VillagerGenderAccess source) {
        this.villagergender$savedGender = source.villagergender$getGender().id();
        this.villagergender$savedName = source.villagergender$getFirstName();
        this.villagergender$savedSurname = source.villagergender$getSurname();
    }
}
