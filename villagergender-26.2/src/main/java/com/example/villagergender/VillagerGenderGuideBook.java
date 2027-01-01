package com.example.villagergender;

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
 * 6-page in-game Written Book guide for Villager Gender.
 * Given once on first world join, and re-issuable anytime via /villagergender guide.
 */
public final class VillagerGenderGuideBook {
    private static final Set<UUID> RECEIVED_PLAYERS = new HashSet<>();
    private static Path loadedWorldFile = null;

    private VillagerGenderGuideBook() {}

    public static void register() {
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            giveOnce(handler.getPlayer())
        );
    }

    private static synchronized void ensureLoaded(ServerPlayer player) {
        Path file = player.level().getServer().getWorldPath(LevelResource.ROOT).resolve("villagergender_guides.txt");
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
        player.sendSystemMessage(Component.literal("Received the Villager Gender Field Guide."));
    }

    public static ItemStack createGuideBookStack() {
        ItemStack stack = new ItemStack(Items.WRITTEN_BOOK);
        List<Filterable<Component>> pages = List.of(
            page("Villager Gender\n\nEvery village gets male, female, boy baby, and girl baby villagers with persistent NBT, biome outfits, names, and family-aware breeding.\n\nRe-get this book anytime:\n/villagergender guide"),
            page("No Custom Job Block\n\nVillager Gender adds ZERO new workstations or professions.\n\nAll vanilla job blocks (Lectern, Composter, Blast Furnace, etc.) work exactly as in vanilla Minecraft."),
            page("How Breeding Works\n\n1. Pair 1 Male + 1 Female adult villager.\n2. Provide an unclaimed bed per baby.\n3. Feed each adult 3 Bread or 12 Carrots/Potatoes/Beetroots.\n4. Twins have an 8% chance!"),
            page("Names & Voices\n\nEach villager inherits a family surname and receives a gendered first name.\n\nFemale villagers use a higher voice pitch (1.18x) and biome-specific robes.\n\nTags: Blue=Male, Pink=Female."),
            page("Troubleshooting\n\nVillagers won't breed?\n- Run /villagergender breedstatus\n- Make sure one is Male and one is Female\n- Ensure extra unclaimed beds exist\n- Wait for daytime work hours."),
            page("Operator Commands\n\n/villagergender info\n/villagergender spawn <male|female> [n]\n/villagergender set <male|female>\n/villagergender breedstatus\n/villagergender breed\n/villagergender rename <name>\n/villagergender reload")
        );
        stack.set(DataComponents.WRITTEN_BOOK_CONTENT, new WrittenBookContent(
            Filterable.passThrough("Villager Gender Guide"),
            "Village Registry",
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
