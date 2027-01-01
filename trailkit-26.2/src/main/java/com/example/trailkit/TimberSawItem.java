package com.example.trailkit;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashSet;
import java.util.Set;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

public final class TimberSawItem extends Item {
    public TimberSawItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!TrailKitMod.ENABLE_TIMBER_SAW) return InteractionResult.PASS;
        Level level = context.getLevel();
        BlockPos start = context.getClickedPos();
        BlockState startState = level.getBlockState(start);
        if (!startState.is(BlockTags.LOGS)) return InteractionResult.PASS;

        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            Block targetLog = startState.getBlock();
            Deque<BlockPos> queue = new ArrayDeque<>();
            Set<BlockPos> visited = new HashSet<>();
            queue.add(start.immutable());
            visited.add(start.immutable());

            int felled = 0;
            int max = Math.max(8, Math.min(256, TrailKitMod.MAX_LOGS_PER_FELL));
            while (!queue.isEmpty() && felled < max) {
                BlockPos cur = queue.poll();
                if (!serverLevel.getBlockState(cur).is(targetLog)) continue;
                serverLevel.destroyBlock(cur, true, sp);
                felled++;

                for (int dx = -1; dx <= 1; dx++) {
                    for (int dy = 0; dy <= 1; dy++) {
                        for (int dz = -1; dz <= 1; dz++) {
                            if (dx == 0 && dy == 0 && dz == 0) continue;
                            BlockPos n = cur.offset(dx, dy, dz).immutable();
                            if (!visited.contains(n) && serverLevel.getBlockState(n).is(targetLog)) {
                                visited.add(n);
                                queue.add(n);
                            }
                        }
                    }
                }
            }

            if (TrailKitMod.ENABLE_AUTO_REPLANT && serverLevel.getBlockState(start).isAir()) {
                Block sapling = saplingFor(targetLog);
                BlockState saplingState = sapling.defaultBlockState();
                if (saplingState.canSurvive(serverLevel, start)) {
                    serverLevel.setBlockAndUpdate(start, saplingState);
                }
            }

            level.playSound(null, start, SoundEvents.AXE_STRIP, SoundSource.BLOCKS, 1.0f, 0.9f);
            serverLevel.sendParticles(ParticleTypes.CLOUD, start.getX() + 0.5, start.getY() + 0.8, start.getZ() + 0.5, 6, 0.35, 0.3, 0.35, 0.02);
            sp.getCooldowns().addCooldown(context.getItemInHand(), 12);
            sp.sendSystemMessage(Component.literal("§a[Timber Saw] §fFelled §e" + felled + "§f log(s)" + (TrailKitMod.ENABLE_AUTO_REPLANT ? " and replanted a sapling!" : ".")));
        }
        return InteractionResult.SUCCESS;
    }

    private static Block saplingFor(Block log) {
        if (log == Blocks.SPRUCE_LOG) return Blocks.SPRUCE_SAPLING;
        if (log == Blocks.BIRCH_LOG) return Blocks.BIRCH_SAPLING;
        if (log == Blocks.JUNGLE_LOG) return Blocks.JUNGLE_SAPLING;
        if (log == Blocks.ACACIA_LOG) return Blocks.ACACIA_SAPLING;
        if (log == Blocks.DARK_OAK_LOG) return Blocks.DARK_OAK_SAPLING;
        if (log == Blocks.CHERRY_LOG) return Blocks.CHERRY_SAPLING;
        if (log == Blocks.MANGROVE_LOG) return Blocks.MANGROVE_PROPAGULE;
        Block pale = net.minecraft.core.registries.BuiltInRegistries.BLOCK.getValue(net.minecraft.resources.Identifier.fromNamespaceAndPath("minecraft", "pale_oak_log"));
        if (pale != Blocks.AIR && log == pale) {
            Block paleSapling = net.minecraft.core.registries.BuiltInRegistries.BLOCK.getValue(net.minecraft.resources.Identifier.fromNamespaceAndPath("minecraft", "pale_oak_sapling"));
            if (paleSapling != Blocks.AIR) return paleSapling;
        }
        return Blocks.OAK_SAPLING;
    }
}
