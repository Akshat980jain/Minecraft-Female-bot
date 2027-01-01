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
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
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
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!BuilderKitMod.ENABLE_TAPE_MEASURE) return InteractionResult.PASS;
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            if (sp.isShiftKeyDown()) {
                BlockPos removed = FIRST_POINTS.remove(sp.getUUID());
                sp.sendOverlayMessage(Component.literal(removed != null ? "§eTape Measure §fpoint A cleared" : "§eTape Measure: §fRight-click two blocks (Sneak on a wall for ladders)"));
            } else {
                BlockPos current = FIRST_POINTS.get(sp.getUUID());
                if (current != null) {
                    sp.sendOverlayMessage(Component.literal("§ePoint A: §b" + current.getX() + ", " + current.getY() + ", " + current.getZ() + " §f— click Point B"));
                } else {
                    sp.sendOverlayMessage(Component.literal("§eTape Measure: §fClick Point A to start measuring"));
                }
            }
        }
        return InteractionResult.SUCCESS;
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_TAPE_MEASURE) return InteractionResult.PASS;
        Level level = context.getLevel();
        BlockPos clicked = context.getClickedPos();
        Direction face = context.getClickedFace();

        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            if (sp.isShiftKeyDown() && BuilderKitMod.ENABLE_SCAFFOLD_LADDERS) {
                if (!face.getAxis().isHorizontal()) {
                    sp.sendOverlayMessage(Component.literal("§eScaffold Ladder: §fSneak + right-click a vertical wall side"));
                    return InteractionResult.SUCCESS;
                }
                int placed = 0;
                BlockPos cursor = clicked.relative(face);
                BlockState ladder = Blocks.LADDER.defaultBlockState().setValue(LadderBlock.FACING, face);
                while (placed < 8 && serverLevel.getBlockState(cursor).canBeReplaced() && ladder.canSurvive(serverLevel, cursor)) {
                    if (!sp.getAbilities().instabuild && !consumeLadder(sp)) break;
                    serverLevel.setBlockAndUpdate(cursor, ladder);
                    cursor = cursor.above();
                    placed++;
                }
                if (placed > 0) {
                    level.playSound(null, clicked, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.8f, 1.0f);
                    sp.sendOverlayMessage(Component.literal("§eScaffold Ladder: §fPlaced §b" + placed + "§f rung(s)"));
                } else {
                    sp.sendOverlayMessage(Component.literal("§eScaffold Ladder: §fNeed ladders in inventory, or wall unsupported"));
                }
                return InteractionResult.SUCCESS;
            }

            BlockPos first = FIRST_POINTS.remove(sp.getUUID());
            if (first == null) {
                FIRST_POINTS.put(sp.getUUID(), clicked.immutable());
                serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, clicked.getX() + 0.5, clicked.getY() + 1.1, clicked.getZ() + 0.5, 5, 0.15, 0.15, 0.15, 0);
                sp.sendOverlayMessage(Component.literal("§ePoint A set §b(" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + ") §f— click Point B"));
            } else {
                int dx = Math.abs(clicked.getX() - first.getX());
                int dy = Math.abs(clicked.getY() - first.getY());
                int dz = Math.abs(clicked.getZ() - first.getZ());
                double dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                if (dist > BuilderKitMod.MAX_MEASURE_BLOCKS) {
                    sp.sendOverlayMessage(Component.literal("§cSpan too long: §f" + String.format(Locale.ROOT, "%.1f", dist) + "m (max " + BuilderKitMod.MAX_MEASURE_BLOCKS + "m)"));
                } else {
                    int samples = Math.max(4, Math.min(32, (int) Math.ceil(dist * 2.0)));
                    for (int i = 0; i <= samples; i++) {
                        double t = i / (double) samples;
                        double px = first.getX() + 0.5 + (clicked.getX() - first.getX()) * t;
                        double py = first.getY() + 0.5 + (clicked.getY() - first.getY()) * t;
                        double pz = first.getZ() + 0.5 + (clicked.getZ() - first.getZ()) * t;
                        serverLevel.sendParticles(ParticleTypes.END_ROD, px, py, pz, 1, 0, 0, 0, 0);
                    }
                    String summary = "§eTape: §fΔX=§b" + dx + " §fΔY=§b" + dy + " §fΔZ=§b" + dz
                        + " §7| §a" + String.format(Locale.ROOT, "%.2f", dist) + "m";
                    sp.sendOverlayMessage(Component.literal(summary));
                    sp.sendSystemMessage(Component.literal(summary));
                }
            }
        }
        return InteractionResult.SUCCESS;
    }

    private static boolean consumeLadder(ServerPlayer player) {
        int size = player.getInventory().getContainerSize();
        for (int i = 0; i < size; i++) {
            net.minecraft.world.item.ItemStack s = player.getInventory().getItem(i);
            if (s.is(net.minecraft.world.item.Items.LADDER)) {
                s.shrink(1);
                return true;
            }
        }
        return false;
    }
}
