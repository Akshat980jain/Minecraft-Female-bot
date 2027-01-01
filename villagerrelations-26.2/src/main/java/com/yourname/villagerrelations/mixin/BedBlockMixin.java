package com.yourname.villagerrelations.mixin;

import com.yourname.villagerrelations.block.DoubleBedBlock;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.BedBlock;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Provisionally claims DoubleBedBlock and updates BED_DOUBLE_OCCUPANT SynchedEntityData
 * when a villager rests on or steps onto a DoubleBedBlock (Sec. 8.3 & Sec. 17).
 */
@Mixin(BedBlock.class)
public abstract class BedBlockMixin {
    @Inject(method = "updateEntityMovementAfterFallOn", at = @At("HEAD"), require = 0)
    private void vr$checkDoubleBedPresence(BlockGetter level, Entity entity, CallbackInfo ci) {
        if (entity.level() instanceof ServerLevel serverLevel && entity instanceof Villager villager) {
            if (!DoubleBedBlock.isMarriedCoupleMember(villager)) {
                return;
            }
            BlockPos pos = villager.blockPosition();
            if (serverLevel.isLoaded(pos) && serverLevel.getBlockState(pos).getBlock() instanceof DoubleBedBlock) {
                DoubleBedBlock.tryProvisionalClaim(serverLevel, pos, villager);
            }
        }
    }
}
