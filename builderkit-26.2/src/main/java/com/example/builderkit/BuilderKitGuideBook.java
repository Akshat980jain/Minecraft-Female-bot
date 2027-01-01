package com.example.builderkit;

import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.network.Filterable;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.WrittenBookContent;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import net.minecraft.world.level.storage.LevelResource;

/**
 * 6-page in-game Written Book guide for Builder's Field Kit.
 * Given once on first world join, and re-issuable anytime via /builderkit guide.
 */
public final class BuilderKitGuideBook {
    private static final Set<UUID> RECEIVED_PLAYERS = new HashSet<>();
    private static Path loadedWorldFile = null;

    private BuilderKitGuideBook() {}

    public static void register() {
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            giveOnce(handler.getPlayer())
        );
    }

    private static synchronized void ensureLoaded(ServerPlayer player) {
        Path file = player.level().getServer().getWorldPath(LevelResource.ROOT).resolve("builderkit_guides.txt");
        if (file.equals(loadedWorldFile)) return;
        loadedWorldFile = file;
        RECEIVED_PLAYERS.clear();
        if (!Files.exists(file)) return;
        try {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                String trimmed = line.trim();
                if (!trimmed.isEmpty()) RECEIVED_PLAYERS.add(UUID.fromString(trimmed));
            }
        } catch (IOException | IllegalArgumentException ignored) {}
    }

    private static synchronized void save() {
        if (loadedWorldFile == null) return;
        try {
            Files.createDirectories(loadedWorldFile.getParent());
            StringBuilder sb = new StringBuilder();
            for (UUID id : RECEIVED_PLAYERS) sb.append(id).append('\n');
            Files.writeString(loadedWorldFile, sb.toString(), StandardCharsets.UTF_8);
        } catch (IOException ignored) {}
    }

    public static synchronized void giveOnce(ServerPlayer player) {
        ensureLoaded(player);
        if (RECEIVED_PLAYERS.add(player.getUUID())) {
            save();
            giveBook(player);
        }
    }

    public static void giveBook(ServerPlayer player) {
        ItemStack book = createGuideBookStack();
        if (!player.getInventory().add(book)) {
            player.drop(book, false);
        }
        player.sendSystemMessage(Component.literal("Received the Builder's Field Kit Manual."));
    }

    public static ItemStack createGuideBookStack() {
        ItemStack stack = new ItemStack(Items.WRITTEN_BOOK);
        List<Filterable<Component>> pages = List.of(
            page("Builder's Field Kit\n\n7 survival building tools with ZERO custom villager professions:\n- Symmetry Wand\n- Tape Measure\n- Chalk Stick (x4)\n- Moss Brush\n- Torch Launcher\n- Marker & Lantern Pole"),
            page("Symmetry Wand &\nTape Measure\n\nUse Symmetry Wand to toggle X, Z, XZ, or Circle particle guides.\n\nUse Tape Measure to measure spans up to 64 blocks between two points."),
            page("Chalk & Marker Posts\n\nChalk Stick leaves glowing cave arrows and breadcrumb dots (up to 128 per dimension).\n\nRight-click Marker Posts to cycle labels: ORE, WOOD, FOOD, TOOLS, REDSTONE, MISC."),
            page("Moss Brush &\nLantern Poles\n\nMoss Brush modes:\n- mossify (adds moss)\n- weather (ages copper)\n- scrub (cleans stone)\n\nRight-click a Lantern Pole with another to stack up to 8 blocks tall!"),
            page("Torch Launcher\n\nFires torches up to 20 blocks away into dark roofs, caves, and ravines.\n\nCheck exact 3x3 crafting recipes for all 7 items in the web Mod Guide Book."),
            page("Commands\n\n/builderkit status\n/builderkit symmetry <mode>\n  (off, mirror_x, mirror_z,\n   mirror_xz, circle)\n/builderkit brush <mode>\n  (mossify, weather, scrub)\n/builderkit guide")
        );
        stack.set(DataComponents.WRITTEN_BOOK_CONTENT, new WrittenBookContent(
            Filterable.passThrough("Builder's Field Manual"),
            "Field Engineers",
            0,
            pages,
            true
        ));
        return stack;
    }

    private static Filterable<Component> page(String text) {
        return Filterable.passThrough(Component.literal(text));
    }
}
