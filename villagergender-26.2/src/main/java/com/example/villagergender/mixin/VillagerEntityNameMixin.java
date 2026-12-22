package com.example.villagergender.mixin;

import com.example.villagergender.Gender;
import com.example.villagergender.VillagerGenderAccess;
import com.example.villagergender.VillagerGenderConfig;
import com.example.villagergender.VillagerGenderMod;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.network.chat.TextColor;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.npc.villager.Villager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Injects villager name & gender symbol decoration directly on Entity#getName,
 * because Villager inherits getName() from Entity without overriding it.
 */
@Mixin(Entity.class)
public abstract class VillagerEntityNameMixin {
    @Inject(method = "getName()Lnet/minecraft/network/chat/Component;", at = @At("RETURN"), cancellable = true)
    private void villagergender$appendGenderSymbol(CallbackInfoReturnable<Component> cir) {
        if (!((Object) this instanceof Villager villager) || !(villager instanceof VillagerGenderAccess access)) {
            return;
        }
        Component base = cir.getReturnValue();
        if (base == null) return;
        Gender gender = access.villagergender$getGender();
        String fullLabel = "";
        if (VillagerGenderConfig.get().enableCustomNames) {
            fullLabel = access.villagergender$getFirstName();
            String surname = access.villagergender$getSurname();
            if (VillagerGenderConfig.get().enableSurnames && !surname.isEmpty()) {
                fullLabel = fullLabel.isEmpty() ? surname : fullLabel + " " + surname;
            }
        }
        Component resolved = (!villager.hasCustomName() && !fullLabel.isEmpty())
                ? Component.literal(fullLabel)
                : base;
        String suffix = " " + gender.symbol();
        if (!resolved.getString().endsWith(suffix)) {
            resolved = resolved.copy().append(suffix);
        }
        int rgb = gender.isFemale() ? VillagerGenderMod.FEMALE_NAMETAG_COLOR : VillagerGenderMod.MALE_NAMETAG_COLOR;
        resolved = resolved.copy().withStyle(Style.EMPTY.withColor(TextColor.fromRgb(rgb)));
        cir.setReturnValue(resolved);
    }
}
