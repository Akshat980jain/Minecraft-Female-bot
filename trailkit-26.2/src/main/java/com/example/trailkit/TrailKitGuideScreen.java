package com.example.trailkit;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class TrailKitGuideScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
    private static final int PAGE_COUNT = 6;
    private static final String[] TITLES = {
        "Contents",
        "Lectern & Rake",
        "Blanket & Satchel",
        "Roast & Thermos",
        "Saw & Toolbelt",
        "Commands & Tips"
    };

    private int page = 0;

    public TrailKitGuideScreen() {
        super(Component.literal("Trail & Camp Kit Guide"));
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

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF4A3B22);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFF5F1E6);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFF8AA84F);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF4A3B22, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        if (page == 0) {
            graphics.text(this.font, "Trail & Camp Kit", left + 196, top + 44, 0xFF4A3B22, false);
            graphics.text(this.font, "8 visual crafting recipes", left + 196, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "with real item images.", left + 196, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "Hover any slot for the", left + 196, top + 100, 0xFF6B6052, false);
            graphics.text(this.font, "exact ingredient name.", left + 196, top + 114, 0xFF6B6052, false);
            graphics.text(this.font, "No villager job block.", left + 196, top + 142, 0xFF2B6F4B, false);
            graphics.text(this.font, "Camp, haul & harvest kit!", left + 196, top + 156, 0xFF2C261E, false);
        } else if (page == 1) {
            graphics.text(this.font, "Deposit Lectern:", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "oak_planks", "oak_planks", "oak_planks", "", "chest", "", "", "oak_slab", ""
            }, new ItemStack(ModBlocks.DEPOSIT_LECTERN_ITEM), mouseX, mouseY);
            graphics.text(this.font, "Quick-stashes into chests", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Leaf Rake:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "bamboo", "bamboo", "bamboo", "", "stick", "", "", "stick", ""
            }, new ItemStack(ModBlocks.LEAF_RAKE), mouseX, mouseY);
            graphics.text(this.font, "Sweeps canopies quickly", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 2) {
            graphics.text(this.font, "Picnic Blanket (x2):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "red_carpet", "white_carpet", "red_carpet", "white_carpet", "red_carpet", "white_carpet", "", "", ""
            }, new ItemStack(ModBlocks.PICNIC_BLANKET_ITEM, 2), mouseX, mouseY);
            graphics.text(this.font, "Regen II under starry sky", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Pocket Satchel:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "string", "leather", "string", "leather", "iron_ingot", "leather", "leather", "leather", "leather"
            }, new ItemStack(ModBlocks.POCKET_SATCHEL), mouseX, mouseY);
            graphics.text(this.font, "Toggle 6m item magnet ring", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 3) {
            graphics.text(this.font, "Roasting Stick (x4):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "", "", "sugar", "", "sweet_berries", "", "stick", "", ""
            }, new ItemStack(ModBlocks.ROASTING_STICK, 4), mouseX, mouseY);
            graphics.text(this.font, "Cozy campfire snack", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Thermos Flask:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "red_dye", "", "iron_ingot", "glass_bottle", "iron_ingot", "", "iron_ingot", ""
            }, new ItemStack(ModBlocks.THERMOS_FLASK), mouseX, mouseY);
            graphics.text(this.font, "Warm drink on long treks", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 4) {
            graphics.text(this.font, "Timber Saw:", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "iron_ingot", "iron_ingot", "stick", "", "iron_ingot", "stick", "", "", "oak_planks"
            }, new ItemStack(ModBlocks.TIMBER_SAW), mouseX, mouseY);
            graphics.text(this.font, "Fells trees (96 max) + replant", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Toolbelt:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "leather", "leather", "leather", "leather", "gold_ingot", "leather", "", "", ""
            }, new ItemStack(ModBlocks.TOOLBELT), mouseX, mouseY);
            graphics.text(this.font, "Auto-swaps at <= 5 durability", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 5) {
            graphics.text(this.font, "Commands:", left + 18, top + 42, 0xFF4A3B22, false);
            graphics.text(this.font, "/trailkit status", left + 18, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "/trailkit stash", left + 18, top + 78, 0xFF2C261E, false);
            graphics.text(this.font, "/trailkit magnet", left + 18, top + 96, 0xFF2C261E, false);
            graphics.text(this.font, "/trailkit guide", left + 18, top + 114, 0xFF2C261E, false);

            graphics.text(this.font, "Campfire Tip:", left + 196, top + 42, 0xFF4A3B22, false);
            graphics.text(this.font, "Rest on a Picnic Blanket", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "between 13000-23000 ticks", left + 196, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "for bonus Regeneration II.", left + 196, top + 88, 0xFF2C261E, false);
        }
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
