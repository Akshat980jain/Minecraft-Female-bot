package com.yourname.villagerrelations.block;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;

public class RegistryBoardBlockEntity extends BlockEntity {
    public RegistryBoardBlockEntity(BlockPos pos, BlockState state) {
        super(MRRegistries.REGISTRY_BOARD_BE, pos, state);
    }
}
