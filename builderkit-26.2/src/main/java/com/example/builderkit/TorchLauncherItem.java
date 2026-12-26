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
            if (!sp.getAbilities().instabuild && !consumeTorch(sp)) {
                sp.sendSystemMessage(Component.literal("§c[Torch Launcher] §fNo torches left in inventory."));
                return InteractionResult.PASS;
            }
            Vec3 eye = sp.getEyePosition();
            Vec3 dir = sp.getLookAngle().normalize();
            BlockPos prev = BlockPos.containing(eye);
            boolean placed = false;

            for (int step = 2; step <= BuilderKitMod.TORCH_LAUNCH_RANGE; step++) {
                Vec3 pt = eye.add(dir.scale(step * 0.9));
                BlockPos cur = BlockPos.containing(pt);
                if (!serverLevel.getBlockState(cur).isAir()) {
                    if (serverLevel.getBlockState(prev).isAir()) {
                        int ox = prev.getX() - cur.getX();
                        int oy = prev.getY() - cur.getY();
                        int oz = prev.getZ() - cur.getZ();
                        Direction face;
                        if (Math.abs(ox) >= Math.abs(oy) && Math.abs(ox) >= Math.abs(oz)) {
                            face = ox >= 0 ? Direction.EAST : Direction.WEST;
                        } else if (Math.abs(oz) >= Math.abs(oy)) {
                            face = oz >= 0 ? Direction.SOUTH : Direction.NORTH;
                        } else {
                            face = Direction.UP;
                        }
                        BlockState state = face.getAxis().isHorizontal()
                            ? Blocks.WALL_TORCH.defaultBlockState().setValue(WallTorchBlock.FACING, face)
                            : Blocks.TORCH.defaultBlockState();
                        if (state.canSurvive(serverLevel, prev)) {
                            serverLevel.setBlockAndUpdate(prev, state);
                            serverLevel.sendParticles(ParticleTypes.FLAME, prev.getX() + 0.5, prev.getY() + 0.5, prev.getZ() + 0.5, 6, 0.15, 0.15, 0.15, 0.02);
                            level.playSound(null, prev, SoundEvents.FLINTANDSTEEL_USE, SoundSource.PLAYERS, 0.8f, 1.2f);
                            placed = true;
                        }
                    }
                    break;
                }
                prev = cur;
            }
            sp.getCooldowns().addCooldown(player.getItemInHand(hand), 8);
            if (!placed) {
                sp.sendSystemMessage(Component.literal("§e[Torch Launcher] §fNo valid wall or floor within §b" + BuilderKitMod.TORCH_LAUNCH_RANGE + "m§f."));
            }
        }
        return InteractionResult.SUCCESS;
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
