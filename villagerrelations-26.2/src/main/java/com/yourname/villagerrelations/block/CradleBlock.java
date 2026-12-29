package com.yourname.villagerrelations.block;

import com.mojang.serialization.MapCodec;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.npc.villager.Villager;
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
                    BlockPos p = new BlockPos(x, y, z);
                    if (level.isLoaded(p) && level.getBlockState(p).getBlock() instanceof DoubleBedBlock) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    /**
     * Finds the first unclaimed CradleBlock within an 8x8x4 family-home box around centerPos.
     */
    public static BlockPos findUnclaimedCradleInHome(ServerLevel level, BlockPos centerPos) {
        AABB box = new AABB(centerPos).inflate(4.0, 2.0, 4.0);
        BlockPos best = null;
        double bestDist = Double.MAX_VALUE;
        for (int x = (int) box.minX; x <= (int) box.maxX; x++) {
            for (int y = (int) box.minY; y <= (int) box.maxY; y++) {
                for (int z = (int) box.minZ; z <= (int) box.maxZ; z++) {
                    BlockPos p = new BlockPos(x, y, z);
                    if (level.isLoaded(p)
                            && level.getBlockState(p).getBlock() instanceof CradleBlock
                            && level.getBlockEntity(p) instanceof CradleBlockEntity be
                            && be.isEmpty()) {
                        double d = p.distSqr(centerPos);
                        if (d < bestDist) {
                            bestDist = d;
                            best = p;
                        }
                    }
                }
            }
        }
        return best;
    }

    /**
     * Anchors a newly born baby villager to an unclaimed CradleBlock in the parents' home (Sec. 9.2).
     */
    public static boolean tryAnchorNewborn(ServerLevel level, Villager baby, Villager parentA, Villager parentB) {
        BlockPos cradlePos = findUnclaimedCradleInHome(level, parentA.blockPosition());
        if (cradlePos == null && parentB != null) {
            cradlePos = findUnclaimedCradleInHome(level, parentB.blockPosition());
        }
        if (cradlePos == null) {
            return false;
        }
        if (level.getBlockEntity(cradlePos) instanceof CradleBlockEntity be && be.isEmpty()) {
            be.anchorBaby(baby.getUUID(), parentA.getUUID(), parentB != null ? parentB.getUUID() : null);
            baby.snapTo(cradlePos.getX() + 0.5, cradlePos.getY() + 0.75, cradlePos.getZ() + 0.5, baby.getYRot(), 0.0f);
            return true;
        }
        return false;
    }

    /**
     * Clears any cradle occupancy linked to a villager once it grows up into an adult.
     */
    public static void releaseIfGrown(ServerLevel level, Villager villager) {
        if (villager.isBaby()) {
            return;
        }
        AABB box = new AABB(villager.blockPosition()).inflate(6.0, 3.0, 6.0);
        for (int x = (int) box.minX; x <= (int) box.maxX; x++) {
            for (int y = (int) box.minY; y <= (int) box.maxY; y++) {
                for (int z = (int) box.minZ; z <= (int) box.maxZ; z++) {
                    BlockPos p = new BlockPos(x, y, z);
                    if (level.isLoaded(p)
                            && level.getBlockEntity(p) instanceof CradleBlockEntity be
                            && villager.getUUID().equals(be.babyUuid)) {
                        be.clearBaby();
                        return;
                    }
                }
            }
        }
    }
}
