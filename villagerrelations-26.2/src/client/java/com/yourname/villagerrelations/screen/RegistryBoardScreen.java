package com.yourname.villagerrelations.screen;

import com.yourname.villagerrelations.VillagerRelationsClient;
import com.yourname.villagerrelations.data.RelationshipState;
import com.yourname.villagerrelations.network.VRPayloads;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

import java.util.Comparator;
import java.util.List;

/**
 * Interactive 5-tab Village Registry Board client GUI (Sec. 11 & Sec. 22.2).
 */
public class RegistryBoardScreen extends AbstractContainerScreen<RegistryBoardScreenHandler> {
    private static final int PANEL_WIDTH = 340;
    private static final int PANEL_HEIGHT = 224;
    private static final int VISIBLE_ROWS = 8;
    private static final String[] TABS = {"Directory", "Housing", "Standing", "Elections", "Help"};

    private int activeTab = 0;
    private int scrollOffset = 0;
    private List<VRPayloads.ResidentRow> residents = List.of();
    private List<VRPayloads.HomeRow> homes = List.of();
    private int votingTicksRemaining = 0;
    private int electionCooldown = 0;
    private String activeDecree = "";
    private String mayorName = "None";
    private String elderName = "None";

    public RegistryBoardScreen(RegistryBoardScreenHandler menu, Inventory inventory, Component title) {
        super(menu, inventory, title, PANEL_WIDTH, PANEL_HEIGHT);
        VRPayloads.RegistrySyncPayload cached = VillagerRelationsClient.getLastRegistrySync();
        if (cached != null && cached.boardPos().equals(menu.getBoardPos())) {
            applyFields(cached);
        }
    }

    private void applyFields(VRPayloads.RegistrySyncPayload payload) {
        this.residents = payload.residents();
        this.homes = payload.homes();
        this.votingTicksRemaining = payload.votingTicksRemaining();
        this.electionCooldown = payload.electionCooldown();
        this.activeDecree = payload.activeDecree();
        this.mayorName = payload.mayorName();
        this.elderName = payload.elderName();
        int maxScroll = getMaxScroll();
        if (scrollOffset > maxScroll) {
            scrollOffset = maxScroll;
        }
    }

    public void applySync(VRPayloads.RegistrySyncPayload payload) {
        if (!payload.boardPos().equals(this.menu.getBoardPos())) {
            return;
        }
        applyFields(payload);
        this.rebuildWidgets();
    }

    private int getTotalListItems() {
        return switch (activeTab) {
            case 0, 2 -> residents.size();
            case 1 -> homes.size();
            default -> 0;
        };
    }

    private int getMaxScroll() {
        return Math.max(0, getTotalListItems() - VISIBLE_ROWS);
    }

    @Override
    protected void init() {
        super.init();
        VillagerRelationsClient.setActiveRegistryScreen(this);

        int x = this.leftPos;
        int y = this.topPos;

        // 5 clickable tab buttons
        for (int i = 0; i < TABS.length; i++) {
            final int tabIdx = i;
            String label = (i == activeTab ? "[" + TABS[i] + "]" : TABS[i]);
            this.addRenderableWidget(Button.builder(Component.literal(label), b -> {
                this.activeTab = tabIdx;
                this.scrollOffset = 0;
                this.rebuildWidgets();
            }).bounds(x + 10 + i * 64, y + 24, 62, 18).build());
        }

        // Scroll buttons for list tabs
        if (activeTab == 0 || activeTab == 1 || activeTab == 2) {
            int maxScroll = getMaxScroll();
            Button upBtn = Button.builder(Component.literal("^"), b -> {
                if (scrollOffset > 0) {
                    scrollOffset--;
                    this.rebuildWidgets();
                }
            }).bounds(x + 310, y + 50, 20, 62).build();
            upBtn.active = scrollOffset > 0;
            this.addRenderableWidget(upBtn);

            Button downBtn = Button.builder(Component.literal("v"), b -> {
                if (scrollOffset < maxScroll) {
                    scrollOffset++;
                    this.rebuildWidgets();
                }
            }).bounds(x + 310, y + 118, 20, 62).build();
            downBtn.active = scrollOffset < maxScroll;
            this.addRenderableWidget(downBtn);
        }

        // Election tab action button
        if (activeTab == 3) {
            Button callBtn = Button.builder(Component.literal("Call Election"), b ->
                    ClientPlayNetworking.send(new VRPayloads.CallElectionPayload(this.menu.getBoardPos()))
            ).bounds(x + 16, y + 150, 130, 20).build();
            callBtn.active = votingTicksRemaining <= 0 && electionCooldown <= 0;
            this.addRenderableWidget(callBtn);
        }

        this.addRenderableWidget(Button.builder(Component.literal("Close"), b -> this.onClose())
                .bounds(x + PANEL_WIDTH - 78, y + PANEL_HEIGHT - 26, 68, 18).build());
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double scrollX, double scrollY) {
        int maxScroll = getMaxScroll();
        if (scrollY < 0 && scrollOffset < maxScroll) {
            scrollOffset++;
            this.rebuildWidgets();
            return true;
        }
        if (scrollY > 0 && scrollOffset > 0) {
            scrollOffset--;
            this.rebuildWidgets();
            return true;
        }
        return super.mouseScrolled(mouseX, mouseY, scrollX, scrollY);
    }

    @Override
    public void removed() {
        VillagerRelationsClient.setActiveRegistryScreen(null);
        super.removed();
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        graphics.fill(x, y, x + PANEL_WIDTH, y + PANEL_HEIGHT, 0xFFF8FAFC);
        graphics.outline(x, y, PANEL_WIDTH, PANEL_HEIGHT, 0xFFCBD5E1);
        graphics.fill(x, y, x + PANEL_WIDTH, y + 20, 0xFF14532D);
        graphics.fill(x + 10, y + 48, x + 306, y + 188, 0xFFE2E8F0);
        graphics.outline(x + 10, y + 48, 296, 140, 0xFFCBD5E1);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;

        graphics.text(this.font, "Village Registry Board", x + 12, y + 6, 0xFFFFFFFF, false);

        switch (activeTab) {
            case 0 -> drawDirectory(graphics, x + 16, y + 54);
            case 1 -> drawHousing(graphics, x + 16, y + 54);
            case 2 -> drawStanding(graphics, x + 16, y + 54);
            case 3 -> drawElections(graphics, x + 16, y + 56);
            case 4 -> drawHelp(graphics, x + 16, y + 56);
        }

        graphics.text(this.font, "Residents: " + residents.size() + " | Homes: " + homes.size(),
                x + 12, y + PANEL_HEIGHT - 20, 0xFF475569, false);
    }

    private void drawDirectory(GuiGraphicsExtractor g, int sx, int sy) {
        if (residents.isEmpty()) {
            g.text(this.font, "No villagers registered within 48 blocks.", sx, sy + 44, 0xFF475569, false);
            return;
        }
        g.text(this.font, "Name | Role | Status | Flags", sx, sy, 0xFF0F172A, false);
        for (int i = 0; i < VISIBLE_ROWS; i++) {
            int idx = scrollOffset + i;
            if (idx >= residents.size()) break;
            VRPayloads.ResidentRow r = residents.get(idx);
            RelationshipState st = RelationshipState.fromOrdinal(r.stateOrdinal());
            String flags = (r.isMayor() ? " [MAYOR]" : "") + (r.isElder() ? " [ELDER]" : "");
            String line = r.name() + " | " + r.profession() + " | " + st.getGlyph() + " " + st.name() + flags;
            g.text(this.font, line, sx, sy + 16 + i * 14, 0xFF1E293B, false);
        }
    }

    private void drawHousing(GuiGraphicsExtractor g, int sx, int sy) {
        if (homes.isEmpty()) {
            g.text(this.font, "No claimed family beds or double beds found.", sx, sy + 44, 0xFF475569, false);
            return;
        }
        g.text(this.font, "Home Owner | Position | Cradle | Occupants", sx, sy, 0xFF0F172A, false);
        for (int i = 0; i < VISIBLE_ROWS; i++) {
            int idx = scrollOffset + i;
            if (idx >= homes.size()) break;
            VRPayloads.HomeRow h = homes.get(idx);
            String posStr = h.bedPos().getX() + "," + h.bedPos().getY() + "," + h.bedPos().getZ();
            String cradleStr = h.hasCradle() ? "Cradle" : "No cradle";
            g.text(this.font, h.ownerLabel() + " | " + posStr + " | " + cradleStr + " (" + h.bedOccupants() + ")",
                    sx, sy + 16 + i * 14, 0xFF1E293B, false);
        }
    }

    private void drawStanding(GuiGraphicsExtractor g, int sx, int sy) {
        if (residents.isEmpty()) {
            g.text(this.font, "No standing records yet.", sx, sy + 44, 0xFF475569, false);
            return;
        }
        List<VRPayloads.ResidentRow> sorted = residents.stream()
                .sorted(Comparator.comparingInt(VRPayloads.ResidentRow::standingScore).reversed())
                .toList();
        g.text(this.font, "Rank | Resident | Score | Age (days)", sx, sy, 0xFF0F172A, false);
        for (int i = 0; i < VISIBLE_ROWS; i++) {
            int idx = scrollOffset + i;
            if (idx >= sorted.size()) break;
            VRPayloads.ResidentRow r = sorted.get(idx);
            String line = "#" + (idx + 1) + "  " + r.name() + " | " + r.standingScore() + " pts | " + r.ageDays() + "d";
            g.text(this.font, line, sx, sy + 16 + i * 14, 0xFF1E293B, false);
        }
    }

    private void drawElections(GuiGraphicsExtractor g, int sx, int sy) {
        g.text(this.font, "Mayor: " + mayorName, sx, sy, 0xFF0F172A, false);
        g.text(this.font, "Elder: " + elderName, sx, sy + 16, 0xFF0F172A, false);
        g.text(this.font, "Active Decree: " + (activeDecree.isEmpty() ? "None" : activeDecree), sx, sy + 32, 0xFF1E293B, false);
        g.text(this.font, "Voting Window: " + (votingTicksRemaining > 0 ? (votingTicksRemaining / 20) + "s left" : "Closed"),
                sx, sy + 52, votingTicksRemaining > 0 ? 0xFF15803D : 0xFF475569, false);
        g.text(this.font, "Cooldown: " + (electionCooldown > 0 ? (electionCooldown / 20) + "s remaining" : "Ready"),
                sx, sy + 68, electionCooldown > 0 ? 0xFFB45309 : 0xFF15803D, false);
    }

    private void drawHelp(GuiGraphicsExtractor g, int sx, int sy) {
        g.text(this.font, "Relationship Status Icon Key:", sx, sy, 0xFF0F172A, false);
        g.text(this.font, RelationshipState.COURTING.getGlyph() + " Courting   "
                + RelationshipState.ENGAGED.getGlyph() + " Engaged   "
                + RelationshipState.MARRIED.getGlyph() + " Married", sx, sy + 16, 0xFF1E293B, false);
        g.text(this.font, RelationshipState.WIDOWED.getGlyph() + " Widowed   "
                + RelationshipState.SINGLE.getGlyph() + " Single", sx, sy + 30, 0xFF1E293B, false);
        g.text(this.font, "1. Gift villagers items to raise affection.", sx, sy + 52, 0xFF334155, false);
        g.text(this.font, "2. Shift+Right-click to view affection & propose.", sx, sy + 66, 0xFF334155, false);
        g.text(this.font, "3. Use Altar Stand to schedule Officiant weddings.", sx, sy + 80, 0xFF334155, false);
        g.text(this.font, "4. Place Double Bed + Cradle for family homes.", sx, sy + 94, 0xFF334155, false);
        g.text(this.font, "5. Hold /vr help or read the Guide Book for details.", sx, sy + 108, 0xFF334155, false);
    }
}
