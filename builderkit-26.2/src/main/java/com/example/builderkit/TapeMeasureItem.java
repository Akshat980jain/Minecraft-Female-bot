package com.example.builderkit;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.LadderBlock;
import net.minecraft.world.level.block.state.BlockState;

public final class TapeMeasureItem extends Item {
    private static final Map<UUID, BlockPos> FIRST_POINTS = new ConcurrentHashMap<>();

    public TapeMeasureItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_TAPE_MEASURE) return InteractionResult.PASS;
        Level level = context.getLevel();
        BlockPos clicked = context.getClickedPos();
        Direction face = context.getClickedFace();

        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            if (sp.isShiftKeyDown() && BuilderKitMod.ENABLE_SCAFFOLD_LADDERS && face.getAxis().isHorizontal()) {
                int placed = 0;
                BlockPos cursor = clicked.relative(face);
                BlockState ladder = Blocks.LADDER.defaultBlockState().setValue(LadderBlock.FACING, face);
                while (placed < 8 && serverLevel.getBlockState(cursor).isAir() && ladder.canSurvive(serverLevel, cursor)) {
                    serverLevel.setBlockAndUpdate(cursor, ladder);
                    cursor = cursor.above();
                    placed++;
                }
                level.playSound(null, clicked, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.8f, 1.0f);
                sp.sendSystemMessage(Component.literal("§e[Scaffold Ladder] §fPlaced §b" + placed + "§f ladder rungs."));
                return InteractionResult.SUCCESS;
            }

            BlockPos first = FIRST_POINTS.remove(sp.getUUID());
            if (first == null) {
                FIRST_POINTS.put(sp.getUUID(), clicked.immutable());
                serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, clicked.getX() + 0.5, clicked.getY() + 1.1, clicked.getZ() + 0.5, 4, 0.15, 0.15, 0.15, 0);
                sp.sendSystemMessage(Component.literal("§e[Tape Measure] §fPoint A set at §b" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + "§f. Click Point B to measure."));
            } else {
                int dx = Math.abs(clicked.getX() - first.getX());
                int dy = Math.abs(clicked.getY() - first.getY());
                int dz = Math.abs(clicked.getZ() - first.getZ());
                double dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                if (dist > BuilderKitMod.MAX_MEASURE_BLOCKS) {
                    sp.sendSystemMessage(Component.literal("§c[Tape Measure] §fSpan exceeds limit of §e" + BuilderKitMod.MAX_MEASURE_BLOCKS + "§f blocks (" + String.format(Locale.ROOT, "%.1f", dist) + "m)."));
                } else {
                    serverLevel.sendParticles(ParticleTypes.END_ROD, (first.getX() + clicked.getX()) / 2.0 + 0.5, (first.getY() + clicked.getY()) / 2.0 + 0.5, (first.getZ() + clicked.getZ()) / 2.0 + 0.5, 6, 0.3, 0.3, 0.3, 0.01);
                    sp.sendSystemMessage(Component.literal(
                        "§e[Tape Measure] §fΔX=§b" + dx + " §fΔY=§b" + dy + " §fΔZ=§b" + dz
                            + " §7| §fLinear: §a" + String.format(Locale.ROOT, "%.2f", dist) + "§f blocks"
                    ));
                }
            }
        }
        return InteractionResult.SUCCESS;
    }
}
