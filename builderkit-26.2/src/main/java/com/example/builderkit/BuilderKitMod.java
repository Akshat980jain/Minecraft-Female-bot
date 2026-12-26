package com.example.builderkit;

import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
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
import net.minecraft.world.item.ItemStack;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class BuilderKitMod implements ModInitializer {
    public static final String MOD_ID = "builderkit";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final boolean ENABLE_SYMMETRY_WAND = true;
    public static final boolean ENABLE_TAPE_MEASURE = true;
    public static final boolean ENABLE_SCAFFOLD_LADDERS = true;
    public static final int MAX_MEASURE_BLOCKS = 64;

    public static final boolean ENABLE_CHALK_ARROWS = true;
    public static final boolean ENABLE_BREADCRUMB_DOTS = true;
    public static final boolean ENABLE_CRATE_STENCILS = true;

    public static final boolean ENABLE_MOSS_BRUSH = true;
    public static final boolean ENABLE_COPPER_WEATHERING = true;
    public static final boolean ENABLE_SCRUB_CLEAN = true;
    public static final int BRUSH_RADIUS = 2;

    public static final boolean ENABLE_TORCH_LAUNCHER = true;
    public static final boolean ENABLE_LANTERN_POLES = true;
    public static final int TORCH_LAUNCH_RANGE = 20;
    public static final int MAX_POLE_HEIGHT = 8;

    private static final int MAX_CHALK_MARKERS_PER_DIM = 128;
    private static final String[] STENCILS = { "ORE", "WOOD", "FOOD", "TOOLS", "REDSTONE", "MISC" };
    private static final Map<BlockPos, Integer> MARKER_LABELS = new ConcurrentHashMap<>();
    private static final Map<UUID, SymmetryWandItem.Anchor> ACTIVE_GUIDES = new ConcurrentHashMap<>();
    private static final Map<Identifier, Map<BlockPos, Boolean>> CHALK_MARKERS = new ConcurrentHashMap<>();

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    public static void setActiveGuide(UUID playerId, SymmetryWandItem.Anchor anchor) {
        if (anchor == null) {
            ACTIVE_GUIDES.remove(playerId);
        } else {
            ACTIVE_GUIDES.put(playerId, anchor);
        }
    }

    public static SymmetryWandItem.Anchor getActiveGuide(UUID playerId) {
        return ACTIVE_GUIDES.get(playerId);
    }

    public static int addChalkMarker(Identifier dimension, BlockPos pos) {
        Map<BlockPos, Boolean> markers = CHALK_MARKERS.computeIfAbsent(dimension, d -> new LinkedHashMap<>());
        synchronized (markers) {
            BlockPos key = pos.immutable();
            markers.remove(key);
            markers.put(key, Boolean.TRUE);
            while (markers.size() > MAX_CHALK_MARKERS_PER_DIM) {
                Iterator<BlockPos> it = markers.keySet().iterator();
                if (it.hasNext()) {
                    it.next();
                    it.remove();
                }
            }
            return markers.size();
        }
    }

    public static BlockPos removeChalkMarkerNear(Identifier dimension, BlockPos center, double maxDist) {
        Map<BlockPos, Boolean> markers = CHALK_MARKERS.get(dimension);
        if (markers == null) return null;
        double maxSq = maxDist * maxDist;
        synchronized (markers) {
            BlockPos closest = null;
            double bestSq = maxSq + 0.01;
            for (BlockPos p : markers.keySet()) {
                double sq = p.distSqr(center);
                if (sq <= maxSq && sq < bestSq) {
                    bestSq = sq;
                    closest = p;
                }
            }
            if (closest != null) {
                markers.remove(closest);
            }
            return closest;
        }
    }

    private static void emitChalkMarkers(ServerLevel level) {
        Map<BlockPos, Boolean> markers = CHALK_MARKERS.get(level.dimension().identifier());
        if (markers == null || markers.isEmpty()) return;
        synchronized (markers) {
            for (BlockPos pos : markers.keySet()) {
                if (!level.isLoaded(pos)) continue;
                boolean nearPlayer = false;
                for (ServerPlayer player : level.players()) {
                    if (player.blockPosition().distSqr(pos) <= 48 * 48) {
                        nearPlayer = true;
                        break;
                    }
                }
                if (!nearPlayer) continue;
                double x = pos.getX() + 0.5;
                double y = pos.getY() + 0.25;
                double z = pos.getZ() + 0.5;
                if (ENABLE_BREADCRUMB_DOTS) {
                    level.sendParticles(ParticleTypes.GLOW, x, y, z, 2, 0.12, 0.08, 0.12, 0.0);
                }
                if (ENABLE_CHALK_ARROWS) {
                    level.sendParticles(ParticleTypes.WAX_OFF, x, y + 0.12, z, 1, 0.08, 0.05, 0.08, 0.0);
                }
            }
        }
    }

    @Override
    public void onInitialize() {
        LOGGER.info("Initializing {} ({} / MC 26.2)", "Builder's Field Kit", MOD_ID);
        ModBlocks.register();

        UseBlockCallback.EVENT.register((player, level, hand, hitResult) -> {
            if (hand != InteractionHand.MAIN_HAND) return InteractionResult.PASS;
            BlockPos pos = hitResult.getBlockPos();
            ItemStack held = player.getItemInHand(hand);

            if (ENABLE_LANTERN_POLES
                && level.getBlockState(pos).is(ModBlocks.LANTERN_POLE)
                && held.is(ModBlocks.LANTERN_POLE_ITEM)) {
                if (!level.isClientSide() && player instanceof ServerPlayer sp) {
                    BlockPos cursor = pos.above();
                    int height = 1;
                    while (height < MAX_POLE_HEIGHT && level.getBlockState(cursor).is(ModBlocks.LANTERN_POLE)) {
                        cursor = cursor.above();
                        height++;
                    }
                    if (height < MAX_POLE_HEIGHT && level.getBlockState(cursor).canBeReplaced()) {
                        level.setBlockAndUpdate(cursor, ModBlocks.LANTERN_POLE.defaultBlockState());
                        level.playSound(null, cursor, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.9f, 1.1f);
                        if (!sp.getAbilities().instabuild) {
                            held.shrink(1);
                        }
                        sp.sendOverlayMessage(Component.literal("§bLantern Pole §fstacked to height §e" + (height + 1) + "/" + MAX_POLE_HEIGHT));
                    } else {
                        sp.sendOverlayMessage(Component.literal("§eLantern Pole §freached max height (" + MAX_POLE_HEIGHT + ") or is blocked"));
                    }
                }
                return InteractionResult.SUCCESS;
            }

            if (ENABLE_CRATE_STENCILS
                && level.getBlockState(pos).is(ModBlocks.MARKER_POST)
                && !held.is(ModBlocks.CHALK_STICK)) {
                if (!level.isClientSide() && player instanceof ServerPlayer sp) {
                    int next = (MARKER_LABELS.getOrDefault(pos, -1) + 1) % STENCILS.length;
                    MARKER_LABELS.put(pos.immutable(), next);
                    level.playSound(null, pos, SoundEvents.AMETHYST_BLOCK_CHIME, SoundSource.BLOCKS, 0.6f, 1.3f);
                    sp.sendOverlayMessage(Component.literal("§bMarker Post §fstencil: §e" + STENCILS[next]));
                }
                return InteractionResult.SUCCESS;
            }

            return InteractionResult.PASS;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            if (server.getTickCount() % 10 != 0) return;
            for (ServerLevel level : server.getAllLevels()) {
                if (ENABLE_SYMMETRY_WAND) {
                    for (ServerPlayer player : level.players()) {
                        SymmetryWandItem.Anchor anchor = ACTIVE_GUIDES.get(player.getUUID());
                        if (anchor != null && anchor.dimension().equals(level.dimension().identifier())) {
                            SymmetryWandItem.emitParticles(level, anchor);
                        }
                    }
                }
                if (ENABLE_BREADCRUMB_DOTS || ENABLE_CHALK_ARROWS) {
                    emitChalkMarkers(level);
                }
            }
        });

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            BuilderKitCommand.register(dispatcher)
        );
    }
}
