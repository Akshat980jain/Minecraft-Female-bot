package com.example.villageworld;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class WorldGuideScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
    private static final int PAGE_COUNT = 6;
    private static final String[] TITLES = {
        "Contents",
        "Job & Road Blocks",
        "Storm & Signposts",
        "Feed Trough",
        "Barnkeeper Job",
        "Commands & Tips"
    };

    private int page = 0;

    public WorldGuideScreen() {
        super(Component.literal("Village World Guide"));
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
            if (stack.getCount() > 1) {
                g.text(this.font, String.valueOf(stack.getCount()), sx + 11, sy + 9, 0xFFFFFFFF, true);
            }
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
                this.addRenderableWidget(Button.builder(Component.literal((i + 1) + ". " + TITLES[i]), b -> {
                    page = target;
                    this.rebuildWidgets();
                }).bounds(left + 20, top + 40 + (i - 1) * 26, 152, 22).build());
            }
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF2E4D2F);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFF5F1E6);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFF5FA35C);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF2E4D2F, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        if (page == 0) {
            graphics.text(this.font, "Living World & Weather", left + 196, top + 44, 0xFF2E4D2F, false);
            graphics.text(this.font, "5 visual crafting recipes", left + 196, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "with real item images.", left + 196, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "Hover any slot for the", left + 196, top + 100, 0xFF6B6052, false);
            graphics.text(this.font, "exact ingredient name.", left + 196, top + 114, 0xFF6B6052, false);
            graphics.text(this.font, "Job: Barnkeeper", left + 196, top + 142, 0xFF2B6F4B, false);
            graphics.text(this.font, "Block: Feed Trough", left + 196, top + 156, 0xFF2C261E, false);
        } else if (page == 1) {
            graphics.text(this.font, "Surveyor's Post (Roads):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "", "compass", "", "", "oak_planks", "", "", "cobblestone", ""
            }, new ItemStack(ModBlocks.SURVEYORS_POST_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Upgrades nearby dirt roads", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Road Lantern (Dusk Light):", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "iron_nugget", "", "", "lantern", "", "", "oak_fence", ""
            }, new ItemStack(ModBlocks.ROAD_LANTERN_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Glows 15 at dusk & night", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 2) {
            graphics.text(this.font, "Storm Umbrella:", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "red_wool", "red_wool", "red_wool", "", "stick", "", "", "stick", ""
            }, new ItemStack(ModBlocks.UMBRELLA), mouseX, mouseY);
            graphics.text(this.font, "Shields from rain & storms", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Directional Signpost:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "oak_sign", "stick", "", "", "stick", "", "", "stick", ""
            }, new ItemStack(ModBlocks.DIRECTIONAL_SIGNPOST_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Marks village crossroads", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 3) {
            graphics.text(this.font, "Feed Trough (Barnkeeper):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "oak_planks", "wheat", "oak_planks", "oak_planks", "oak_planks", "oak_planks", "", "", ""
            }, new ItemStack(ModBlocks.FEED_TROUGH_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Hover slots for names", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "How It Works:", left + 196, top + 44, 0xFF2E4D2F, false);
            graphics.text(this.font, "Place on flat ground.", left + 196, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "Attract & herd nearby", left + 196, top + 78, 0xFF2C261E, false);
            graphics.text(this.font, "farm animals toward your", left + 196, top + 92, 0xFF2C261E, false);
            graphics.text(this.font, "village barns and pens.", left + 196, top + 106, 0xFF2C261E, false);
        } else if (page == 4) {
            graphics.text(this.font, "Claiming Barnkeeper Job", left + 18, top + 42, 0xFF2E4D2F, false);
            graphics.text(this.font, "1. Craft a Feed Trough.", left + 18, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "2. Place near an adult", left + 18, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "   unemployed villager.", left + 18, top + 90, 0xFF2C261E, false);
            graphics.text(this.font, "3. Wait for green sparkles", left + 18, top + 106, 0xFF2C261E, false);
            graphics.text(this.font, "   and work hours (2000+).", left + 18, top + 120, 0xFF2C261E, false);

            graphics.text(this.font, "Right-Click Panel:", left + 196, top + 42, 0xFF2E4D2F, false);
            graphics.text(this.font, "• Herd nearby animals", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "• Adjust herd radius", left + 196, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "• Toggle named pets", left + 196, top + 92, 0xFF2C261E, false);
            graphics.text(this.font, "• Trigger road survey", left + 196, top + 108, 0xFF2C261E, false);
        } else if (page == 5) {
            graphics.text(this.font, "Commands:", left + 18, top + 42, 0xFF2E4D2F, false);
            graphics.text(this.font, "/villageworld roads upgrade", left + 18, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "/villageworld barnkeeper herd", left + 18, top + 78, 0xFF2C261E, false);
            graphics.text(this.font, "/villageworld weather status", left + 18, top + 96, 0xFF2C261E, false);
            graphics.text(this.font, "/villageworld guide", left + 18, top + 114, 0xFF2C261E, false);

            graphics.text(this.font, "Storm & Dusk Life:", left + 196, top + 42, 0xFF2E4D2F, false);
            graphics.text(this.font, "Villagers open umbrellas", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "automatically in rain and", left + 196, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "light roads at dusk.", left + 196, top + 88, 0xFF2C261E, false);
        }
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
