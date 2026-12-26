package com.example.builderkit;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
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

public final class SymmetryWandItem extends Item {
    public record Anchor(BlockPos center, String mode, Identifier dimension) {}

    public static final String[] MODES = { "off", "mirror_x", "mirror_z", "mirror_xz", "circle" };
    private static final Map<UUID, String> PLAYER_MODES = new ConcurrentHashMap<>();

    public SymmetryWandItem(Properties properties) {
        super(properties);
    }

    public static String getMode(UUID playerId) {
        return PLAYER_MODES.getOrDefault(playerId, "mirror_x");
    }

    public static void setMode(ServerPlayer player, String mode) {
        PLAYER_MODES.put(player.getUUID(), mode);
        if ("off".equals(mode)) {
            BuilderKitMod.setActiveGuide(player.getUUID(), null);
        }
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        if (!BuilderKitMod.ENABLE_SYMMETRY_WAND) return InteractionResult.PASS;
        Level level = context.getLevel();
        if (!level.isClientSide() && level instanceof ServerLevel serverLevel && context.getPlayer() instanceof ServerPlayer sp) {
            BlockPos anchorPos = context.getClickedPos().above();
            String mode = getMode(sp.getUUID());
            if ("off".equals(mode)) mode = "mirror_x";
            PLAYER_MODES.put(sp.getUUID(), mode);
            Anchor anchor = new Anchor(anchorPos, mode, serverLevel.dimension().identifier());
            BuilderKitMod.setActiveGuide(sp.getUUID(), anchor);
            emitParticles(serverLevel, anchor);
            level.playSound(null, anchorPos, SoundEvents.AMETHYST_BLOCK_CHIME, SoundSource.PLAYERS, 0.7f, 1.25f);
            sp.sendSystemMessage(Component.literal("§b[Symmetry Wand] §fAnchor at §e" + anchorPos.getX() + ", " + anchorPos.getY() + ", " + anchorPos.getZ() + " §7(mode: §e" + mode + "§7)"));
        }
        return InteractionResult.SUCCESS;
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (!BuilderKitMod.ENABLE_SYMMETRY_WAND) return InteractionResult.PASS;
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
            sp.sendSystemMessage(Component.literal("§b[Symmetry Wand] §fGuide mode: §e" + next + "§f."));
        }
        return InteractionResult.SUCCESS;
    }

    public static void emitParticles(ServerLevel level, Anchor anchor) {
        double cx = anchor.center().getX() + 0.5;
        double cy = anchor.center().getY() + 0.35;
        double cz = anchor.center().getZ() + 0.5;
        switch (anchor.mode()) {
            case "mirror_x" -> {
                for (int i = -6; i <= 6; i += 2) {
                    level.sendParticles(ParticleTypes.END_ROD, cx, cy + 0.4, cz + i, 1, 0, 0.02, 0, 0);
                }
            }
            case "mirror_z" -> {
                for (int i = -6; i <= 6; i += 2) {
                    level.sendParticles(ParticleTypes.END_ROD, cx + i, cy + 0.4, cz, 1, 0, 0.02, 0, 0);
                }
            }
            case "mirror_xz" -> {
                for (int i = -6; i <= 6; i += 2) {
                    level.sendParticles(ParticleTypes.END_ROD, cx, cy + 0.4, cz + i, 1, 0, 0.02, 0, 0);
                    level.sendParticles(ParticleTypes.END_ROD, cx + i, cy + 0.4, cz, 1, 0, 0.02, 0, 0);
                }
            }
            case "circle" -> {
                for (int i = 0; i < 16; i++) {
                    double angle = (i / 16.0) * Math.PI * 2.0;
                    level.sendParticles(ParticleTypes.END_ROD, cx + Math.cos(angle) * 5.0, cy + 0.25, cz + Math.sin(angle) * 5.0, 1, 0, 0, 0, 0);
                }
            }
            default -> {}
        }
    }
}
