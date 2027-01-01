package com.example.golemfamily.mixin;

import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import com.example.golemfamily.data.IronGolemFamilyAccess;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.animal.golem.IronGolem;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Decorates Iron Golem nametags via Entity#getName directly,
 * because IronGolem inherits getName() from Entity without overriding it.
 */
@Mixin(Entity.class)
public abstract class GolemEntityNameMixin {
    @Inject(method = "getName()Lnet/minecraft/network/chat/Component;", at = @At("RETURN"), cancellable = true)
    private void gf$decorateName(CallbackInfoReturnable<Component> cir) {
        if (!((Object) this instanceof IronGolem self) || !(self instanceof IronGolemFamilyAccess access)) {
            return;
        }
        if (self.hasCustomName()) return;
        Component base = cir.getReturnValue();
        if (base == null) return;
        String text = base.getString();
        if (text.contains("♀") || text.contains("♂")) return;
        GolemGender g = access.golemfamily$getGender();
        GolemLifeStage stage = access.golemfamily$getLifeStage();
        GolemSize size = access.golemfamily$getSize();
        GolemOre ore = access.golemfamily$getOre();
        String symbol = g == GolemGender.FEMALE ? " ♀" : " ♂";
        int color = g == GolemGender.FEMALE ? 0xFF7FA3 : 0x7DD3FC;
        String stagePrefix = stage == GolemLifeStage.BABY ? "Baby " : (stage == GolemLifeStage.ELDER ? "Elder " : "");
        String sizePrefix = size == GolemSize.REGULAR ? "" : (size.displayName + " ");
        String fullPrefix = stagePrefix + sizePrefix;
        Component bodyName = ore == GolemOre.IRON
                ? base.copy()
                : Component.literal(ore.displayName + " Golem");
        Component suffix = Component.literal(symbol).withStyle(s -> s.withColor(color));
        Component decorated = fullPrefix.isEmpty()
                ? bodyName.copy().append(suffix)
                : Component.literal(fullPrefix).append(bodyName).append(suffix);
        cir.setReturnValue(decorated);
    }

    @Inject(method = "fireImmune()Z", at = @At("HEAD"), cancellable = true, require = 0)
    private void gf$fireImmune(CallbackInfoReturnable<Boolean> cir) {
        if ((Object) this instanceof IronGolem self && self instanceof IronGolemFamilyAccess access) {
            if (access.golemfamily$getOre().fireImmune) {
                cir.setReturnValue(true);
            }
        }
    }
}
