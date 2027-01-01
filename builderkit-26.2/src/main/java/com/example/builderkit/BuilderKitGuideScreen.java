package com.example.builderkit;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class BuilderKitGuideScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
    private static final int PAGE_COUNT = 6;
    private static final String[] TITLES = {
        "Contents",
        "Chalk & Poles",
        "Marker & Brush",
        "Wand & Tape",
        "Torch Launcher",
        "Commands & Tips"
    };

    private int page = 0;

    public BuilderKitGuideScreen() {
        super(Component.literal("Builder's Field Kit Guide"));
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

        graphics.fill(left - 2, top - 2, left + BOOK_W + 2, top + BOOK_H + 2, 0xFF1D4B59);
        graphics.fill(left, top, left + BOOK_W, top + BOOK_H, 0xFFF4F1EA);
        graphics.fill(left + BOOK_W / 2 - 1, top + 8, left + BOOK_W / 2 + 1, top + BOOK_H - 32, 0xFFD5CCBA);
        graphics.fill(left, top, left + BOOK_W, top + 4, 0xFF4CA8C2);

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF1D4B59, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        if (page == 0) {
            graphics.text(this.font, "Builder's Field Kit", left + 196, top + 44, 0xFF1D4B59, false);
            graphics.text(this.font, "7 visual crafting recipes", left + 196, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "with real item images.", left + 196, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "Hover any slot for the", left + 196, top + 100, 0xFF6B6052, false);
            graphics.text(this.font, "exact ingredient name.", left + 196, top + 114, 0xFF6B6052, false);
            graphics.text(this.font, "No villager job block.", left + 196, top + 142, 0xFF2B6F4B, false);
            graphics.text(this.font, "Pure player build tools!", left + 196, top + 156, 0xFF2C261E, false);
        } else if (page == 1) {
            graphics.text(this.font, "Chalk Stick (x4):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "", "calcite", "", "", "bone_meal", "", "", "", ""
            }, new ItemStack(ModBlocks.CHALK_STICK, 4), mouseX, mouseY);
            graphics.text(this.font, "Place glowing trail markers", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Lantern Pole (x2):", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "lantern", "", "", "iron_ingot", "", "", "iron_ingot", ""
            }, new ItemStack(ModBlocks.LANTERN_POLE_ITEM, 2), mouseX, mouseY);
            graphics.text(this.font, "Stack up to 8 blocks tall", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 2) {
            graphics.text(this.font, "Marker Post (x2):", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "oak_planks", "bone_meal", "oak_planks", "", "stick", "", "", "stick", ""
            }, new ItemStack(ModBlocks.MARKER_POST_ITEM, 2), mouseX, mouseY);
            graphics.text(this.font, "Right-click to cycle stencils", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Moss Brush:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "", "moss_block", "", "oak_planks", "", "stick", "", ""
            }, new ItemStack(ModBlocks.MOSS_BRUSH), mouseX, mouseY);
            graphics.text(this.font, "Modes: mossify/weather/scrub", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 3) {
            graphics.text(this.font, "Symmetry Wand:", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "", "", "amethyst_shard", "", "gold_ingot", "", "stick", "", ""
            }, new ItemStack(ModBlocks.SYMMETRY_WAND), mouseX, mouseY);
            graphics.text(this.font, "Mirror X/Z/XZ or circle guide", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Tape Measure:", left + 196, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 200, top + 54, new String[] {
                "", "gold_ingot", "", "gold_ingot", "string", "gold_ingot", "", "iron_ingot", ""
            }, new ItemStack(ModBlocks.TAPE_MEASURE), mouseX, mouseY);
            graphics.text(this.font, "Measures up to 64 blocks", left + 196, top + 122, 0xFF6B6052, false);
        } else if (page == 4) {
            graphics.text(this.font, "Torch Launcher:", left + 18, top + 38, 0xFF2C261E, false);
            drawCraftingGrid(graphics, left + 22, top + 54, new String[] {
                "iron_ingot", "flint", "torch", "", "stick", "stick", "", "", ""
            }, new ItemStack(ModBlocks.TORCH_LAUNCHER), mouseX, mouseY);
            graphics.text(this.font, "Hover slots for names", left + 18, top + 122, 0xFF6B6052, false);

            graphics.text(this.font, "Usage:", left + 196, top + 44, 0xFF1D4B59, false);
            graphics.text(this.font, "Fires torches up to 20m", left + 196, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "to light high ceilings,", left + 196, top + 76, 0xFF2C261E, false);
            graphics.text(this.font, "caves, and tower tops.", left + 196, top + 90, 0xFF2C261E, false);
        } else if (page == 5) {
            graphics.text(this.font, "Commands:", left + 18, top + 42, 0xFF1D4B59, false);
            graphics.text(this.font, "/builderkit status", left + 18, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "/builderkit symmetry <mode>", left + 18, top + 78, 0xFF2C261E, false);
            graphics.text(this.font, "/builderkit brush <mode>", left + 18, top + 96, 0xFF2C261E, false);
            graphics.text(this.font, "/builderkit guide", left + 18, top + 114, 0xFF2C261E, false);

            graphics.text(this.font, "Symmetry Modes:", left + 196, top + 42, 0xFF1D4B59, false);
            graphics.text(this.font, "off, mirror_x, mirror_z,", left + 196, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "mirror_xz, circle", left + 196, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "Brush: mossify/weather/scrub", left + 196, top + 98, 0xFF2C261E, false);
        }
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
