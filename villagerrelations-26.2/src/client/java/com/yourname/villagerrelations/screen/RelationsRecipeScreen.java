package com.yourname.villagerrelations.screen;

import com.yourname.villagerrelations.registry.MRRegistries;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.item.ItemStack;

/**
 * Visual 3x3 recipe & job guide book for Villager Relations (MC 26.2).
 * Uses BuiltInRegistries lookup for all vanilla items to avoid removed static Items.* constants.
 */
public final class RelationsRecipeScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
    private static final int PAGE_COUNT = 5;
    private static final String[] TITLES = {
        "Contents & Jobs",
        "Blocks & Altar",
        "Double Bed (16x)",
        "Wedding Rings",
        "Divorce & Tips"
    };

    private int page = 0;

    public RelationsRecipeScreen() {
        super(Component.literal("Villager Relations Guide"));
    }

    private static ItemStack vanillaStack(String path) {
        if (path == null || path.isEmpty()) return ItemStack.EMPTY;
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

    private void drawCraftingGrid(GuiGraphicsExtractor g, int x, int y, String title, String[] ids, ItemStack output, int mouseX, int mouseY) {
        g.text(this.font, title, x, y - 11, 0xFF6E2F27, false);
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
                this.addRenderableWidget(Button.builder(Component.literal((i + 1) + ". " + TITLES[i]), b -> {
                    page = target;
                    this.rebuildWidgets();
                }).bounds(left + 20, top + 44 + (i - 1) * 28, 148, 22).build());
            }
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF6E2F27);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFFAF5E9);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFFE6B23D);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF6E2F27, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        int lx = left + 22;
        int rx = left + 198;

        if (page == 0) {
            graphics.text(this.font, "Officiant Job Setup:", rx, top + 44, 0xFF6E2F27, false);
            graphics.text(this.font, "1. Craft Altar Stand.", rx, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "2. Place near unemployed", rx, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "   adult (non-nitwit).", rx, top + 88, 0xFF2C261E, false);
            graphics.text(this.font, "3. Daytime claim (48m).", rx, top + 104, 0xFF2C261E, false);
            graphics.text(this.font, "4. Right-click to hold", rx, top + 120, 0xFF2B6F4B, false);
            graphics.text(this.font, "   weddings!", rx, top + 132, 0xFF2B6F4B, false);
        } else if (page == 1) {
            drawCraftingGrid(graphics, lx, top + 48, "Altar Stand (Officiant)", new String[] {
                "", "white_candle", "", "white_wool", "white_wool", "white_wool", "", "oak_planks", ""
            }, new ItemStack(MRRegistries.ALTAR_STAND), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Nursery Cradle", new String[] {
                "oak_planks", "", "oak_planks", "oak_planks", "white_wool", "oak_planks", "oak_slab", "oak_slab", "oak_slab"
            }, new ItemStack(MRRegistries.CRADLE), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Registry Board", new String[] {
                "", "book", "", "oak_planks", "oak_planks", "oak_planks", "", "stick", ""
            }, new ItemStack(MRRegistries.REGISTRY_BOARD), mouseX, mouseY);
            graphics.text(this.font, "Tip: Family Home needs", rx, top + 126, 0xFF2C261E, false);
            graphics.text(this.font, "1 Double Bed + 1 Cradle", rx, top + 140, 0xFF2C261E, false);
            graphics.text(this.font, "within an 8x8x4 box.", rx, top + 154, 0xFF2C261E, false);
        } else if (page == 2) {
            drawCraftingGrid(graphics, lx, top + 52, "Double Bed (Red Example)", new String[] {
                "red_bed", "red_bed", "", "", "", "", "", "", ""
            }, new ItemStack(MRRegistries.DOUBLE_BEDS.get(DyeColor.RED)), mouseX, mouseY);
            graphics.text(this.font, "All 16 Wool Colors!", rx, top + 48, 0xFF6E2F27, false);
            graphics.text(this.font, "Put any 2 matching", rx, top + 66, 0xFF2C261E, false);
            graphics.text(this.font, "vanilla beds side-by-side.", rx, top + 80, 0xFF2C261E, false);
            graphics.text(this.font, "COUPLE ONLY:", rx, top + 106, 0xFF6E2F27, false);
            graphics.text(this.font, "Only MARRIED couples", rx, top + 122, 0xFF2C261E, false);
            graphics.text(this.font, "sleep side-by-side at", rx, top + 136, 0xFF2C261E, false);
            graphics.text(this.font, "night or thunderstorms.", rx, top + 150, 0xFF2C261E, false);
        } else if (page == 3) {
            drawCraftingGrid(graphics, lx, top + 48, "Iron Wedding Ring", new String[] {
                "", "iron_ingot", "", "iron_ingot", "", "iron_ingot", "", "iron_ingot", ""
            }, new ItemStack(MRRegistries.WEDDING_RING_IRON), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Gold Wedding Ring", new String[] {
                "", "gold_ingot", "", "gold_ingot", "", "gold_ingot", "", "gold_ingot", ""
            }, new ItemStack(MRRegistries.WEDDING_RING_GOLD), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Diamond Wedding Ring", new String[] {
                "", "diamond", "", "diamond", "gold_ingot", "diamond", "", "diamond", ""
            }, new ItemStack(MRRegistries.WEDDING_RING_DIAMOND), mouseX, mouseY);
        } else if (page == 4) {
            drawCraftingGrid(graphics, lx, top + 52, "Divorce Scroll (Shapeless)", new String[] {
                "paper", "ink_sac", "feather", "", "", "", "", "", ""
            }, new ItemStack(MRRegistries.DIVORCE_SCROLL), mouseX, mouseY);
            graphics.text(this.font, "Courtship Gifts:", rx, top + 48, 0xFF6E2F27, false);
            graphics.text(this.font, "Emerald +5 | Poppy +8", rx, top + 66, 0xFF2C261E, false);
            graphics.text(this.font, "Cake +15 | Book +20", rx, top + 80, 0xFF2C261E, false);
            graphics.text(this.font, "Netherite Scrap +30", rx, top + 94, 0xFF2C261E, false);
            graphics.text(this.font, "60 = Courting", rx, top + 114, 0xFF2C261E, false);
            graphics.text(this.font, "85 = Proposal Ready", rx, top + 128, 0xFF2C261E, false);
        }
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
