package com.example.villageworkforce;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class WorkforceCodexScreen extends Screen {
    private static final int BOOK_W = 304;
    private static final int BOOK_H = 204;
    private static final int PAGE_COUNT = 8;
    private static final String[] TITLES = {
        "Contents",
        "Quick Start & Codex",
        "Engineering Guild (5)",
        "Logistics Guild (5)",
        "Nature Guild (4)",
        "Defense & Lore (4)",
        "GUI & Worker Panels",
        "Commands & CI Build"
    };

    private int page = 0;

    public WorkforceCodexScreen() {
        super(Component.literal("Village Workforce Codex"));
    }

    private static ItemStack vanillaStack(String path) {
        return new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path)));
    }

    private void drawGrid(GuiGraphicsExtractor g, int sx, int sy, String[] ids) {
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                int gx = sx + c * 20;
                int gy = sy + r * 20;
                g.fill(gx, gy, gx + 18, gy + 18, 0xFFC8C2B6);
                String id = ids[r * 3 + c];
                if (id != null && !id.isEmpty()) g.fakeItem(vanillaStack(id), gx + 1, gy + 1);
            }
        }
    }

    @Override
    protected void init() {
        super.init();
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("< Prev"), b -> {
            if (page > 0) { page--; this.rebuildWidgets(); }
        }).bounds(left + 12, top + BOOK_H - 26, 56, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Close"), b -> this.onClose())
            .bounds(left + BOOK_W / 2 - 28, top + BOOK_H - 26, 56, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Next >"), b -> {
            if (page < PAGE_COUNT - 1) { page++; this.rebuildWidgets(); }
        }).bounds(left + BOOK_W - 68, top + BOOK_H - 26, 56, 18).build());

        if (page == 0) {
            for (int i = 1; i < PAGE_COUNT; i++) {
                final int target = i;
                int col = (i - 1) / 4;
                int row = (i - 1) % 4;
                this.addRenderableWidget(Button.builder(Component.literal((i + 1) + ". " + TITLES[i]), b -> {
                    page = target;
                    this.rebuildWidgets();
                }).bounds(left + 14 + col * 142, top + 42 + row * 28, 134, 22).build());
            }
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF1E3A5F);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFF4F1EA);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFFDFB252);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 16, top + 14, 0xFF1E3A5F, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 62, top + 14, 0xFF8B7E68, false);

        if (page == 1) {
            graphics.text(this.font, "Workforce Codex:", left + 16, top + 38, 0xFF2C261E, false);
            drawGrid(graphics, left + 16, top + 54, new String[] {
                "", "emerald", "", "paper", "book", "compass", "", "gold_nugget", ""
            });
            graphics.text(this.font, "1. Craft any workstation.", left + 160, top + 44, 0xFF1E3A5F, false);
            graphics.text(this.font, "2. Place near a villager.", left + 160, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "3. Right-click block/NPC", left + 160, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "   to open its live GUI.", left + 160, top + 88, 0xFF2C261E, false);
        } else if (page == 2) {
            drawGuildLines(graphics, left, top, new String[] {
                "Master Miner -> Quarry Bench",
                "Road Engineer -> Survey Desk",
                "Landscape Arch -> Grading Table",
                "Redstone Tech -> Wiring Bench",
                "Lumberjack -> Chopping Block"
            }, "Digs shafts, lays rails, levels hills, builds redstone, replants groves.");
        } else if (page == 3) {
            drawGuildLines(graphics, left, top, new String[] {
                "Quartermaster -> Ledger Chest",
                "Shipwright -> Drydock Table",
                "Master Baker -> Brick Oven",
                "Town Banker -> Vault Counter",
                "Postal Carrier -> Mail Rack"
            }, "Moves supplies, builds piers, cooks feasts, manages emeralds & mail.");
        } else if (page == 4) {
            drawGuildLines(graphics, left, top, new String[] {
                "Beekeeper -> Apiary Rack",
                "Fisherman Capt -> Tackle Bench",
                "Herbalist -> Drying Rack",
                "Master Gardener -> Potting Bench"
            }, "Harvests honey, fishes barrels, heals players, tends greenhouses.");
        } else if (page == 5) {
            drawGuildLines(graphics, left, top, new String[] {
                "Siege Tinker -> Ballista Anvil",
                "Scout Guide -> Map Stand",
                "Archivist -> Scriptorium Desk",
                "Alchemist -> Arcane Lectern"
            }, "Reloads turrets, logs waypoints, sorts archives, repairs tools.");
        } else if (page == 6) {
            graphics.text(this.font, "Workstation GUI:", left + 16, top + 42, 0xFF1E3A5F, false);
            graphics.text(this.font, "Adjust sliders, toggles,", left + 16, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "and selectors per job.", left + 16, top + 72, 0xFF2C261E, false);
            graphics.text(this.font, "Worker GUI:", left + 160, top + 42, 0xFF1E3A5F, false);
            graphics.text(this.font, "Right-click any villager", left + 160, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "to Pause or Return home.", left + 160, top + 72, 0xFF2C261E, false);
        } else if (page == 7) {
            graphics.text(this.font, "/workforce list", left + 16, top + 42, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce status", left + 16, top + 58, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce pauseall", left + 16, top + 74, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce resumeall", left + 16, top + 90, 0xFF1E3A5F, false);
            graphics.text(this.font, "Push to GitHub to run", left + 160, top + 44, 0xFF2C261E, false);
            graphics.text(this.font, "build.yml and download", left + 160, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "the compiled .jar file!", left + 160, top + 72, 0xFF15803D, false);
        }
    }

    private void drawGuildLines(GuiGraphicsExtractor g, int left, int top, String[] lines, String tip) {
        for (int i = 0; i < lines.length; i++) {
            g.text(this.font, lines[i], left + 16, top + 40 + i * 20, 0xFF2C261E, false);
        }
        String[] words = tip.split(" ");
        String line = "";
        int ly = top + 42;
        for (String w : words) {
            if ((line + w).length() > 22) {
                g.text(this.font, line.trim(), left + 162, ly, 0xFF1E3A5F, false);
                line = w + " ";
                ly += 14;
            } else {
                line += w + " ";
            }
        }
        if (!line.isEmpty()) g.text(this.font, line.trim(), left + 162, ly, 0xFF1E3A5F, false);
    }
}
