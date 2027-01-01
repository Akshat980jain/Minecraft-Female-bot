package com.example.trailkit;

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
 * 6-page in-game Written Book guide for Trail & Camp Kit.
 * Given once on first world join, and re-issuable anytime via /trailkit guide.
 */
public final class TrailKitGuideBook {
    private static final Set<UUID> RECEIVED_PLAYERS = new HashSet<>();
    private static Path loadedWorldFile = null;

    private TrailKitGuideBook() {}

    public static void register() {
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            giveOnce(handler.getPlayer())
        );
    }

    private static synchronized void ensureLoaded(ServerPlayer player) {
        Path file = player.level().getServer().getWorldPath(LevelResource.ROOT).resolve("trailkit_guides.txt");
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
        player.sendSystemMessage(Component.literal("Received the Trail & Camp Field Guide."));
    }

    public static ItemStack createGuideBookStack() {
        ItemStack stack = new ItemStack(Items.WRITTEN_BOOK);
        List<Filterable<Component>> pages = List.of(
            page("Trail & Camp Kit\n\n8 survival exploration items with ZERO custom villager jobs:\nToolbelt, Timber Saw, Leaf Rake, Pocket Satchel, Deposit Lectern, Picnic Blanket, Roasting Stick & Thermos Flask."),
            page("Toolbelt & Guard\n\nKeeps backup tools ready and auto-swaps pickaxes when durability drops to 5 or below so you never accidentally shatter a good tool."),
            page("Timber Saw &\nLeaf Rake\n\nTimber Saw fells trees bottom-up (up to 96 logs) and auto-replants a sapling.\n\nLeaf Rake sweeps dense foliage quickly for clear trails."),
            page("Pocket Satchel &\nDeposit Lectern\n\nToggle Pocket Satchel magnet ring (6m radius) with /trailkit magnet.\n\nRight-click a Deposit Lectern or run /trailkit stash to sort loot into nearby chests."),
            page("Campfire Picnics\n\nRight-click a Picnic Blanket near camp to restore health & saturation.\n\nNight bonus (13000-23000 ticks): starry-night Regeneration II! Toast Roasting Sticks & sip Thermos Flask."),
            page("Commands\n\n/trailkit status\n/trailkit stash\n/trailkit magnet\n/trailkit guide\n\nCheck exact 3x3 crafting recipes for all 8 items in the web Mod Guide Book.")
        );
        stack.set(DataComponents.WRITTEN_BOOK_CONTENT, new WrittenBookContent(
            Filterable.passThrough("Trail & Camp Guide"),
            "Trailkeepers",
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
