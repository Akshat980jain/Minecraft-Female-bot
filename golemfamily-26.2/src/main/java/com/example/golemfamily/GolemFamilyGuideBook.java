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
            page("Golem Family\n\n210 Spawn Eggs, 3 Mixed Alloys & Worker Golems!\n\n11 Vanilla Ores + Bronze, Rose Gold & Starforge alloys.\n\nRe-get this book:\n/golemfamily guide"),
            page("Mixed Alloy Recipes\nBronze x2:\nCopper + Iron + Coal\n\nRose Gold x2:\nGold + Copper + Redstone\n\nStarforge x1:\nNetherite + Diamond + Gold + Lapis\n\n9 Ingots = Alloy Block"),
            page("Command Baton & Jobs\nCraft: Stick + Copper + Gold Nugget\n\nClick a Golem to cycle:\nGuardian > Hauler >\nMason > Leveler\n\nOr run:\n/golemfamily job <role>"),
            page("Hauler Golem\nMoves Single AND full Double Chests with ALL loot!\n\n1) Click chest w/ Baton\n2) Click destination\nIf full, spirals up to 6 blk for a safe open spot.\nDrops all loot if slain."),
            page("Road Mason & Leveler\nMason: Auto-patches Creeper craters. Sneak+click 2 blocks for a cobble road/bridge!\n\nLeveler: Flattens hills & fills dips 1 block/swing in a safe 16-32 blk radius, skipping houses & chests!"),
            page("14 Ore & Alloy Powers\nCoal: Fire 3s · Copper: Shock\nGold: Regen · Redstone: Blast\nLapis: Ward · Quartz: Glow\nAmethyst: Slow · Emerald: Heal\nDiamond: Frost · Netherite: 5s\nBronze: Tempo · Rose Gold: Mend\nStarforge: Cosmic Res II"),
            page("Egg Survival Recipes\nBaby: Pumpkin + Ore + Egg\nSmall: Pumpkin + 2 Ore + Egg\nRegular: + Poppy\nBig: 3 Ore Blks + P + Egg\nLarge: 5 Blks + 2 Ore + P + Egg\n\nEgg + Blue Dye = Male\nEgg + Pink Dye = Female"),
            page("Tabs & Commands\n70 Core Eggs + Alloys + Baton: Golem Family tab.\n140 M/F Eggs: Golem Family · M/F Eggs tab.\n\n/golemfamily haul <f> <t>\n/golemfamily mason repair\n/golemfamily leveler radius <16-32>")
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
