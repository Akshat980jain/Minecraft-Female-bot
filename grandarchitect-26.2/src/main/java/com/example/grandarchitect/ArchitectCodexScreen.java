package com.example.grandarchitect;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class ArchitectCodexScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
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
        if (path == null || path.isEmpty()) return ItemStack.EMPTY;
        if ("grandarchitect:blueprint_scroll".equals(path)) return new ItemStack(ModBlocks.BLUEPRINT_SCROLL);
        return new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path)));
    }

    private void drawSlot(GuiGraphicsExtractor g, int sx, int sy, ItemStack stack, int mouseX, int mouseY) {
        g.fill(sx, sy, sx + 18, sy + 18, 0xFF373737);
        g.fill(sx + 1, sy + 1, sx + 18, sy + 18, 0xFFFFFFFF);
        g.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFF8B8B8B);
        if (!stack.isEmpty()) {
            g.item(stack, sx + 1, sy + 1);
            if (mouseX >= sx && mouseX <= sx + 18 && mouseY >= sy && mouseY <= sy + 18) {
                g.setTooltipForNextFrame(this.font, stack, mouseX, mouseY);
            }
        }
    }

    private void drawCraftingGrid(GuiGraphicsExtractor g, int x, int y, String[] ids, ItemStack output, int mouseX, int mouseY) {
        g.fill(x - 3, y - 3, x + 114, y + 57, 0xFFC6C6C6);
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                drawSlot(g, x + c * 18, y + r * 18, vanillaStack(ids[r * 3 + c]), mouseX, mouseY);
            }
        }
        g.text(this.font, "->", x + 62, y + 22, 0xFF505050, false);
        drawSlot(g, x + 84, y + 18, output, mouseX, mouseY);
    }

    @Override
    protected void init() {
        super.init();
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("< Prev"), b -> {
            if (page > 0) { page--; this.rebuildWidgets(); }
        }).bounds(left + 14, top + BOOK_H - 26, 60, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Close"), b -> this.onClose())
            .bounds(left + BOOK_W / 2 - 30, top + BOOK_H - 26, 60, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Next >"), b -> {
            if (page < PAGE_COUNT - 1) { page++; this.rebuildWidgets(); }
        }).bounds(left + BOOK_W - 74, top + BOOK_H - 26, 60, 18).build());

        if (page == 0) {
            for (int i = 1; i < PAGE_COUNT; i++) {
                final int target = i;
                int col = (i - 1) / 5;
                int row = (i - 1) % 5;
                this.addRenderableWidget(Button.builder(Component.literal((i + 1) + ". " + TITLES[i]), b -> {
                    page = target;
                    this.rebuildWidgets();
                }).bounds(left + 18 + col * 172, top + 40 + row * 28, 160, 22).build());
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

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF1F3F5B, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        if (page == 1) {
            graphics.text(this.font, "Drafting Table (Architect Job):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "paper", "ink_sac", "feather", "oak_planks", "crafting_table", "oak_planks", "oak_planks", "chest", "oak_planks"
            }, new ItemStack(ModBlocks.DRAFTING_TABLE), mouseX, mouseY);
            graphics.text(this.font, "Hover any slot for item name", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Supply Depot (Link Chest):", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "iron_nugget", "oak_log", "iron_nugget", "oak_log", "chest", "oak_log", "iron_nugget", "iron_nugget", "iron_nugget"
            }, new ItemStack(ModBlocks.SUPPLY_DEPOT), mouseX, mouseY);
            graphics.text(this.font, "Place within 24m of table", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 2) {
            graphics.text(this.font, "Blueprint Scroll (x2):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "paper", "blue_dye", "", "", "", "", "", "", ""
            }, new ItemStack(ModBlocks.BLUEPRINT_SCROLL, 2), mouseX, mouseY);

            graphics.text(this.font, "Architect's Codex:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "grandarchitect:blueprint_scroll", "", "paper", "book", "ink_sac", "", "gold_nugget", ""
            }, new ItemStack(ModBlocks.ARCHITECT_CODEX), mouseX, mouseY);
            graphics.text(this.font, "Top = Blueprint Scroll", left + 196, top + 122, 0xFF1F3F5B, false);
        } else if (page == 3) {
            graphics.text(this.font, "Grand Architect", left + 18, top + 42, 0xFF1F3F5B, false);
            graphics.text(this.font, "Claims Drafting Table.", left + 18, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "Adult unemployed only.", left + 18, top + 72, 0xFF2C261E, false);
            graphics.text(this.font, "Runs plans & phases.", left + 18, top + 86, 0xFF2C261E, false);
            graphics.text(this.font, "Architect Mason", left + 196, top + 42, 0xFF1F3F5B, false);
            graphics.text(this.font, "No job block needed!", left + 196, top + 58, 0xFF2B6F4B, false);
            graphics.text(this.font, "Auto-drafted by active", left + 196, top + 72, 0xFF2C261E, false);
            graphics.text(this.font, "project (up to 16).", left + 196, top + 86, 0xFF2C261E, false);
            graphics.text(this.font, "Right-click for status.", left + 196, top + 104, 0xFF2C261E, false);
        } else if (page == 4) {
            graphics.text(this.font, "P1: Foundation & Plinth", left + 18, top + 44, 0xFF1F3F5B, false);
            graphics.text(this.font, "P2: Walls & Framing", left + 18, top + 64, 0xFF1F3F5B, false);
            graphics.text(this.font, "P3: Roofs & Spires", left + 18, top + 84, 0xFF1F3F5B, false);
            graphics.text(this.font, "P4: Lighting & Trim", left + 18, top + 104, 0xFF1F3F5B, false);
            graphics.text(this.font, "Scan Depot chests first!", left + 196, top + 50, 0xFF2B6F4B, false);
            graphics.text(this.font, "Use List for stack math.", left + 196, top + 68, 0xFF2C261E, false);
        } else if (page == 5) {
            graphics.text(this.font, "Click Prep or run:", left + 18, top + 44, 0xFF2C261E, false);
            graphics.text(this.font, "/architect prep", left + 18, top + 62, 0xFF1F3F5B, false);
            graphics.text(this.font, "Clears grass, snow &", left + 196, top + 44, 0xFF2C261E, false);
            graphics.text(this.font, "leaves; fills cobble", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "pad under dips.", left + 196, top + 76, 0xFF2C261E, false);
        } else if (page == 6) {
            graphics.text(this.font, "Site Anchor Flags:", left + 18, top + 44, 0xFF1F3F5B, false);
            graphics.text(this.font, "4 corner gold stakes +", left + 18, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "blue boundary flags.", left + 18, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "Scaffold & Crane:", left + 196, top + 44, 0xFF1F3F5B, false);
            graphics.text(this.font, "Auto-removed when", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "Phase 4 finishes.", left + 196, top + 74, 0xFF2C261E, false);
        } else if (page == 7) {
            graphics.text(this.font, "Pause: /architect pause", left + 18, top + 44, 0xFF2C261E, false);
            graphics.text(this.font, "Resume: /architect resume", left + 18, top + 64, 0xFF2C261E, false);
            graphics.text(this.font, "Repair: /architect repair", left + 18, top + 84, 0xFF2C261E, false);
            graphics.text(this.font, "Scans completed phases", left + 196, top + 44, 0xFF1F3F5B, false);
            graphics.text(this.font, "and queues missing or", left + 196, top + 60, 0xFF1F3F5B, false);
            graphics.text(this.font, "damaged blocks.", left + 196, top + 76, 0xFF1F3F5B, false);
        } else if (page == 8) {
            String[] leftList = { "Stone Keep 17x17x16", "Curtain Wall 18x7x10", "Gatehouse 15x11x13", "Cathedral 17x25x18", "Great Hall 15x21x12", "Royal Archive 15x15x13" };
            String[] rightList = { "Arched Bridge 9x25x9", "Aqueduct 7x23x12", "Lighthouse 11x11x24", "Market Plaza 19x19x8", "Town Quarter 21x21x12" };
            for (int i = 0; i < leftList.length; i++) graphics.text(this.font, leftList[i], left + 18, top + 42 + i * 18, 0xFF2C261E, false);
            for (int i = 0; i < rightList.length; i++) graphics.text(this.font, rightList[i], left + 196, top + 42 + i * 18, 0xFF2C261E, false);
        } else if (page == 9) {
            graphics.text(this.font, "Custom JSON Folder:", left + 18, top + 40, 0xFF2C261E, false);
            graphics.text(this.font, "config/grandarchitect/", left + 18, top + 56, 0xFF1F3F5B, false);
            graphics.text(this.font, "  blueprints/*.json", left + 18, top + 70, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect list", left + 196, top + 40, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect reload", left + 196, top + 56, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect prep", left + 196, top + 72, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect shopping", left + 196, top + 88, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect pause|resume", left + 196, top + 104, 0xFF1F3F5B, false);
            graphics.text(this.font, "/architect repair", left + 196, top + 120, 0xFF1F3F5B, false);
        }
    }
}
