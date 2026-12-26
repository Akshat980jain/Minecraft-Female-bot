package com.example.builderkit;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.WallTorchBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.Vec3;

public final class TorchLauncherItem extends Item {
    public TorchLauncherItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!BuilderKitMod.ENABLE_TORCH_LAUNCHER) return InteractionResult.PASS;
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && player instanceof ServerPlayer sp) {
            if (!sp.getAbilities().instabuild && !hasTorch(sp)) {
                sp.sendOverlayMessage(Component.literal("§cTorch Launcher: §fNo torches in inventory"));
                return InteractionResult.PASS;
            }
            Vec3 eye = sp.getEyePosition();
            Vec3 dir = sp.getLookAngle().normalize();
            BlockPos prev = BlockPos.containing(eye);
            boolean placed = false;

            double maxDist = Math.max(4, BuilderKitMod.TORCH_LAUNCH_RANGE);
            for (double d = 0.6; d <= maxDist; d += 0.45) {
                Vec3 pt = eye.add(dir.scale(d));
                BlockPos cur = BlockPos.containing(pt);
                if (cur.equals(prev)) continue;
                if (!serverLevel.getBlockState(cur).canBeReplaced()) {
                    if (serverLevel.getBlockState(prev).canBeReplaced()) {
                        BlockState placement = resolveTorchState(serverLevel, cur, prev);
                        if (placement != null) {
                            if (sp.getAbilities().instabuild || consumeTorch(sp)) {
                                serverLevel.setBlockAndUpdate(prev, placement);
                                serverLevel.sendParticles(ParticleTypes.FLAME, prev.getX() + 0.5, prev.getY() + 0.5, prev.getZ() + 0.5, 6, 0.15, 0.15, 0.15, 0.02);
                                level.playSound(null, prev, SoundEvents.FLINTANDSTEEL_USE, SoundSource.PLAYERS, 0.8f, 1.2f);
                                sp.sendOverlayMessage(Component.literal("§6Torch placed §fat " + prev.getX() + ", " + prev.getY() + ", " + prev.getZ()));
                                placed = true;
                            }
                        }
                    }
                    break;
                }
                prev = cur;
            }
            sp.getCooldowns().addCooldown(player.getItemInHand(hand), 6);
            if (!placed) {
                sp.sendOverlayMessage(Component.literal("§eTorch Launcher: §fAim at a wall or floor within §b" + BuilderKitMod.TORCH_LAUNCH_RANGE + "m §f(torch saved)"));
            }
        }
        return InteractionResult.SUCCESS;
    }

    private static BlockState resolveTorchState(ServerLevel level, BlockPos hitBlock, BlockPos placePos) {
        int ox = placePos.getX() - hitBlock.getX();
        int oy = placePos.getY() - hitBlock.getY();
        int oz = placePos.getZ() - hitBlock.getZ();

        if (oy > 0) {
            BlockState floor = Blocks.TORCH.defaultBlockState();
            if (floor.canSurvive(level, placePos)) return floor;
        }
        if (Math.abs(ox) >= Math.abs(oz) && ox != 0) {
            Direction facing = ox > 0 ? Direction.EAST : Direction.WEST;
            BlockState wall = Blocks.WALL_TORCH.defaultBlockState().setValue(WallTorchBlock.FACING, facing);
            if (wall.canSurvive(level, placePos)) return wall;
        }
        if (oz != 0) {
            Direction facing = oz > 0 ? Direction.SOUTH : Direction.NORTH;
            BlockState wall = Blocks.WALL_TORCH.defaultBlockState().setValue(WallTorchBlock.FACING, facing);
            if (wall.canSurvive(level, placePos)) return wall;
        }
        // Fallback for ceilings/corners: check adjacent solid walls around placePos
        for (Direction dir : Direction.Plane.HORIZONTAL) {
            BlockState wall = Blocks.WALL_TORCH.defaultBlockState().setValue(WallTorchBlock.FACING, dir);
            if (wall.canSurvive(level, placePos)) return wall;
        }
        BlockState floor = Blocks.TORCH.defaultBlockState();
        return floor.canSurvive(level, placePos) ? floor : null;
    }

    private static boolean hasTorch(ServerPlayer player) {
        int size = player.getInventory().getContainerSize();
        for (int i = 0; i < size; i++) {
            if (player.getInventory().getItem(i).is(Items.TORCH)) {
                return true;
            }
        }
        return false;
    }

    private static boolean consumeTorch(ServerPlayer player) {
        int size = player.getInventory().getContainerSize();
        for (int i = 0; i < size; i++) {
            ItemStack s = player.getInventory().getItem(i);
            if (s.is(Items.TORCH)) {
                s.shrink(1);
                return true;
            }
        }
        return false;
    }
}
