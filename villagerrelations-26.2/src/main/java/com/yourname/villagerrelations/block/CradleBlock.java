package com.yourname.villagerrelations.block;

import com.mojang.serialization.MapCodec;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.VoxelShape;

/**
 * Nursery Crib / Cradle block anchoring newborn villagers in a family home (Sec. 9).
 */
public class CradleBlock extends BaseEntityBlock {
    public static final MapCodec<CradleBlock> CODEC = simpleCodec(CradleBlock::new);
    private static final VoxelShape SHAPE = Block.box(2.0, 0.0, 1.0, 14.0, 11.0, 15.0);

    public CradleBlock(Properties properties) {
        super(properties);
    }

    @Override
    protected MapCodec<? extends BaseEntityBlock> codec() {
        return CODEC;
    }

    @Override
    protected RenderShape getRenderShape(BlockState state) {
        return RenderShape.MODEL;
    }

    @Override
    protected VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
        return SHAPE;
    }

    @Override
    public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        return new CradleBlockEntity(pos, state);
    }

    /**
     * Detects whether a DoubleBedBlock exists within an 8x8x4 family-home bounding box (Sec. 9.2).
     */
    public static boolean isPartOfFamilyHome(Level level, BlockPos cradlePos) {
        AABB box = new AABB(cradlePos).inflate(4.0, 2.0, 4.0);
        for (int x = (int) box.minX; x <= (int) box.maxX; x++) {
            for (int y = (int) box.minY; y <= (int) box.maxY; y++) {
                for (int z = (int) box.minZ; z <= (int) box.maxZ; z++) {
                    if (level.getBlockState(new BlockPos(x, y, z)).getBlock() instanceof DoubleBedBlock) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}
