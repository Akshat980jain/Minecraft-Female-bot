package com.yourname.villagerrelations.mixin;

import com.yourname.villagerrelations.block.DoubleBedBlock;
import com.yourname.villagerrelations.data.RelationshipComponent;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.BedBlock;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Sets BED_DOUBLE_OCCUPANT SynchedEntityData when a married villager rests on a DoubleBedBlock (Sec. 8.3 & Sec. 17).
 */
@Mixin(BedBlock.class)
public abstract class BedBlockMixin {
    @Inject(method = "updateEntityMovementAfterFallOn", at = @At("HEAD"), require = 0)
    private void vr$checkDoubleBedPresence(BlockGetter level, Entity entity, CallbackInfo ci) {
        if (!entity.level().isClientSide() && entity instanceof Villager villager
                && entity.level().getBlockState(entity.blockPosition()).getBlock() instanceof DoubleBedBlock) {
            boolean hasSpouse = RelationshipComponent.get(villager).getSpouseUuid() != null;
            villager.getEntityData().set(RelationshipComponent.BED_DOUBLE_OCCUPANT, hasSpouse);
        }
    }
}
