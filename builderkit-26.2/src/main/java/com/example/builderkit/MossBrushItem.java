package com.example.builderkit;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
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
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

public final class MossBrushItem extends Item {
    public static final String[] MODES = { "mossify", "weather", "scrub" };
    private static final Map<UUID, String> PLAYER_MODES = new ConcurrentHashMap<>();

    public MossBrushItem(Properties properties) {
        super(properties);
    }

    public static boolean isValidMode(String mode) {
        for (String m : MODES) {
            if (m.equals(mode)) return true;
        }
        return false;
    }

    public static String getMode(UUID playerId) {
        return PLAYER_MODES.getOrDefault(playerId, "mossify");
    }

    public static void setMode(ServerPlayer player, String mode) {
        PLAYER_MODES.put(player.getUUID(), mode);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!level.isClientSide() && player instanceof ServerPlayer sp) {
            String cur = getMode(sp.getUUID());
            int idx = 0;
            for (int i = 0; i < MODES.length; i++) {
                if (MODES[i].equals(cur)) {
                    idx = (i + 1) % MODES.length;
                    break;
                }
            }
            String next = MODES[idx];
            setMode(sp, next);
            sp.sendOverlayMessage(Component.literal("§aMoss Brush Mode: §e" + next));
        }
        return InteractionResult.SUCCESS;
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_MOSS_BRUSH) return InteractionResult.PASS;
        Level level = context.getLevel();
        BlockPos origin = context.getClickedPos();
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            String mode = getMode(sp.getUUID());
            int r = Math.max(0, Math.min(4, BuilderKitMod.BRUSH_RADIUS));
            int changed = 0;
            for (BlockPos pos : BlockPos.betweenClosed(origin.offset(-r, -1, -r), origin.offset(r, 1, r))) {
                BlockState state = serverLevel.getBlockState(pos);
                Block replacement = resolveReplacement(state.getBlock(), mode);
                if (replacement != null) {
                    serverLevel.setBlockAndUpdate(pos, replacement.defaultBlockState());
                    changed++;
                }
            }
            level.playSound(null, origin, SoundEvents.BRUSH_GENERIC, SoundSource.BLOCKS, 0.9f, 1.0f);
            if (changed > 0) {
                serverLevel.sendParticles(ParticleTypes.HAPPY_VILLAGER, origin.getX() + 0.5, origin.getY() + 1.0, origin.getZ() + 0.5, 6, r * 0.4, 0.3, r * 0.4, 0.02);
                sp.sendOverlayMessage(Component.literal("§aMoss Brush (§b" + mode + "§a): §fUpdated §e" + changed + "§f block(s)"));
            } else {
                sp.sendOverlayMessage(Component.literal("§eMoss Brush (§b" + mode + "§e): §fNo cobblestone, stone bricks, or copper in range"));
            }
        }
        return InteractionResult.SUCCESS;
    }

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    private static Block resolveReplacement(Block current, String mode) {
        if (current == Blocks.AIR) return null;
        if ("mossify".equals(mode)) {
            if (current == Blocks.COBBLESTONE) return Blocks.MOSSY_COBBLESTONE;
            if (current == Blocks.STONE_BRICKS) return Blocks.MOSSY_STONE_BRICKS;
            if (current == Blocks.STONE_BRICK_WALL) return Blocks.MOSSY_STONE_BRICK_WALL;
        } else if ("weather".equals(mode) && BuilderKitMod.ENABLE_COPPER_WEATHERING) {
            if (current == Blocks.STONE_BRICKS) return Blocks.CRACKED_STONE_BRICKS;
            Block copper = vanillaBlock("copper_block");
            Block exposedCopper = vanillaBlock("exposed_copper");
            Block weatheredCopper = vanillaBlock("weathered_copper");
            Block oxidizedCopper = vanillaBlock("oxidized_copper");
            if (copper != Blocks.AIR && exposedCopper != Blocks.AIR && current == copper) return exposedCopper;
            if (exposedCopper != Blocks.AIR && weatheredCopper != Blocks.AIR && current == exposedCopper) return weatheredCopper;
            if (weatheredCopper != Blocks.AIR && oxidizedCopper != Blocks.AIR && current == weatheredCopper) return oxidizedCopper;
        } else if ("scrub".equals(mode) && BuilderKitMod.ENABLE_SCRUB_CLEAN) {
            if (current == Blocks.MOSSY_COBBLESTONE) return Blocks.COBBLESTONE;
            if (current == Blocks.MOSSY_STONE_BRICKS || current == Blocks.CRACKED_STONE_BRICKS) return Blocks.STONE_BRICKS;
            if (current == Blocks.MOSSY_STONE_BRICK_WALL) return Blocks.STONE_BRICK_WALL;
            Block copper = vanillaBlock("copper_block");
            Block exposedCopper = vanillaBlock("exposed_copper");
            Block weatheredCopper = vanillaBlock("weathered_copper");
            Block oxidizedCopper = vanillaBlock("oxidized_copper");
            if (copper != Blocks.AIR && (current == oxidizedCopper || current == weatheredCopper || current == exposedCopper)) return copper;
        }
        return null;
    }
}
