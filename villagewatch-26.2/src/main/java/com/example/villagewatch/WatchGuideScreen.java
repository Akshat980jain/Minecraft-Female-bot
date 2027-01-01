package com.example.villagewatch;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class WatchGuideScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
    private static final int PAGE_COUNT = 6;
    private static final String[] TITLES = {
        "Contents",
        "Guard & Hearth",
        "Boards & Horn",
        "Stew & Dummy",
        "Claiming Jobs",
        "Commands & Tips"
    };

    private int page = 0;

    public WatchGuideScreen() {
        super(Component.literal("Village Watch & Hearth Guide"));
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

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF6B241E);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFF5F1E6);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFFD47B3E);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF6B241E, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        if (page == 0) {
            graphics.text(this.font, "Village Watch & Hearth", left + 196, top + 44, 0xFF6B241E, false);
            graphics.text(this.font, "6 visual crafting recipes", left + 196, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "with real item images.", left + 196, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "Hover any slot for the", left + 196, top + 100, 0xFF6B6052, false);
            graphics.text(this.font, "exact ingredient name.", left + 196, top + 114, 0xFF6B6052, false);
            graphics.text(this.font, "Jobs: Watch Captain,", left + 196, top + 142, 0xFF8C3B2B, false);
            graphics.text(this.font, "Tavern Innkeeper", left + 196, top + 156, 0xFF8C3B2B, false);
        } else if (page == 1) {
            graphics.text(this.font, "Guard Post (Watch Captain):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "iron_ingot", "shield", "iron_ingot", "oak_planks", "lantern", "oak_planks", "cobblestone", "cobblestone", "cobblestone"
            }, new ItemStack(ModBlocks.GUARD_POST_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Light 12 patrol anchor", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Hearth Kettle (Innkeeper):", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "iron_ingot", "", "iron_ingot", "iron_ingot", "cauldron", "iron_ingot", "", "campfire", ""
            }, new ItemStack(ModBlocks.HEARTH_KETTLE_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Evening warmth & gatherings", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 2) {
            graphics.text(this.font, "Notice Board:", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "paper", "paper", "paper", "oak_planks", "", "oak_planks", "", "oak_planks", ""
            }, new ItemStack(ModBlocks.NOTICE_BOARD_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Right-click for village news", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Watch Horn:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "gold_ingot", "iron_ingot", "gold_ingot", "iron_ingot", "gold_ingot", "gold_ingot", "", ""
            }, new ItemStack(ModBlocks.WATCH_HORN), mouseX, mouseY);
            graphics.text(this.font, "Blow to rally nearby guards", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 3) {
            graphics.text(this.font, "Hearth Stew:", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "", "carrot", "", "brown_mushroom", "baked_potato", "brown_mushroom", "", "bowl", ""
            }, new ItemStack(ModBlocks.HEARTH_STEW), mouseX, mouseY);
            graphics.text(this.font, "Grants warming hearth buff", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Training Dummy:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "hay_block", "", "stick", "hay_block", "stick", "", "oak_planks", ""
            }, new ItemStack(ModBlocks.TRAINING_DUMMY_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Used by sparring guards", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 4) {
            graphics.text(this.font, "Watch Captain", left + 18, top + 42, 0xFF6B241E, false);
            graphics.text(this.font, "Job block: Guard Post", left + 18, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "Place near an unemployed", left + 18, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "adult villager. Right-click", left + 18, top + 88, 0xFF2C261E, false);
            graphics.text(this.font, "to rally, horn, set radius,", left + 18, top + 102, 0xFF2C261E, false);
            graphics.text(this.font, "or toggle dusk patrols.", left + 18, top + 116, 0xFF2C261E, false);

            graphics.text(this.font, "Tavern Innkeeper", left + 196, top + 42, 0xFF6B241E, false);
            graphics.text(this.font, "Job block: Hearth Kettle", left + 196, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "Right-click to serve stew", left + 196, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "warmth, adjust duration,", left + 196, top + 88, 0xFF2C261E, false);
            graphics.text(this.font, "or toggle evening tavern", left + 196, top + 102, 0xFF2C261E, false);
            graphics.text(this.font, "gatherings.", left + 196, top + 116, 0xFF2C261E, false);
        } else if (page == 5) {
            graphics.text(this.font, "Commands:", left + 18, top + 42, 0xFF6B241E, false);
            graphics.text(this.font, "/villagewatch status", left + 18, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "/villagewatch horn", left + 18, top + 78, 0xFF2C261E, false);
            graphics.text(this.font, "/villagewatch board", left + 18, top + 96, 0xFF2C261E, false);
            graphics.text(this.font, "/villagewatch guide", left + 18, top + 114, 0xFF2C261E, false);

            graphics.text(this.font, "Patrol Tip:", left + 196, top + 42, 0xFF6B241E, false);
            graphics.text(this.font, "Place Training Dummies", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "near your Guard Post for", left + 196, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "guards to spar by day.", left + 196, top + 88, 0xFF2C261E, false);
        }
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
