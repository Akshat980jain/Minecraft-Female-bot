package com.example.golemfamily.mixin;

import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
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
        String symbol = g == GolemGender.FEMALE ? " ♀" : " ♂";
        int color = g == GolemGender.FEMALE ? 0xFF7FA3 : 0x7DD3FC;
        String prefix = stage == GolemLifeStage.BABY ? "Baby " : (stage == GolemLifeStage.ELDER ? "Elder " : "");
        Component suffix = Component.literal(symbol).withStyle(s -> s.withColor(color));
        Component decorated = prefix.isEmpty()
                ? base.copy().append(suffix)
                : Component.literal(prefix).append(base.copy()).append(suffix);
        cir.setReturnValue(decorated);
    }
}
