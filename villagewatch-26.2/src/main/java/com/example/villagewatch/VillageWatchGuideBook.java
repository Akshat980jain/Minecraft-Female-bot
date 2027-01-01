package com.example.villagewatch;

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
 * 6-page in-game Written Book guide for Village Watch & Hearth.
 * Given once on first world join, and re-issuable anytime via /villagewatch guide.
 */
public final class VillageWatchGuideBook {
    private static final Set<UUID> RECEIVED_PLAYERS = new HashSet<>();
    private static Path loadedWorldFile = null;

    private VillageWatchGuideBook() {}

    public static void register() {
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            giveOnce(handler.getPlayer())
        );
    }

    private static synchronized void ensureLoaded(ServerPlayer player) {
        Path file = player.level().getServer().getWorldPath(LevelResource.ROOT).resolve("villagewatch_guides.txt");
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
        player.sendSystemMessage(Component.literal("Received the Village Watch & Hearth Manual."));
    }

    public static ItemStack createGuideBookStack() {
        ItemStack stack = new ItemStack(Items.WRITTEN_BOOK);
        List<Filterable<Component>> pages = List.of(
            page("Village Watch &\nHearth Manual\n\nAdds Watch Captains, Tavern Innkeepers, dusk patrols, Guard Posts, Hearth Kettles, Watch Horns, and Notice Boards.\n\n/villagewatch guide"),
            page("Claim Watch Captain\n& Innkeeper Jobs\n\n1. Craft Guard Post or Hearth Kettle.\n2. Place near an unemployed adult villager (non-nitwit).\n3. During daytime, villager claims the POI (max 1 each).\n4. Right-click to manage!"),
            page("Job Block Recipes\n\nGuard Post:\nR1: Iron, Shield, Iron\nR2: Oak, Lantern, Oak\nR3: 3x Cobblestone\n\nHearth Kettle:\nR1: Iron, _, Iron\nR2: Iron, Cauldron, Iron\nR3: _, Campfire, _"),
            page("More Recipes\n\nNotice Board:\n3 Paper / Oak _ Oak / _ Oak _\nWatch Horn:\n_ G I / G I G / G _ _\nHearth Stew:\nCarrot / Mush,Potato,Mush / Bowl\nTraining Dummy:\nHay / Stick,Hay,Stick / Oak"),
            page("Patrols & Tavern\n\nWatch Captains patrol a 28-block radius at dusk and rally to the Watch Horn.\n\nInnkeepers warm villagers and grant 90s Hearth Warmth stew buffs during evening gatherings."),
            page("Commands\n\n/villagewatch status\n/villagewatch horn\n/villagewatch board\n/villagewatch guide\n\nRight-click a Notice Board anytime to read the village digest.")
        );
        stack.set(DataComponents.WRITTEN_BOOK_CONTENT, new WrittenBookContent(
            Filterable.passThrough("Watch & Hearth Manual"),
            "Town Garrison",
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
