package com.example.villagecharter;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

public final class CharterScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;

    // Royal Charter & Parchment palette
    private static final int COL_COVER_BLUE = 0xFF1F3E64;
    private static final int COL_COVER_DARK = 0xFF142840;
    private static final int COL_GOLD = 0xFFE6B23D;
    private static final int COL_AMBER = 0xFFC78D24;
    private static final int COL_PARCHMENT_LEFT = 0xFFEFE6D2;
    private static final int COL_PARCHMENT_RIGHT = 0xFFFAF5E9;
    private static final int COL_SPINE = 0xFFB9A47D;
    private static final int COL_INK_TITLE = 0xFF1A3554;
    private static final int COL_INK_BODY = 0xFF383228;
    private static final int COL_ACCENT_SEAL = 0xFF9F2A2A;
    private static final int COL_RIBBON_GOLD = 0xFFF4BE2D;
    private static final int COL_LEATHER = 0xFF5D331B;

    private static final String[] PAGE_TITLES = {
        "00 Introduction",
        "01 Town Hall",
        "02 Homes & Keys",
        "03 Banners & Hall",
        "04 Festivals",
        "05 Tier Growth",
        "06 Door Claims",
        "07 Commands"
    };

    private int page = 0;

    public CharterScreen() {
        super(Component.literal("Village Charter Guide"));
    }

    @Override
    protected void init() {
        int left = (this.width - BOOK_W) / 2;
        int top = (this.height - BOOK_H) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("< Prev"), btn -> {
            if (page > 0) page--;
        }).bounds(left + 148, top + BOOK_H - 30, 58, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Close"), btn -> this.onClose())
            .bounds(left + 219, top + BOOK_H - 30, 56, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Next >"), btn -> {
            if (page < PAGE_TITLES.length - 1) page++;
        }).bounds(left + BOOK_W - 76, top + BOOK_H - 30, 58, 18).build());

        for (int i = 0; i < PAGE_TITLES.length; i++) {
            final int idx = i;
            this.addRenderableWidget(Button.builder(Component.literal(PAGE_TITLES[i]), btn -> page = idx)
                .bounds(left + 18, top + 34 + i * 20, 114, 18).build());
        }
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);

        int x = (this.width - BOOK_W) / 2;
        int y = (this.height - BOOK_H) / 2;

        // Outer royal blue board + dark border
        graphics.fill(x - 2, y - 2, x + BOOK_W + 2, y + BOOK_H + 2, COL_COVER_DARK);
        graphics.fill(x, y, x + BOOK_W, y + BOOK_H, COL_COVER_BLUE);

        // Gold L-corner brackets
        drawCornerBrackets(graphics, x, y, BOOK_W, BOOK_H);

        // Crimson & gold ribbon bookmark on bottom-left edge
        graphics.fill(x + 42, y + BOOK_H, x + 56, y + BOOK_H + 14, COL_ACCENT_SEAL);
        graphics.fill(x + 45, y + BOOK_H, x + 53, y + BOOK_H + 11, COL_RIBBON_GOLD);

        // Right leather clasp tab with wax seal
        graphics.fill(x + BOOK_W, y + BOOK_H / 2 - 20, x + BOOK_W + 8, y + BOOK_H / 2 + 20, COL_LEATHER);
        graphics.fill(x + BOOK_W + 2, y + BOOK_H / 2 - 6, x + BOOK_W + 6, y + BOOK_H / 2 + 6, COL_ACCENT_SEAL);

        // Gold inner trim & open parchment pages
        graphics.fill(x + 8, y + 8, x + BOOK_W - 8, y + BOOK_H - 8, COL_AMBER);
        graphics.fill(x + 11, y + 11, x + 138, y + BOOK_H - 11, COL_PARCHMENT_LEFT);
        graphics.fill(x + 138, y + 11, x + 140, y + BOOK_H - 11, COL_SPINE);
        graphics.fill(x + 140, y + 11, x + BOOK_W - 11, y + BOOK_H - 11, COL_PARCHMENT_RIGHT);

        // Left Contents heading
        graphics.text(this.font, "Charter Guide", x + 22, y + 19, COL_INK_TITLE, false);

        // Right Page Header & Body
        int rx = x + 150;
        int ry = y + 18;
        graphics.text(this.font, "PAGE " + (page + 1) + " / " + PAGE_TITLES.length, rx, ry, COL_ACCENT_SEAL, false);
        graphics.text(this.font, PAGE_TITLES[page], rx, ry + 11, COL_INK_TITLE, false);
        graphics.fill(rx, ry + 22, x + BOOK_W - 20, ry + 23, 0xFFD9C6A0);

        switch (page) {
            case 0 -> renderIntroPage(graphics, rx, ry + 30, mouseX, mouseY);
            case 1 -> renderTownHallRecipes(graphics, rx, ry + 29, mouseX, mouseY);
            case 2 -> renderHomeKeyRecipes(graphics, rx, ry + 29, mouseX, mouseY);
            case 3 -> renderBannerTableRecipes(graphics, rx, ry + 29, mouseX, mouseY);
            case 4 -> renderFestivalPage(graphics, rx, ry + 29, mouseX, mouseY);
            case 5 -> renderTierGrowthPage(graphics, rx, ry + 32);
            case 6 -> renderDoorClaimsPage(graphics, rx, ry + 32);
            case 7 -> renderCommandsPage(graphics, rx, ry + 32);
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
    }

    private void renderIntroPage(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        renderTextPage(graphics, rx, ry, new String[]{
            "Welcome to Village Charter & Life!",
            "Turn any settlement into a living",
            "town with borders, claimed homes,",
            "and festive market celebrations.",
            "",
            "Starter block — Charter Lectern:"
        });
        ItemStack[] lectern = {
            new ItemStack(Items.GOLD_INGOT), new ItemStack(Items.BOOK), new ItemStack(Items.GOLD_INGOT),
            ItemStack.EMPTY, new ItemStack(Items.LECTERN), ItemStack.EMPTY,
            new ItemStack(Items.DARK_OAK_PLANKS), new ItemStack(Items.DARK_OAK_PLANKS), new ItemStack(Items.DARK_OAK_PLANKS)
        };
        drawCraftingGrid(graphics, rx, ry + 75, lectern, new ItemStack(ModBlocks.CHARTER_LECTERN_ITEM), mouseX, mouseY);
    }

    private void renderTownHallRecipes(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        graphics.text(this.font, "Charter Lectern (Town Hall)", rx, ry, COL_INK_TITLE, false);
        ItemStack[] lectern = {
            new ItemStack(Items.GOLD_INGOT), new ItemStack(Items.BOOK), new ItemStack(Items.GOLD_INGOT),
            ItemStack.EMPTY, new ItemStack(Items.LECTERN), ItemStack.EMPTY,
            new ItemStack(Items.DARK_OAK_PLANKS), new ItemStack(Items.DARK_OAK_PLANKS), new ItemStack(Items.DARK_OAK_PLANKS)
        };
        drawCraftingGrid(graphics, rx, ry + 11, lectern, new ItemStack(ModBlocks.CHARTER_LECTERN_ITEM), mouseX, mouseY);

        int y2 = ry + 72;
        graphics.text(this.font, "Charter Book (Replacement)", rx, y2, COL_INK_TITLE, false);
        ItemStack[] book = {
            ItemStack.EMPTY, new ItemStack(Items.GOLD_NUGGET), ItemStack.EMPTY,
            new ItemStack(Items.PAPER), new ItemStack(Items.BOOK), new ItemStack(Items.PAPER),
            ItemStack.EMPTY, new ItemStack(Items.GOLD_NUGGET), ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, y2 + 11, book, new ItemStack(ModBlocks.CHARTER_BOOK), mouseX, mouseY);
    }

    private void renderHomeKeyRecipes(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        graphics.text(this.font, "House Claim Key (Door Claims)", rx, ry, COL_INK_TITLE, false);
        ItemStack[] key = {
            new ItemStack(Items.GOLD_INGOT), ItemStack.EMPTY, ItemStack.EMPTY,
            new ItemStack(Items.GOLD_INGOT), new ItemStack(Items.IRON_NUGGET), ItemStack.EMPTY,
            ItemStack.EMPTY, ItemStack.EMPTY, ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, ry + 11, key, new ItemStack(ModBlocks.CLAIM_KEY), mouseX, mouseY);

        int y2 = ry + 72;
        graphics.text(this.font, "House Signpost (2x)", rx, y2, COL_INK_TITLE, false);
        ItemStack[] sign = {
            ItemStack.EMPTY, new ItemStack(Items.OAK_SIGN), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.STICK), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.STICK), ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, y2 + 11, sign, new ItemStack(ModBlocks.HOUSE_SIGNPOST_ITEM, 2), mouseX, mouseY);
    }

    private static ItemStack vanillaStack(String path) {
        return new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path)));
    }

    private void renderBannerTableRecipes(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        graphics.text(this.font, "Border Banner (2x)", rx, ry, COL_INK_TITLE, false);
        ItemStack[] banner = {
            vanillaStack("blue_wool"), vanillaStack("blue_wool"), ItemStack.EMPTY,
            vanillaStack("blue_wool"), vanillaStack("blue_wool"), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.STICK), ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, ry + 11, banner, new ItemStack(ModBlocks.BORDER_BANNER, 2), mouseX, mouseY);

        int y2 = ry + 72;
        graphics.text(this.font, "Oak Hall Table", rx, y2, COL_INK_TITLE, false);
        ItemStack[] table = {
            new ItemStack(Items.OAK_PLANKS), new ItemStack(Items.OAK_PLANKS), new ItemStack(Items.OAK_PLANKS),
            new ItemStack(Items.STICK), ItemStack.EMPTY, new ItemStack(Items.STICK),
            ItemStack.EMPTY, ItemStack.EMPTY, ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, y2 + 11, table, new ItemStack(ModBlocks.OAK_TABLE_ITEM), mouseX, mouseY);
    }

    private void renderFestivalPage(GuiGraphicsExtractor graphics, int rx, int ry, int mouseX, int mouseY) {
        graphics.text(this.font, "Festival Pole (2x)", rx, ry, COL_INK_TITLE, false);
        ItemStack[] pole = {
            ItemStack.EMPTY, vanillaStack("red_wool"), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.OAK_FENCE), ItemStack.EMPTY,
            ItemStack.EMPTY, new ItemStack(Items.OAK_FENCE), ItemStack.EMPTY
        };
        drawCraftingGrid(graphics, rx, ry + 11, pole, new ItemStack(ModBlocks.FESTIVAL_POLE_ITEM, 2), mouseX, mouseY);

        renderTextPage(graphics, rx, ry + 74, new String[]{
            "Right-click a Festival Pole anytime",
            "to ring the bell & launch fireworks.",
            "",
            "Auto festivals trigger every " + VillageCharterMod.FESTIVAL_INTERVAL_DAYS,
            "in-game days during morning hours."
        });
    }

    private void renderTierGrowthPage(GuiGraphicsExtractor graphics, int rx, int ry) {
        renderTextPage(graphics, rx, ry, new String[]{
            "Right-click your Charter Lectern to",
            "register Town Hall & view live stats:",
            "",
            "• Hamlet (base): " + VillageCharterMod.BASE_BORDER_RADIUS + "m border",
            "• Village (6+ pop & beds): +16m",
            "• Town (14+ pop & beds): +36m",
            "• City (26+ pop & beds): +64m",
            "",
            "Border cap: " + VillageCharterMod.MAX_BORDER_RADIUS + "m radius.",
            "Scans villagers in 48m & beds 24m."
        });
    }

    private void renderDoorClaimsPage(GuiGraphicsExtractor graphics, int rx, int ry) {
        renderTextPage(graphics, rx, ry, new String[]{
            "Claim family homes with a Claim Key:",
            "1. Hold the House Claim Key.",
            "2. Right-click any wooden DoorBlock.",
            "3. A household name is assigned!",
            "4. Right-click again to release.",
            "",
            "Happiness Formula:",
            "Base 45% +25% if beds >= pop,",
            "+4% per job, +3% per baby (max 100%)."
        });
    }

    private void renderCommandsPage(GuiGraphicsExtractor graphics, int rx, int ry) {
        renderTextPage(graphics, rx, ry, new String[]{
            "Commands:",
            "/villagecharter status",
            "  Live tier, pop, beds & happiness",
            "/villagecharter homes",
            "  Count claimed doors in dimension",
            "/villagecharter borders",
            "  Pulse territory border preview",
            "/villagecharter festival start",
            "  Trigger bell & festival fireworks",
            "",
            "Book granted on first Lectern use!"
        });
    }

    private void renderTextPage(GuiGraphicsExtractor graphics, int rx, int ry, String[] lines) {
        int lineY = ry;
        for (String line : lines) {
            graphics.text(this.font, line, rx, lineY, COL_INK_BODY, false);
            lineY += 12;
        }
    }

    private void drawCraftingGrid(GuiGraphicsExtractor graphics, int x, int y, ItemStack[] pattern, ItemStack output, int mouseX, int mouseY) {
        graphics.fill(x - 3, y - 3, x + 114, y + 57, 0xFFC6C6C6);
        for (int r = 0; r < 3; r++) {
            for (int c = 0; c < 3; c++) {
                drawSlot(graphics, x + c * 18, y + r * 18, pattern[r * 3 + c], mouseX, mouseY);
            }
        }
        graphics.text(this.font, "->", x + 62, y + 22, 0xFF505050, false);
        drawSlot(graphics, x + 84, y + 18, output, mouseX, mouseY);
    }

    private void drawSlot(GuiGraphicsExtractor graphics, int sx, int sy, ItemStack stack, int mouseX, int mouseY) {
        graphics.fill(sx, sy, sx + 18, sy + 18, 0xFF373737);
        graphics.fill(sx + 1, sy + 1, sx + 18, sy + 18, 0xFFFFFFFF);
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFF8B8B8B);
        if (!stack.isEmpty()) {
            graphics.item(stack, sx + 1, sy + 1);
            if (mouseX >= sx && mouseX <= sx + 18 && mouseY >= sy && mouseY <= sy + 18) {
                graphics.setTooltipForNextFrame(this.font, stack, mouseX, mouseY);
            }
        }
    }

    private void drawCornerBrackets(GuiGraphicsExtractor graphics, int x, int y, int w, int h) {
        int l = 16;
        int t = 4;
        graphics.fill(x, y, x + l, y + t, COL_GOLD);
        graphics.fill(x, y, x + t, y + l, COL_GOLD);
        graphics.fill(x + w - l, y, x + w, y + t, COL_GOLD);
        graphics.fill(x + w - t, y, x + w, y + l, COL_GOLD);
        graphics.fill(x, y + h - t, x + l, y + h, COL_GOLD);
        graphics.fill(x, y + h - l, x + t, y + h, COL_GOLD);
        graphics.fill(x + w - l, y + h - t, x + w, y + h, COL_GOLD);
        graphics.fill(x + w - t, y + h - l, x + w, y + h, COL_GOLD);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
