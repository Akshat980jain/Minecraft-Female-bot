package com.example.grandarchitect;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.util.FormattedCharSequence;
import net.minecraft.world.entity.player.Inventory;
import java.util.ArrayList;
import java.util.List;

public final class ArchitectCommandScreen extends AbstractContainerScreen<ArchitectCommandScreenHandler> {
    public record PlanEntry(String id, String name, String category, String dims, int blocks) {}

    private static final String[] DIRS = { "N", "E", "S", "W" };
    private static final int VISIBLE_PLANS = 4;

    private int activeTab = 0;
    private String selectedBlueprintId = "grandarchitect:stone_keep";
    private int dirIndex = 0;
    private int listScroll = 0;
    private EditBox xBox, yBox, zBox;
    private boolean initializedFromSnapshot = false;

    public ArchitectCommandScreen(ArchitectCommandScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, Component.empty(), 264, 234);
    }

    private List<PlanEntry> resolvePlans() {
        List<PlanEntry> plans = new ArrayList<>();
        String raw = this.menu.snapshot.availablePlans();
        if (raw != null && !raw.isBlank()) {
            for (String line : raw.split("\n")) {
                String[] parts = line.split("\\|");
                if (parts.length >= 5) {
                    plans.add(new PlanEntry(parts[0], parts[1], parts[2], parts[3], parseIntSafe(parts[4], 0)));
                }
            }
        }
        if (plans.isEmpty()) {
            for (MonumentBlueprint bp : MonumentCatalog.all()) {
                plans.add(new PlanEntry(bp.id, bp.name, bp.category, bp.width + "x" + bp.length + "x" + bp.height, bp.totalBlocks()));
            }
        }
        return plans;
    }

    public void applySync(ModScreenHandlers.ArchitectOpenPayload payload) {
        String prevPlans = this.menu.snapshot.availablePlans();
        String prevSelected = this.selectedBlueprintId;
        String prevDir = DIRS[this.dirIndex];
        this.menu.snapshot = payload;
        this.selectedBlueprintId = payload.blueprintId();
        for (int i = 0; i < DIRS.length; i++) {
            if (DIRS[i].equals(payload.facing())) {
                this.dirIndex = i;
                break;
            }
        }
        boolean editingCoords = (xBox != null && xBox.isFocused())
            || (yBox != null && yBox.isFocused())
            || (zBox != null && zBox.isFocused());
        if (xBox != null && !xBox.isFocused()) xBox.setValue(String.valueOf(payload.originX()));
        if (yBox != null && !yBox.isFocused()) yBox.setValue(String.valueOf(payload.originY()));
        if (zBox != null && !zBox.isFocused()) zBox.setValue(String.valueOf(payload.originZ()));
        boolean uiNeedsRebuild = !payload.availablePlans().equals(prevPlans)
            || !this.selectedBlueprintId.equals(prevSelected)
            || !DIRS[this.dirIndex].equals(prevDir);
        if (activeTab == 0 && uiNeedsRebuild && !editingCoords) {
            this.rebuildWidgets();
        }
    }

    @Override
    protected void init() {
        super.init();
        this.titleLabelY = -9999;
        this.inventoryLabelY = -9999;

        ModScreenHandlers.ArchitectOpenPayload s = this.menu.snapshot;
        if (!initializedFromSnapshot) {
            selectedBlueprintId = s.blueprintId();
            for (int i = 0; i < DIRS.length; i++) {
                if (DIRS[i].equals(s.facing())) {
                    dirIndex = i;
                    break;
                }
            }
            initializedFromSnapshot = true;
        }

        int x = this.leftPos;
        int y = this.topPos;

        // Top tab bar (Projects, Phases, Crew, Codex)
        String[] tabs = { "Projects", "Phases", "Crew", "Codex" };
        for (int i = 0; i < tabs.length; i++) {
            final int tabIdx = i;
            String label = (i == activeTab) ? "[" + tabs[i] + "]" : tabs[i];
            this.addRenderableWidget(Button.builder(Component.literal(label), b -> {
                if (tabIdx == 3 && this.minecraft != null) {
                    this.minecraft.gui.setScreen(new ArchitectCodexScreen());
                    return;
                }
                activeTab = tabIdx;
                this.rebuildWidgets();
            }).bounds(x + 8 + i * 63, y + 24, 59, 16).build());
        }

        String oldX = xBox != null ? xBox.getValue() : String.valueOf(s.originX());
        String oldY = yBox != null ? yBox.getValue() : String.valueOf(s.originY());
        String oldZ = zBox != null ? zBox.getValue() : String.valueOf(s.originZ());

        xBox = new EditBox(this.font, x + 20, y + 134, 46, 16, Component.literal("X"));
        yBox = new EditBox(this.font, x + 80, y + 134, 34, 16, Component.literal("Y"));
        zBox = new EditBox(this.font, x + 128, y + 134, 46, 16, Component.literal("Z"));
        xBox.setMaxLength(8);
        yBox.setMaxLength(8);
        zBox.setMaxLength(8);
        xBox.setValue(oldX);
        yBox.setValue(oldY);
        zBox.setValue(oldZ);

        if (activeTab == 0) {
            List<PlanEntry> plans = resolvePlans();
            int maxScroll = Math.max(0, plans.size() - VISIBLE_PLANS);
            if (listScroll > maxScroll) listScroll = maxScroll;
            if (listScroll < 0) listScroll = 0;

            Button upBtn = this.addRenderableWidget(Button.builder(Component.literal("^"), b -> {
                if (listScroll > 0) {
                    listScroll--;
                    this.rebuildWidgets();
                }
            }).bounds(x + 220, y + 44, 16, 14).build());
            upBtn.active = listScroll > 0;

            Button downBtn = this.addRenderableWidget(Button.builder(Component.literal("v"), b -> {
                if (listScroll < maxScroll) {
                    listScroll++;
                    this.rebuildWidgets();
                }
            }).bounds(x + 238, y + 44, 16, 14).build());
            downBtn.active = listScroll < maxScroll;

            for (int row = 0; row < VISIBLE_PLANS; row++) {
                int idx = listScroll + row;
                if (idx >= plans.size()) break;
                PlanEntry entry = plans.get(idx);
                boolean isSelected = entry.id().equals(selectedBlueprintId);
                String cat = capitalize(entry.category());
                String rowText = (isSelected ? "> " : "  ") + entry.name() + " [" + cat + " " + entry.dims() + "]";
                String trimmed = this.font.plainSubstrByWidth(rowText, 236);
                this.addRenderableWidget(Button.builder(Component.literal(trimmed), b -> {
                    selectedBlueprintId = entry.id();
                    send("select_plan");
                    this.rebuildWidgets();
                }).bounds(x + 8, y + 60 + row * 18, 248, 16).build());
            }

            this.addRenderableWidget(xBox);
            this.addRenderableWidget(yBox);
            this.addRenderableWidget(zBox);

            this.addRenderableWidget(Button.builder(Component.literal("Here"), b -> {
                if (this.minecraft != null && this.minecraft.player != null) {
                    BlockPos p = this.minecraft.player.blockPosition();
                    xBox.setValue(String.valueOf(p.getX()));
                    yBox.setValue(String.valueOf(p.getY()));
                    zBox.setValue(String.valueOf(p.getZ()));
                    send("select_plan");
                }
            }).bounds(x + 178, y + 134, 34, 16).build());

            this.addRenderableWidget(Button.builder(Component.literal("Dir: " + DIRS[dirIndex]), b -> {
                dirIndex = (dirIndex + 1) % DIRS.length;
                b.setMessage(Component.literal("Dir: " + DIRS[dirIndex]));
                send("select_plan");
            }).bounds(x + 215, y + 134, 41, 16).build());

            this.addRenderableWidget(Button.builder(Component.literal("Preview"), b -> send("check_site")).bounds(x + 8, y + 156, 48, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Prep Site"), b -> send("prep_site")).bounds(x + 59, y + 156, 54, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Build"), b -> send("start_phase")).bounds(x + 116, y + 156, 42, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Shop List"), b -> send("shopping")).bounds(x + 161, y + 156, 54, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Reload"), b -> send("reload_custom")).bounds(x + 218, y + 156, 38, 18).build());
        } else if (activeTab == 1) {
            this.addRenderableWidget(Button.builder(Component.literal("Scan Chests"), b -> send("scan_chests")).bounds(x + 8, y + 156, 80, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Start Phase"), b -> send("start_phase")).bounds(x + 92, y + 156, 80, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Repair"), b -> send("repair")).bounds(x + 176, y + 156, 80, 18).build());

            this.addRenderableWidget(Button.builder(Component.literal("Pause"), b -> send("pause")).bounds(x + 8, y + 178, 80, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Resume"), b -> send("resume")).bounds(x + 92, y + 178, 80, 18).build());
            this.addRenderableWidget(Button.builder(Component.literal("Reset Plan"), b -> send("cancel")).bounds(x + 176, y + 178, 80, 18).build());
        } else if (activeTab == 2) {
            this.addRenderableWidget(Button.builder(Component.literal("Recruit Mason"), b -> send("recruit")).bounds(x + 8, y + 156, 120, 20).build());
            this.addRenderableWidget(Button.builder(Component.literal("Dismiss Crew"), b -> send("dismiss")).bounds(x + 136, y + 156, 120, 20).build());
        }
    }

    private void send(String action) {
        int ox = parseIntSafe(xBox != null ? xBox.getValue() : null, this.menu.snapshot.originX());
        int oy = parseIntSafe(yBox != null ? yBox.getValue() : null, this.menu.snapshot.originY());
        int oz = parseIntSafe(zBox != null ? zBox.getValue() : null, this.menu.snapshot.originZ());
        ClientPlayNetworking.send(new ModPayloads.ArchitectActionC2S(
            this.menu.tablePos,
            action,
            selectedBlueprintId,
            ox, oy, oz,
            DIRS[dirIndex]
        ));
    }

    private static int parseIntSafe(String raw, int fallback) {
        if (raw == null) return fallback;
        try { return Integer.parseInt(raw.trim()); } catch (NumberFormatException ignored) { return fallback; }
    }

    private static String capitalize(String s) {
        if (s == null || s.isEmpty()) return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.ArchitectOpenPayload s = this.menu.snapshot;

        // Draftsman's Parchment & Brass Frame
        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 20, 0xFF1F3F5B);
        graphics.fill(x, y + 20, x + this.imageWidth, y + 22, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, "Grand Architect Table", x + 8, y + 6, 0xFFF4F1EA, false);
        int statusW = this.font.width(s.status());
        int statusCol = "BUILDING".equals(s.status()) ? 0xFF86EFAC
            : "WAITING_MATERIALS".equals(s.status()) ? 0xFFFCA5A5
            : "COMPLETE".equals(s.status()) ? 0xFFA7F3D0
            : 0xFFDFB252;
        graphics.text(this.font, s.status(), x + this.imageWidth - statusW - 8, y + 6, statusCol, false);

        List<PlanEntry> plans = resolvePlans();
        PlanEntry activePlan = plans.stream()
            .filter(p -> p.id().equals(selectedBlueprintId))
            .findFirst()
            .orElse(plans.isEmpty() ? null : plans.getFirst());

        if (activeTab == 0) {
            String pickerHeader = "Select Building (" + (listScroll + 1) + "-" + Math.min(plans.size(), listScroll + VISIBLE_PLANS) + " of " + plans.size() + "):";
            graphics.text(this.font, pickerHeader, x + 8, y + 47, 0xFF1F3F5B, false);

            // Highlight selected row border
            for (int row = 0; row < VISIBLE_PLANS; row++) {
                int idx = listScroll + row;
                if (idx >= plans.size()) break;
                if (plans.get(idx).id().equals(selectedBlueprintId)) {
                    graphics.outline(x + 7, y + 59 + row * 18, 250, 18, 0xFFDFB252);
                }
            }

            graphics.text(this.font, "X", x + 10, y + 138, 0xFF1F3F5B, false);
            graphics.text(this.font, "Y", x + 70, y + 138, 0xFF1F3F5B, false);
            graphics.text(this.font, "Z", x + 118, y + 138, 0xFF1F3F5B, false);

            // Status footer box
            graphics.fill(x + 8, y + 180, x + this.imageWidth - 8, y + this.imageHeight - 8, 0xFFEAE3D5);
            graphics.outline(x + 8, y + 180, this.imageWidth - 16, this.imageHeight - 188, 0xFFC5BAA6);

            String selLine = activePlan == null
                ? "Plan: " + selectedBlueprintId
                : "Selected: " + activePlan.name() + " (" + activePlan.blocks() + " blocks)";
            graphics.text(this.font, this.font.plainSubstrByWidth(selLine, this.imageWidth - 28), x + 14, y + 186, 0xFF1F3F5B, false);
            graphics.text(this.font, "Depots Linked: " + s.linkedDepots() + "  |  Readiness: " + s.readyPct() + "%", x + 14, y + 200, 0xFF2C261E, false);
            graphics.text(this.font, "Crew: " + s.crewCount() + "/" + GrandArchitectMod.MAX_CREW_SIZE + "  |  Phase " + (s.phaseIndex() + 1) + "/4 (" + s.phasePlaced() + "/" + s.phaseTotal() + ")", x + 14, y + 214, 0xFF1F3F5B, false);
        } else if (activeTab == 1) {
            String planTitle = activePlan != null ? activePlan.name() : s.blueprintId();
            graphics.text(this.font, this.font.plainSubstrByWidth("Project: " + planTitle, this.imageWidth - 16), x + 8, y + 48, 0xFF1F3F5B, false);
            graphics.text(this.font, "Phase " + (s.phaseIndex() + 1) + "/4 Progress: " + s.phasePlaced() + " / " + s.phaseTotal(), x + 8, y + 64, 0xFF2C261E, false);

            int barW = this.imageWidth - 16;
            int fillW = s.phaseTotal() == 0 ? barW : Math.min(barW, Math.round(barW * (s.phasePlaced() / (float) s.phaseTotal())));
            graphics.fill(x + 8, y + 78, x + 8 + barW, y + 88, 0xFFC8C2B6);
            graphics.fill(x + 8, y + 78, x + 8 + fillW, y + 88, 0xFF2B6F4B);

            graphics.text(this.font, "Supply Depot Readiness: " + s.readyPct() + "% (" + s.linkedDepots() + " containers)", x + 8, y + 96, 0xFF2C261E, false);

            graphics.fill(x + 8, y + 110, x + this.imageWidth - 8, y + 150, 0xFFEAE3D5);
            graphics.outline(x + 8, y + 110, this.imageWidth - 16, 40, 0xFFC5BAA6);
            int missColor = s.readyPct() == 100 ? 0xFF2B6F4B : 0xFFB23A2A;
            List<FormattedCharSequence> lines = this.font.split(Component.literal("Supplies: " + s.missingSummary()), this.imageWidth - 28);
            for (int li = 0; li < Math.min(3, lines.size()); li++) {
                graphics.text(this.font, lines.get(li), x + 14, y + 115 + li * 11, missColor, false);
            }
        } else if (activeTab == 2) {
            graphics.text(this.font, "Assigned Masons: " + s.crewCount() + " / " + GrandArchitectMod.MAX_CREW_SIZE, x + 8, y + 52, 0xFF1F3F5B, false);
            graphics.text(this.font, "Masons pickaxe & walk across 4 build sectors", x + 8, y + 72, 0xFF2C261E, false);
            graphics.text(this.font, "Grand Architect supervises with Blueprint Scroll", x + 8, y + 88, 0xFF2C261E, false);
            graphics.text(this.font, "Right-click any Mason to inspect, pause, or return.", x + 8, y + 108, 0xFF5E5649, false);
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
