package com.example.grandarchitect;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class ArchitectCodexScreen extends Screen {
    private static final int BOOK_W = 304;
    private static final int BOOK_H = 204;
    private static final int PAGE_COUNT = 10;
    private static final String[] TITLES = {
        "Contents",
        "Workstations",
        "Scroll & Codex",
        "Villager Crew",
        "4-Phase Builds",
        "Auto Site Prep",
        "Props & Flags",
        "Pause & Repair",
        "Monument List",
        "JSON & Commands"
    };

    private int page = 0;

    public ArchitectCodexScreen() {
        super(Component.literal("Grand Architect's Codex"));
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
                if (id != null && !id.isEmpty()) {
                    g.fakeItem(vanillaStack(id), gx + 1, gy + 1);
                }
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
                int col = (i - 1) / 5;
                int row = (i - 1) % 5;
                this.addRenderableWidget(Button.builder(Component.literal((i + 1) + ". " + TITLES[i]), b -> {
                    page = target;
                    this.rebuildWidgets();
                }).bounds(left + 14 + col * 140, top + 38 + row * 24, 134, 20).build());
            }
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF1F3F5B);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFF4F1EA);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFFDFB252);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 16, top + 14, 0xFF1F3F5B, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 62, top + 14, 0xFF8B7E68, false);

        if (page == 1) {
            graphics.text(this.font, "Drafting Table:", left + 16, top + 36, 0xFF2C261E, false);
            drawGrid(graphics, left + 16, top + 52, new String[] {
                "paper", "ink_sac", "feather", "oak_planks", "crafting_table", "oak_planks", "oak_planks", "chest", "oak_planks"
            });
            graphics.text(this.font, "Supply Depot:", left + 162, top + 36, 0xFF2C261E, false);
            drawGrid(graphics, left + 162, top + 52, new String[] {
                "iron_nugget", "oak_log", "iron_nugget", "oak_log", "chest", "oak_log", "iron_nugget", "iron_nugget", "iron_nugget"
            });
        } else if (page == 2) {
            graphics.text(this.font, "Blueprint Scroll (x2):", left + 16, top + 36, 0xFF2C261E, false);
            drawGrid(graphics, left + 16, top + 52, new String[] {
                "paper", "blue_dye", "", "", "", "", "", "", ""
            });
            graphics.text(this.font, "Architect's Codex:", left + 162, top + 36, 0xFF2C261E, false);
            drawGrid(graphics, left + 162, top + 52, new String[] {
                "", "paper", "", "paper", "book", "ink_sac", "", "gold_nugget", ""
            });
        } else if (page == 3) {
            graphics.text(this.font, "Grand Architect", left + 16, top + 40, 0xFF1F3F5B, false);
            graphics.text(this.font, "Claims Drafting Table.", left + 16, top + 56, 0xFF2C261E, false);
            graphics.text(this.font, "Runs plans & phases.", left + 16, top + 68, 0xFF2C261E, false);
            graphics.text(this.font, "Architect Mason", left + 162, top + 40, 0xFF1F3F5B, false);
            graphics.text(this.font, "Up to 16 per project.", left + 162, top + 56, 0xFF2C261E, false);
            graphics.text(this.font, "Right-click for status.", left + 162, top + 68, 0xFF2C261E, false);
        } else if (page == 4) {
            graphics.text(this.font, "P1: Foundation & Plinth", left + 16, top + 42, 0xFF1F3F5B, false);
            graphics.text(this.font, "P2: Walls & Framing", left + 16, top + 60, 0xFF1F3F5B, false);
            graphics.text(this.font, "P3: Roofs & Spires", left + 16, top + 78, 0xFF1F3F5B, false);
            graphics.text(this.font, "P4: Lighting & Trim", left + 16, top + 96, 0xFF1F3F5B, false);
            graphics.text(this.font, "Scan Depot chests first!", left + 162, top + 48, 0xFF2B6F4B, false);
            graphics.text(this.font, "Use List for stack math.", left + 162, top + 66, 0xFF2C261E, false);
        } else if (page == 5) {
            graphics.text(this.font, "Click Prep or run:", left + 16, top + 42, 0xFF2C261E, false);
            graphics.text(this.font, "/architect prep", left + 16, top + 58, 0xFF1F3F5B, false);
            graphics.text(this.font, "Clears grass, snow &", left + 162, top + 42, 0xFF2C261E, false);
            graphics.text(this.font, "leaves; fills cobble", left + 162, top + 56, 0xFF2C261E, false);
            graphics.text(this.font, "pad under dips.", left + 162, top + 70, 0xFF2C261E, false);
        } else if (page == 6) {
            graphics.text(this.font, "Site Anchor Flags:", left + 16, top + 42, 0xFF1F3F5B, false);
            graphics.text(this.font, "4 corner gold stakes +", left + 16, top + 56, 0xFF2C261E, false);
            graphics.text(this.font, "blue boundary flags.", left + 16, top + 68, 0xFF2C261E, false);
            graphics.text(this.font, "Scaffold & Crane:", left + 162, top + 42, 0xFF1F3F5B, false);
            graphics.text(this.font, "Auto-removed when", left + 162, top + 56, 0xFF2C261E, false);
            graphics.text(this.font, "Phase 4 finishes.", left + 162, top + 68, 0xFF2C261E, false);
        } else if (page == 7) {
            graphics.text(this.font, "Pause: /architect pause", left + 16, top + 42, 0xFF2C261E, false);
            graphics.text(this.font, "Resume: /architect resume", left + 16, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "Repair: /architect repair", left + 16, top + 78, 0xFF2C261E, false);
            graphics.text(this.font, "Scans completed phases", left + 162, top + 42, 0xFF1F3F5B, false);
            graphics.text(this.font, "and queues missing or", left + 162, top + 56, 0xFF1F3F5B, false);
            graphics.text(this.font, "damaged blocks.", left + 162, top + 70, 0xFF1F3F5B, false);
        } else if (page == 8) {
            String[] leftList = { "Stone Keep 17x17x16", "Curtain Wall 18x7x10", "Gatehouse 15x11x13", "Cathedral 17x25x18", "Great Hall 15x21x12", "Royal Archive 15x15x13" };
            String[] rightList = { "Arched Bridge 9x25x9", "Aqueduct 7x23x12", "Lighthouse 11x11x24", "Market Plaza 19x19x8", "Town Quarter 21x21x12" };
            for (int i = 0; i < leftList.length; i++) graphics.text(this.font, leftList[i], left + 16, top + 40 + i * 16, 0xFF2C261E, false);
            for (int i = 0; i < rightList.length; i++) graphics.text(this.font, rightList[i], left + 162, top + 40 + i * 16, 0xFF2C261E, false);
        } else if (page == 9) {
            graphics.text(this.font, "Custom JSON Folder:", left + 16, top + 38, 0xFF2C261E, false);
            graphics.text(this.font, "config/grandarchitect/", left + 16, top + 52, 0xFF1F3F5B, false);
            graphics.text(this.font, "  blueprints/*.json", left + 16, top + 64, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect list", left + 162, top + 38, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect reload", left + 162, top + 52, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect prep", left + 162, top + 66, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect shopping", left + 162, top + 80, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect pause|resume", left + 162, top + 94, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect repair", left + 162, top + 108, 0xFF1F3F5B, false);
        }
    }
}
