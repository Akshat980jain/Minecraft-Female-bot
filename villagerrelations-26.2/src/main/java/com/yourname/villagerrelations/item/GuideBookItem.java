package com.yourname.villagerrelations.item;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.network.Filterable;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.WrittenBookContent;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.LevelResource;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * 9-page in-game Guide Book given once on first world join (Specification Sec. 22.1).
 */
public class GuideBookItem extends Item {
    public static Runnable clientOpener = () -> {};
    private static final Set<UUID> RECEIVED_PLAYERS = new HashSet<>();
    private static Path loadedWorldFile = null;

    public GuideBookItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult use(Level level, Player player, InteractionHand hand) {
        if (level.isClientSide()) {
            clientOpener.run();
        }
        return InteractionResult.SUCCESS;
    }

    private static synchronized void ensureLoaded(ServerPlayer player) {
        Path file = player.level().getServer().getWorldPath(LevelResource.ROOT).resolve("villagerrelations_guides.txt");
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
            ItemStack book = new ItemStack(MRRegistries.GUIDE_BOOK);
            if (!player.getInventory().add(book)) {
                player.drop(book, false);
            }
            player.sendSystemMessage(Component.literal("Received the Villager Relations Recipe & Guide Book."));
        }
    }

    public static ItemStack createGuideBookStack() {
        ItemStack stack = new ItemStack(Items.WRITTEN_BOOK);
        List<Filterable<Component>> pages = List.of(
                page("Villager Relations\n\nAdds Officiants, courtship gifts, ceremonies, divorce, double beds, nursery cradles, village standing, elections, and mourning.\n\nIntegrates softly with Gender, Golem Family, and Builder mods."),
                page("Status Icon Key\n\n(none) = Single\n\u2661 pink = Courting\n\u2661\u25CB gold = Engaged\n\u2665 red = Married\n\uD83D\uDC94 gray = Widowed\n\nToggle icons or sneak-tooltip in config."),
                page("Courtship & Gifts\n\nRight-click a Single or Courting villager with:\n- Emerald: +5\n- Poppy: +8\n- Cake: +15\n- Enchanted Book: +20\n- Netherite Scrap: +30\n\n60 = Courting\n85 = Proposal Ready"),
                page("Holding a Wedding\n\n1. Craft an Altar Stand.\n2. Let a villager claim the Officiant profession.\n3. Right-click the Officiant or Altar Stand.\n4. Pick an Engaged couple, schedule time, and choose an Iron, Gold, or Diamond ring."),
                page("Family Homes\n\nA Family Home requires:\n- 1 Double Bed\n- 1 Nursery Cradle\nwithin an 8x8x4 box.\n\nMarried couples sleep together and newborns anchor directly inside the Cradle."),
                page("Standing & Elections\n\nWork: +1/day\nMarriage: +10\nDivorce: -5\nChild Raised: +15\nIdle 3+ days: -1/day\n\nOldest eligible resident becomes Elder. Call Mayor Elections from the Registry Board."),
                page("Operator Commands\n\n/vrelations info <target>\n/vrelations setaffection <a> <b> <0-100>\n/vrelations marry <a> <b>\n/vrelations divorce <a> <b>\n/vrelations standing <id> <delta> <reason>\n/vrelations election start <villageId>\n/vrelations reload"),
                page("Double Beds\n(Couple Only!)\n\nAll 16 wool colors exist!\nCraft: Place 2 matching vanilla Beds side-by-side.\n\nOnly MARRIED couples can sleep side-by-side on pillows at night or in storms. Single villagers are blocked."),
                page("Key Crafting Recipes\n\nAltar Stand (Officiant):\nCandle / 3xWool / Plank\nCradle:\nP_P / PWP / 3xSlab\nRegistry Board:\nBook / 3xPlank / Stick\nRings: 4xIron or 4xGold\nDiamond: 4xDia + Gold\nDivorce: Paper+Ink+Fthr")
        );
        stack.set(DataComponents.WRITTEN_BOOK_CONTENT, new WrittenBookContent(
                Filterable.passThrough("Villager Relations Guide"),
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
