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

            // Real Symmetry Wand block mirroring when placing any BlockItem with an active anchor
            if (ENABLE_SYMMETRY_WAND
                && !level.isClientSide()
                && level instanceof ServerLevel serverLevel
                && player instanceof ServerPlayer sp
                && held.getItem() instanceof net.minecraft.world.item.BlockItem blockItem) {
                SymmetryWandItem.Anchor anchor = ACTIVE_GUIDES.get(sp.getUUID());
                if (anchor != null
                    && !"off".equals(anchor.mode())
                    && anchor.dimension().equals(serverLevel.dimension().identifier())) {
                    BlockPos placePos = level.getBlockState(pos).canBeReplaced()
                        ? pos
                        : pos.relative(hitResult.getDirection());
                    if (placePos.distSqr(anchor.center()) <= 48 * 48) {
                        java.util.List<BlockPos> targets = mirrorPositions(anchor, placePos);
                        net.minecraft.world.level.block.state.BlockState state = blockItem.getBlock().defaultBlockState();
                        int mirrored = 0;
                        for (BlockPos mp : targets) {
                            if (mp.equals(placePos) || !serverLevel.isLoaded(mp) || !serverLevel.getBlockState(mp).canBeReplaced()) continue;
                            if (!sp.getAbilities().instabuild && !consumeMatchingBlockItem(sp, blockItem)) break;
                            serverLevel.setBlockAndUpdate(mp, state);
                            serverLevel.sendParticles(ParticleTypes.END_ROD, mp.getX() + 0.5, mp.getY() + 0.5, mp.getZ() + 0.5, 2, 0.1, 0.1, 0.1, 0.01);
                            mirrored++;
                        }
                        if (mirrored > 0) {
                            sp.sendOverlayMessage(Component.literal("§bSymmetry §fmirrored §e" + mirrored + "§f block(s)"));
                        }
                    }
                }
            }

            return InteractionResult.PASS;
        });

        net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents.SERVER_STARTED.register(BuilderKitMod::loadState);
        net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents.SERVER_STOPPING.register(BuilderKitMod::saveAndClearState);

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

        ModPayloads.registerServer();
        BuilderKitGuideBook.register();
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
            BuilderKitCommand.register(dispatcher)
        );
    }

    private static java.util.List<BlockPos> mirrorPositions(SymmetryWandItem.Anchor anchor, BlockPos p) {
        int cx = anchor.center().getX();
        int cz = anchor.center().getZ();
        int dx = p.getX() - cx;
        int dz = p.getZ() - cz;
        java.util.List<BlockPos> out = new java.util.ArrayList<>();
        switch (anchor.mode()) {
            case "mirror_x" -> out.add(new BlockPos(cx - dx, p.getY(), p.getZ()));
            case "mirror_z" -> out.add(new BlockPos(p.getX(), p.getY(), cz - dz));
            case "mirror_xz" -> {
                out.add(new BlockPos(cx - dx, p.getY(), p.getZ()));
                out.add(new BlockPos(p.getX(), p.getY(), cz - dz));
                out.add(new BlockPos(cx - dx, p.getY(), cz - dz));
            }
            case "circle" -> {
                out.add(new BlockPos(cx - dx, p.getY(), cz - dz));
                out.add(new BlockPos(cx - dz, p.getY(), cz + dx));
                out.add(new BlockPos(cx + dz, p.getY(), cz - dx));
            }
            default -> {}
        }
        return out;
    }

    private static boolean consumeMatchingBlockItem(ServerPlayer player, net.minecraft.world.item.Item item) {
        int total = 0;
        int size = player.getInventory().getContainerSize();
        for (int i = 0; i < size; i++) {
            ItemStack s = player.getInventory().getItem(i);
            if (s.is(item)) total += s.getCount();
        }
        // Keep at least 1 so vanilla's own primary placement still succeeds
        if (total < 2) return false;
        for (int i = 0; i < size; i++) {
            ItemStack s = player.getInventory().getItem(i);
            if (s.is(item)) {
                s.shrink(1);
                return true;
            }
        }
        return false;
    }

    private static java.nio.file.Path stateFile(net.minecraft.server.MinecraftServer server) {
        return server.getWorldPath(net.minecraft.world.level.storage.LevelResource.ROOT).resolve("builderkit_state.json");
    }

    private static void loadState(net.minecraft.server.MinecraftServer server) {
        MARKER_LABELS.clear();
        ACTIVE_GUIDES.clear();
        CHALK_MARKERS.clear();
        java.nio.file.Path file = stateFile(server);
        if (!java.nio.file.Files.exists(file)) return;
        try {
            com.google.gson.JsonObject root = com.google.gson.JsonParser.parseString(
                java.nio.file.Files.readString(file, java.nio.charset.StandardCharsets.UTF_8)
            ).getAsJsonObject();
            if (root.has("markers")) {
                for (com.google.gson.JsonElement el : root.getAsJsonArray("markers")) {
                    com.google.gson.JsonObject o = el.getAsJsonObject();
                    MARKER_LABELS.put(new BlockPos(o.get("x").getAsInt(), o.get("y").getAsInt(), o.get("z").getAsInt()), o.get("label").getAsInt());
                }
            }
            if (root.has("chalk")) {
                for (com.google.gson.JsonElement el : root.getAsJsonArray("chalk")) {
                    com.google.gson.JsonObject o = el.getAsJsonObject();
                    Identifier dim = Identifier.tryParse(o.get("dim").getAsString());
                    if (dim != null) {
                        addChalkMarker(dim, new BlockPos(o.get("x").getAsInt(), o.get("y").getAsInt(), o.get("z").getAsInt()));
                    }
                }
            }
        } catch (Exception ex) {
            LOGGER.warn("Could not load builderkit_state.json: {}", ex.getMessage());
        }
    }

    private static void saveAndClearState(net.minecraft.server.MinecraftServer server) {
        try {
            com.google.gson.JsonObject root = new com.google.gson.JsonObject();
            com.google.gson.JsonArray markersArr = new com.google.gson.JsonArray();
            for (Map.Entry<BlockPos, Integer> e : MARKER_LABELS.entrySet()) {
                com.google.gson.JsonObject o = new com.google.gson.JsonObject();
                o.addProperty("x", e.getKey().getX());
                o.addProperty("y", e.getKey().getY());
                o.addProperty("z", e.getKey().getZ());
                o.addProperty("label", e.getValue());
                markersArr.add(o);
            }
            root.add("markers", markersArr);
            com.google.gson.JsonArray chalkArr = new com.google.gson.JsonArray();
            for (Map.Entry<Identifier, Map<BlockPos, Boolean>> dimEntry : CHALK_MARKERS.entrySet()) {
                for (BlockPos p : dimEntry.getValue().keySet()) {
                    com.google.gson.JsonObject o = new com.google.gson.JsonObject();
                    o.addProperty("dim", dimEntry.getKey().toString());
                    o.addProperty("x", p.getX());
                    o.addProperty("y", p.getY());
                    o.addProperty("z", p.getZ());
                    chalkArr.add(o);
                }
            }
            root.add("chalk", chalkArr);
            java.nio.file.Path file = stateFile(server);
            java.nio.file.Files.createDirectories(file.getParent());
            java.nio.file.Files.writeString(file, new com.google.gson.GsonBuilder().setPrettyPrinting().create().toJson(root), java.nio.charset.StandardCharsets.UTF_8);
        } catch (Exception ex) {
            LOGGER.warn("Could not save builderkit_state.json: {}", ex.getMessage());
        }
        MARKER_LABELS.clear();
        ACTIVE_GUIDES.clear();
        CHALK_MARKERS.clear();
    }
}
