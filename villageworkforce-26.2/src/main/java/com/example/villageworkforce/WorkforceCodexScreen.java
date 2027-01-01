package com.example.villageworkforce;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class WorkforceCodexScreen extends Screen {
    private static final int BOOK_W = 368;
    private static final int BOOK_H = 226;
    private static final int PAGE_COUNT = 13;
    private static final String[] TITLES = {
        "Contents",
        "Quick Start & Codex",
        "Engineering Guild (5)",
        "Logistics Guild (5)",
        "Nature Guild (4)",
        "Defense & Lore (4)",
        "GUI & Worker Panels",
        "Commands & CI Build",
        "Recipes: Engineering 1",
        "Recipes: Eng & Logist",
        "Recipes: Logistics 2",
        "Recipes: Nature (4)",
        "Recipes: Defense (4)"
    };

    private int page = 0;

    public WorkforceCodexScreen() {
        super(Component.literal("Village Workforce Codex"));
    }

    private static ItemStack vanillaStack(String path) {
        if (path == null || path.isEmpty()) return ItemStack.EMPTY;
        return new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path)));
    }

    private static ItemStack workstationStack(String id) {
        var block = ModBlocks.workstation(id);
        return block != null ? new ItemStack(block) : ItemStack.EMPTY;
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
        g.text(this.font, title, x, y - 11, 0xFF1E3A5F, false);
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
                int col = (i - 1) / 6;
                int row = (i - 1) % 6;
                this.addRenderableWidget(Button.builder(Component.literal((i + 1) + ". " + TITLES[i]), b -> {
                    page = target;
                    this.rebuildWidgets();
                }).bounds(left + 18 + col * 172, top + 36 + row * 24, 160, 20).build());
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

        graphics.text(this.font, (page + 1) + ". " + TITLES[page], left + 18, top + 14, 0xFF1E3A5F, false);
        graphics.text(this.font, "Page " + (page + 1) + "/" + PAGE_COUNT, left + BOOK_W - 68, top + 14, 0xFF8B7E68, false);

        int lx = left + 22;
        int rx = left + 198;

        if (page == 1) {
            drawCraftingGrid(graphics, lx, top + 52, "Workforce Codex:", new String[] {
                "", "emerald", "", "paper", "book", "compass", "", "gold_nugget", ""
            }, new ItemStack(ModBlocks.WORKFORCE_CODEX), mouseX, mouseY);
            graphics.text(this.font, "1. Craft job block.", rx, top + 42, 0xFF1E3A5F, false);
            graphics.text(this.font, "2. Place in village", rx, top + 58, 0xFF2C261E, false);
            graphics.text(this.font, "   (48-block POI scan).", rx, top + 70, 0xFF2C261E, false);
            graphics.text(this.font, "3. Unemployed adult", rx, top + 86, 0xFF2C261E, false);
            graphics.text(this.font, "   (non-nitwit) claims", rx, top + 98, 0xFF2C261E, false);
            graphics.text(this.font, "   it during daytime.", rx, top + 110, 0xFF2C261E, false);
            graphics.text(this.font, "4. Right-click block/NPC", rx, top + 128, 0xFF15803D, false);
            graphics.text(this.font, "   for live job GUI!", rx, top + 140, 0xFF15803D, false);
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
            graphics.text(this.font, "Workstation GUI:", lx, top + 44, 0xFF1E3A5F, false);
            graphics.text(this.font, "Adjust sliders, toggles,", lx, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "and selectors per job.", lx, top + 74, 0xFF2C261E, false);
            graphics.text(this.font, "Worker GUI:", rx, top + 44, 0xFF1E3A5F, false);
            graphics.text(this.font, "Right-click any villager", rx, top + 60, 0xFF2C261E, false);
            graphics.text(this.font, "to Pause or Return home.", rx, top + 74, 0xFF2C261E, false);
        } else if (page == 7) {
            graphics.text(this.font, "/workforce list", lx, top + 44, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce status", lx, top + 62, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce pauseall", lx, top + 80, 0xFF1E3A5F, false);
            graphics.text(this.font, "/workforce resumeall", lx, top + 98, 0xFF1E3A5F, false);
            graphics.text(this.font, "Visual 3x3 recipes for", rx, top + 46, 0xFF2C261E, false);
            graphics.text(this.font, "all 18 workstations are", rx, top + 62, 0xFF2C261E, false);
            graphics.text(this.font, "on Pages 9-13 ->", rx, top + 78, 0xFF15803D, false);
        } else if (page == 8) {
            drawCraftingGrid(graphics, lx, top + 48, "Quarry Bench", new String[] {
                "iron_ingot", "iron_pickaxe", "iron_ingot", "cobblestone", "torch", "cobblestone", "oak_planks", "cobblestone", "oak_planks"
            }, workstationStack("quarry_bench"), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Survey Desk", new String[] {
                "paper", "rail", "paper", "lantern", "compass", "lantern", "spruce_planks", "spruce_planks", "spruce_planks"
            }, workstationStack("survey_desk"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Grading Table", new String[] {
                "iron_shovel", "moss_block", "iron_shovel", "oak_planks", "crafting_table", "oak_planks", "dirt", "dirt", "dirt"
            }, workstationStack("grading_table"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 126, "Wiring Bench", new String[] {
                "redstone", "quartz", "redstone", "repeater", "comparator", "repeater", "iron_ingot", "iron_ingot", "iron_ingot"
            }, workstationStack("wiring_bench"), mouseX, mouseY);
        } else if (page == 9) {
            drawCraftingGrid(graphics, lx, top + 48, "Chopping Block", new String[] {
                "", "iron_axe", "", "oak_log", "oak_log", "oak_log", "oak_log", "oak_log", "oak_log"
            }, workstationStack("chopping_block"), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Ledger Chest", new String[] {
                "book", "paper", "book", "iron_nugget", "chest", "iron_nugget", "oak_planks", "oak_planks", "oak_planks"
            }, workstationStack("ledger_chest"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Drydock Table", new String[] {
                "compass", "oak_boat", "white_wool", "spruce_planks", "spruce_planks", "spruce_planks", "oak_log", "", "oak_log"
            }, workstationStack("drydock_table"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 126, "Brick Oven", new String[] {
                "bricks", "bricks", "bricks", "bricks", "furnace", "campfire", "bricks", "bricks", "bricks"
            }, workstationStack("brick_oven"), mouseX, mouseY);
        } else if (page == 10) {
            drawCraftingGrid(graphics, lx, top + 48, "Vault Counter", new String[] {
                "gold_ingot", "emerald", "gold_ingot", "iron_block", "chest", "iron_block", "deepslate_tiles", "deepslate_tiles", "deepslate_tiles"
            }, workstationStack("vault_counter"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Mail Rack", new String[] {
                "paper", "paper", "paper", "oak_planks", "blue_dye", "oak_planks", "oak_planks", "barrel", "oak_planks"
            }, workstationStack("mail_rack"), mouseX, mouseY);
            graphics.text(this.font, "Hover any slot for", lx, top + 132, 0xFF6B6052, false);
            graphics.text(this.font, "exact item names.", lx, top + 146, 0xFF6B6052, false);
        } else if (page == 11) {
            drawCraftingGrid(graphics, lx, top + 48, "Apiary Rack", new String[] {
                "honeycomb", "campfire", "honeycomb", "oak_planks", "glass_bottle", "oak_planks", "oak_planks", "shears", "oak_planks"
            }, workstationStack("apiary_rack"), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Tackle Bench", new String[] {
                "fishing_rod", "string", "fishing_rod", "cod", "barrel", "cod", "oak_planks", "oak_planks", "oak_planks"
            }, workstationStack("tackle_bench"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Drying Rack", new String[] {
                "poppy", "poppy", "poppy", "stick", "glass_bottle", "stick", "oak_planks", "sugar", "oak_planks"
            }, workstationStack("drying_rack"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 126, "Potting Bench", new String[] {
                "flower_pot", "bone_meal", "flower_pot", "dirt", "dirt", "dirt", "oak_planks", "oak_planks", "oak_planks"
            }, workstationStack("potting_bench"), mouseX, mouseY);
        } else if (page == 12) {
            drawCraftingGrid(graphics, lx, top + 48, "Ballista Anvil", new String[] {
                "arrow", "dispenser", "arrow", "iron_ingot", "crossbow", "iron_ingot", "polished_deepslate", "polished_deepslate", "polished_deepslate"
            }, workstationStack("ballista_anvil"), mouseX, mouseY);
            drawCraftingGrid(graphics, lx, top + 126, "Map Stand", new String[] {
                "compass", "map", "compass", "stick", "spyglass", "stick", "spruce_planks", "spruce_planks", "spruce_planks"
            }, workstationStack("map_stand"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 48, "Scriptorium Desk", new String[] {
                "ink_sac", "feather", "paper", "book", "lectern", "book", "dark_oak_planks", "dark_oak_planks", "dark_oak_planks"
            }, workstationStack("scriptorium_desk"), mouseX, mouseY);
            drawCraftingGrid(graphics, rx, top + 126, "Arcane Lectern", new String[] {
                "lapis_lazuli", "amethyst_shard", "lapis_lazuli", "book", "obsidian", "book", "deepslate_tiles", "deepslate_tiles", "deepslate_tiles"
            }, workstationStack("arcane_lectern"), mouseX, mouseY);
        }
    }

    private void drawGuildLines(GuiGraphicsExtractor g, int left, int top, String[] lines, String tip) {
        for (int i = 0; i < lines.length; i++) {
            g.text(this.font, lines[i], left + 20, top + 44 + i * 22, 0xFF2C261E, false);
        }
        String[] words = tip.split(" ");
        String line = "";
        int ly = top + 46;
        for (String w : words) {
            if ((line + w).length() > 24) {
                g.text(this.font, line.trim(), left + 198, ly, 0xFF1E3A5F, false);
                line = w + " ";
                ly += 14;
            } else {
                line += w + " ";
            }
        }
        if (!line.isEmpty()) g.text(this.font, line.trim(), left + 198, ly, 0xFF1E3A5F, false);
    }
}
