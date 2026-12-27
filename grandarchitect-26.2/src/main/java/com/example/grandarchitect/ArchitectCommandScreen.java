package com.example.grandarchitect;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;
import java.util.List;

public final class ArchitectCommandScreen extends AbstractContainerScreen<ArchitectCommandScreenHandler> {
    private static final String[] BLUEPRINT_IDS = {
        "grandarchitect:stone_keep",
        "grandarchitect:curtain_wall",
        "grandarchitect:gatehouse_bastion",
        "grandarchitect:grand_cathedral",
        "grandarchitect:guild_great_hall",
        "grandarchitect:royal_archive",
        "grandarchitect:arched_bridge",
        "grandarchitect:stone_aqueduct",
        "grandarchitect:coastal_lighthouse",
        "grandarchitect:market_plaza",
        "grandarchitect:walled_town_quarter"
    };
    private static final String[] BLUEPRINT_LABELS = {
        "Stone Keep (Castles)",
        "Curtain Wall (Castles)",
        "Gatehouse (Castles)",
        "Grand Cathedral",
        "Guild Great Hall",
        "Royal Archive Library",
        "Arched River Bridge",
        "Stone Aqueduct Span",
        "Coastal Lighthouse",
        "Grand Market Plaza",
        "Walled Town Quarter"
    };
    private static final String[] DIRS = { "N", "E", "S", "W" };

    private int activeTab = 0;
    private int bpIndex = 0;
    private int dirIndex = 0;
    private EditBox xBox, yBox, zBox;

    public ArchitectCommandScreen(ArchitectCommandScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 224, 178);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.ArchitectOpenPayload s = this.menu.snapshot;

        // Top tab bar
        String[] tabs = { "Projects", "Phases", "Crew", "Codex" };
        for (int i = 0; i < tabs.length; i++) {
            final int tabIdx = i;
            this.addRenderableWidget(Button.builder(Component.literal(tabs[i]), b -> {
                if (tabIdx == 3 && this.minecraft != null) {
                    this.minecraft.gui.setScreen(new ArchitectCodexScreen());
                    return;
                }
                activeTab = tabIdx;
                this.rebuildWidgets();
            }).bounds(x + 8 + i * 52, y + 20, 49, 16).build());
        }

        xBox = new EditBox(this.font, x + 20, y + 66, 46, 16, Component.literal("X"));
        yBox = new EditBox(this.font, x + 84, y + 66, 36, 16, Component.literal("Y"));
        zBox = new EditBox(this.font, x + 138, y + 66, 46, 16, Component.literal("Z"));
        xBox.setValue(String.valueOf(s.originX()));
        yBox.setValue(String.valueOf(s.originY()));
        zBox.setValue(String.valueOf(s.originZ()));

        if (activeTab == 0) {
            this.addRenderableWidget(Button.builder(Component.literal("Plan: " + BLUEPRINT_LABELS[bpIndex]), b -> {
                bpIndex = (bpIndex + 1) % BLUEPRINT_IDS.length;
                b.setMessage(Component.literal("Plan: " + BLUEPRINT_LABELS[bpIndex]));
            }).bounds(x + 8, y + 44, 152, 16).build());

            this.addRenderableWidget(Button.builder(Component.literal("Dir: " + DIRS[dirIndex]), b -> {
                dirIndex = (dirIndex + 1) % DIRS.length;
                b.setMessage(Component.literal("Dir: " + DIRS[dirIndex]));
            }).bounds(x + 164, y + 44, 52, 16).build());

            this.addRenderableWidget(xBox);
            this.addRenderableWidget(yBox);
            this.addRenderableWidget(zBox);

            this.addRenderableWidget(Button.builder(Component.literal("Pos"), b -> {
                if (this.minecraft != null && this.minecraft.player != null) {
                    BlockPos p = this.minecraft.player.blockPosition();
                    xBox.setValue(String.valueOf(p.getX()));
                    yBox.setValue(String.valueOf(p.getY()));
                    zBox.setValue(String.valueOf(p.getZ()));
                }
            }).bounds(x + 188, y + 66, 28, 16).build());

            this.addRenderableWidget(Button.builder(Component.literal("Check"), b -> send("check_site")).bounds(x + 8, y + 92, 42, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Prep"), b -> send("prep_site")).bounds(x + 53, y + 92, 38, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Start"), b -> send("start_phase")).bounds(x + 94, y + 92, 40, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Reload"), b -> send("reload_custom")).bounds(x + 137, y + 92, 42, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("List"), b -> send("shopping")).bounds(x + 182, y + 92, 34, 18).build());
        } else if (activeTab == 1) {
            this.addRenderableWidget(Button.builder(Component.literal("Scan"), b -> send("scan_chests")).bounds(x + 8, y + 118, 36, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Start"), b -> send("start_phase")).bounds(x + 46, y + 118, 36, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Pause"), b -> send("pause")).bounds(x + 84, y + 118, 34, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Resume"), b -> send("resume")).bounds(x + 120, y + 118, 38, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Repair"), b -> send("repair")).bounds(x + 160, y + 118, 32, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Reset"), b -> send("cancel")).bounds(x + 194, y + 118, 26, 18).build());
        } else if (activeTab == 2) {
            this.addRenderableWidget(Button.builder(Component.literal("Recruit Mason"), b -> send("recruit")).bounds(x + 8, y + 118, 100, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Dismiss Crew"), b -> send("dismiss")).bounds(x + 114, y + 118, 102, 18).build());
        }
    }

    private void send(String action) {
        int ox = parseIntSafe(xBox.getValue(), this.menu.snapshot.originX());
        int oy = parseIntSafe(yBox.getValue(), this.menu.snapshot.originY());
        int oz = parseIntSafe(zBox.getValue(), this.menu.snapshot.originZ());
        ClientPlayNetworking.send(new ModPayloads.ArchitectActionC2S(
            this.menu.tablePos,
            action,
            BLUEPRINT_IDS[bpIndex],
            ox, oy, oz,
            DIRS[dirIndex]
        ));
    }

    private static int parseIntSafe(String raw, int fallback) {
        try { return Integer.parseInt(raw.trim()); } catch (NumberFormatException ignored) { return fallback; }
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.ArchitectOpenPayload s = this.menu.snapshot;

        // Draftsman's Parchment & Brass Frame
        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 16, 0xFF1F3F5B);
        graphics.fill(x, y + 15, x + this.imageWidth, y + 17, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, "Grand Architect", x + 8, y + 4, 0xFFF4F1EA, false);
        graphics.text(this.font, s.status(), x + this.imageWidth - 68, y + 4, 0xFFDFB252, false);

        if (activeTab == 0) {
            graphics.text(this.font, "X", x + 10, y + 70, 0xFF1F3F5B, false);
            graphics.text(this.font, "Y", x + 74, y + 70, 0xFF1F3F5B, false);
            graphics.text(this.font, "Z", x + 128, y + 70, 0xFF1F3F5B, false);
            graphics.text(this.font, "Depots Linked: " + s.linkedDepots() + "  |  Ready: " + s.readyPct() + "%", x + 8, y + 124, 0xFF2C261E, false);
            graphics.text(this.font, "Crew: " + s.crewCount() + "/" + GrandArchitectMod.MAX_CREW_SIZE + "  |  Phase " + (s.phaseIndex() + 1) + "/4", x + 8, y + 140, 0xFF1F3F5B, false);
        } else if (activeTab == 1) {
            graphics.text(this.font, "Phase " + (s.phaseIndex() + 1) + " Progress: " + s.phasePlaced() + " / " + s.phaseTotal(), x + 8, y + 48, 0xFF1F3F5B, false);
            int barW = 206;
            int fillW = s.phaseTotal() == 0 ? barW : Math.min(barW, Math.round(barW * (s.phasePlaced() / (float) s.phaseTotal())));
            graphics.fill(x + 8, y + 62, x + 8 + barW, y + 72, 0xFFC8C2B6);
            graphics.fill(x + 8, y + 62, x + 8 + fillW, y + 72, 0xFF2B6F4B);

            graphics.text(this.font, "Supply Depot Readiness: " + s.readyPct() + "% (" + s.linkedDepots() + " chests)", x + 8, y + 82, 0xFF2C261E, false);
            graphics.text(this.font, "Missing: " + s.missingSummary(), x + 8, y + 96, s.readyPct() == 100 ? 0xFF2B6F4B : 0xFFB23A2A, false);
        } else if (activeTab == 2) {
            graphics.text(this.font, "Assigned Masons: " + s.crewCount() + " / " + GrandArchitectMod.MAX_CREW_SIZE, x + 8, y + 52, 0xFF1F3F5B, false);
            graphics.text(this.font, "Workers split automatically across 4 sectors", x + 8, y + 70, 0xFF2C261E, false);
            graphics.text(this.font, "Right-click any Mason to inspect or pause.", x + 8, y + 84, 0xFF5E5649, false);
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
