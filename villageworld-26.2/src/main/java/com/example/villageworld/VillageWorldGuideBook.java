package com.example.villageworld;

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
 * 6-page in-game Written Book guide for Village World & Weather.
 * Given once on first world join, and re-issuable anytime via /villageworld guide.
 */
public final class VillageWorldGuideBook {
    private static final Set<UUID> RECEIVED_PLAYERS = new HashSet<>();
    private static Path loadedWorldFile = null;

    private VillageWorldGuideBook() {}

    public static void register() {
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            giveOnce(handler.getPlayer())
        );
    }

    private static synchronized void ensureLoaded(ServerPlayer player) {
        Path file = player.level().getServer().getWorldPath(LevelResource.ROOT).resolve("villageworld_guides.txt");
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
        player.sendSystemMessage(Component.literal("Received the Village World Almanac."));
    }

    public static ItemStack createGuideBookStack() {
        ItemStack stack = new ItemStack(Items.WRITTEN_BOOK);
        List<Filterable<Component>> pages = List.of(
            page("Village World &\nWeather Almanac\n\nAdds road/bridge upgrades, the Barnkeeper villager job, Dusk Lanterns, and Storm Umbrellas.\n\nRe-get anytime:\n/villageworld guide"),
            page("How To Get a\nBarnkeeper\n\n1. Craft a Feed Trough.\n2. Place near an unemployed adult villager (not a nitwit).\n3. Wait for daytime work hours.\n4. Right-click the villager or trough to open the Desk GUI."),
            page("Workstation Recipes\n\nFeed Trough (Job):\nR1: Oak, Wheat, Oak\nR2: Oak, Oak, Oak\n\nSurveyor's Post:\nR1: _, Compass, _\nR2: _, OakPlanks, _\nR3: _, Cobble, _"),
            page("More Recipes\n\nStorm Umbrella:\nR1: 3x Red Wool\nR2-R3: _, Stick, _\n\nRoad Lantern:\nIronNugget/Lantern/Fence\n\nDirectional Signpost:\nOakSign+Stick / S / S"),
            page("Roads & Weather\n\nRight-click a Surveyor's Post to upgrade dirt paths into stone roads and build river bridges with street lanterns.\n\nVillagers shelter near fires & hold umbrellas during rain."),
            page("Commands\n\n/villageworld roads upgrade\n/villageworld barnkeeper herd\n/villageworld weather status\n/villageworld guide\n\nTip: Herd Radius defaults to 20 blocks.")
        );
        stack.set(DataComponents.WRITTEN_BOOK_CONTENT, new WrittenBookContent(
            Filterable.passThrough("Village World Almanac"),
            "Town Surveyor",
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
