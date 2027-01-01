package com.example.golemfamily;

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
 * 8-page in-game Written Book guide for Golem Family covering all 11 ore × 4 size variants.
 * Given once on first world join, and re-issuable anytime via /golemfamily guide.
 */
public final class GolemFamilyGuideBook {
    private static final Set<UUID> RECEIVED_PLAYERS = new HashSet<>();
    private static Path loadedWorldFile = null;

    private GolemFamilyGuideBook() {}

    public static void register() {
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            giveOnce(handler.getPlayer())
        );
    }

    private static synchronized void ensureLoaded(ServerPlayer player) {
        Path file = player.level().getServer().getWorldPath(LevelResource.ROOT).resolve("golemfamily_guides.txt");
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
        player.sendSystemMessage(Component.literal("Received the Golem Family Handbook."));
    }

    public static ItemStack createGuideBookStack() {
        ItemStack stack = new ItemStack(Items.WRITTEN_BOOK);
        List<Filterable<Component>> pages = List.of(
            page("Golem Family\n\n55 Spawn Eggs & Builds!\nBaby + 4 Adult Sizes x 11 Ores, Male, Female (flower crown), Elder, statues & rigs.\n\nRe-get this book:\n/golemfamily guide"),
            page("Baby & Small Shapes\nPlace Carved Pumpkin LAST:\n\nBaby (0.55x, 1 blk)\n [P]\n [O]\n\nSmall (0.7x, 2 blk)\n [P]\n [O]\n [O]"),
            page("Adult Shapes\nRegular (1.0x, 4 blk)\n  [P]\n [O][O][O]\n  [O]\n\nBig (6 blk) & Large (9 blk)\nTwin-leg T or 3x3 wall.\nNeeds open space!"),
            page("11 Ore Variants\n\nIron, Coal, Copper, Gold, Redstone, Lapis, Quartz, Amethyst, Emerald, Diamond, Netherite.\n\nAll 30 ore textures (Male, Female & Baby) are bundled."),
            page("Golem Builds\n\nPermanent statues:\n/golemfamily build statue <ore> [small|regular|large]\n\nSummon rigs:\n/golemfamily build rig <shape> <ore>\n\nForge pad:\n/golemfamily build pad <ore>"),
            page("Poppy Breeding Flow\n\n1. Male + Female adults nearby.\n2. 18 Iron Ingots in ledger (or inventory).\n3. Offer Poppies to pair.\n4. Baby inherits ore (or 50/50 mixed) & rolls size near parents."),
            page("Repair & Village\n\nRight-click with matching ingot/gem/shard to heal 25% HP (or grow Baby).\n\nNetherite is fireproof!\nReach 8 golems for:\n/golemfamily village"),
            page("Spawn Eggs & Commands\n\nAll 55 eggs are in the Golem Family & Spawn Eggs tabs! Sneak+use = Female.\n\n/golemfamily info\n/golemfamily spawn <ore> <size> [male|female|baby]\n/golemfamily build <statue|rig|pad> ...\n/golemfamily guide")
        );
        stack.set(DataComponents.WRITTEN_BOOK_CONTENT, new WrittenBookContent(
            Filterable.passThrough("Golem Family Handbook"),
            "Iron Foundry",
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
