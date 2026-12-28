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

import java.util.List;

/**
 * Interactive 3-panel Officiant Ceremony client GUI (Sec. 4.3).
 */
public class OfficiantScreen extends AbstractContainerScreen<OfficiantScreenHandler> {
    private static final int PANEL_WIDTH = 280;
    private static final int PANEL_HEIGHT = 212;
    private static final int VISIBLE_ROWS = 4;
    private static final String[] SCHEDULE_SLOTS = {"Immediate", "Next Morning", "Next Festival"};
    private static final String[] RING_TIERS = {"Iron (+0)", "Gold (+2)", "Diamond (+5)"};

    private List<VRPayloads.CoupleRow> couples = List.of();
    private int selectedIndex = 0;
    private int scrollOffset = 0;
    private int scheduleSlot = 0;
    private int ringTier = 1;
    private boolean confirmDivorce = false;

    public OfficiantScreen(OfficiantScreenHandler menu, Inventory inventory, Component title) {
        super(menu, inventory, title, PANEL_WIDTH, PANEL_HEIGHT);
        VRPayloads.OfficiantSyncPayload cached = VillagerRelationsClient.getLastOfficiantSync();
        if (cached != null && cached.altarPos().equals(menu.getAltarPos())) {
            this.couples = cached.couples();
        }
    }

    public void applySync(VRPayloads.OfficiantSyncPayload payload) {
        if (!payload.altarPos().equals(this.menu.getAltarPos())) {
            return;
        }
        this.couples = payload.couples();
        if (selectedIndex >= couples.size()) {
            selectedIndex = Math.max(0, couples.size() - 1);
        }
        int maxScroll = Math.max(0, couples.size() - VISIBLE_ROWS);
        if (scrollOffset > maxScroll) {
            scrollOffset = maxScroll;
        }
        this.confirmDivorce = false;
        this.rebuildWidgets();
    }

    @Override
    protected void init() {
        super.init();
        VillagerRelationsClient.setActiveOfficiantScreen(this);

        int x = this.leftPos;
        int y = this.topPos;

        // Scrollable couple list rows
        int maxScroll = Math.max(0, couples.size() - VISIBLE_ROWS);
        for (int i = 0; i < VISIBLE_ROWS; i++) {
            int idx = scrollOffset + i;
            if (idx >= couples.size()) break;
            VRPayloads.CoupleRow row = couples.get(idx);
            RelationshipState state = RelationshipState.fromOrdinal(row.stateOrdinal());
            String prefix = (idx == selectedIndex ? "> " : "  ");
            String label = prefix + row.nameA() + " & " + row.nameB() + " (" + state.name() + " " + row.affection() + "%)";
            final int selectIdx = idx;
            this.addRenderableWidget(Button.builder(Component.literal(label), b -> {
                this.selectedIndex = selectIdx;
                this.confirmDivorce = false;
                this.rebuildWidgets();
            }).bounds(x + 12, y + 34 + i * 21, 232, 18).build());
        }

        // Scroll up / down buttons
        Button upBtn = Button.builder(Component.literal("^"), b -> {
            if (scrollOffset > 0) {
                scrollOffset--;
                this.rebuildWidgets();
            }
        }).bounds(x + 248, y + 34, 20, 38).build();
        upBtn.active = scrollOffset > 0;
        this.addRenderableWidget(upBtn);

        Button downBtn = Button.builder(Component.literal("v"), b -> {
            if (scrollOffset < maxScroll) {
                scrollOffset++;
                this.rebuildWidgets();
            }
        }).bounds(x + 248, y + 76, 20, 38).build();
        downBtn.active = scrollOffset < maxScroll;
        this.addRenderableWidget(downBtn);

        // Schedule & ring tier selectors
        this.addRenderableWidget(Button.builder(
                Component.literal("When: " + SCHEDULE_SLOTS[scheduleSlot]),
                b -> {
                    scheduleSlot = (scheduleSlot + 1) % SCHEDULE_SLOTS.length;
                    this.rebuildWidgets();
                }
        ).bounds(x + 12, y + 128, 124, 18).build());

        this.addRenderableWidget(Button.builder(
                Component.literal("Ring: " + RING_TIERS[ringTier]),
                b -> {
                    ringTier = (ringTier + 1) % RING_TIERS.length;
                    this.rebuildWidgets();
                }
        ).bounds(x + 144, y + 128, 124, 18).build());

        // Action buttons wired to serverbound VRPayloads
        VRPayloads.CoupleRow selected = (!couples.isEmpty() && selectedIndex < couples.size())
                ? couples.get(selectedIndex)
                : null;
        RelationshipState selState = selected != null
                ? RelationshipState.fromOrdinal(selected.stateOrdinal())
                : RelationshipState.SINGLE;

        Button proposeBtn = Button.builder(Component.literal("Propose"), b -> {
            if (selected != null) {
                ClientPlayNetworking.send(new VRPayloads.ProposePayload(selected.villagerA(), selected.villagerB()));
            }
        }).bounds(x + 12, y + 154, 78, 20).build();
        proposeBtn.active = selected != null && (selState == RelationshipState.SINGLE || selState == RelationshipState.COURTING);
        this.addRenderableWidget(proposeBtn);

        Button scheduleBtn = Button.builder(Component.literal("Schedule"), b -> {
            if (selected != null) {
                ClientPlayNetworking.send(new VRPayloads.ScheduleCeremonyPayload(
                        selected.villagerA(), selected.villagerB(), this.menu.getAltarPos(), scheduleSlot, ringTier));
            }
        }).bounds(x + 96, y + 154, 86, 20).build();
        scheduleBtn.active = selected != null && selState == RelationshipState.ENGAGED;
        this.addRenderableWidget(scheduleBtn);

        Button divorceBtn = Button.builder(
                Component.literal(confirmDivorce ? "Confirm!" : "Divorce"),
                b -> {
                    if (selected == null) return;
                    if (!confirmDivorce) {
                        confirmDivorce = true;
                        this.rebuildWidgets();
                    } else {
                        ClientPlayNetworking.send(new VRPayloads.DivorceConfirmPayload(
                                selected.villagerA(), selected.villagerB(), "Requested at Altar"));
                        confirmDivorce = false;
                    }
                }
        ).bounds(x + 188, y + 154, 80, 20).build();
        divorceBtn.active = selected != null && selState == RelationshipState.MARRIED;
        this.addRenderableWidget(divorceBtn);

        this.addRenderableWidget(Button.builder(Component.literal("Close"), b -> this.onClose())
                .bounds(x + 100, y + 182, 80, 18).build());
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double scrollX, double scrollY) {
        int maxScroll = Math.max(0, couples.size() - VISIBLE_ROWS);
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
        VillagerRelationsClient.setActiveOfficiantScreen(null);
        super.removed();
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        graphics.fill(x, y, x + PANEL_WIDTH, y + PANEL_HEIGHT, 0xFFF8FAFC);
        graphics.outline(x, y, PANEL_WIDTH, PANEL_HEIGHT, 0xFFCBD5E1);
        graphics.fill(x, y, x + PANEL_WIDTH, y + 20, 0xFF1E293B);
        graphics.fill(x + 10, y + 31, x + 246, y + 119, 0xFFE2E8F0);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        graphics.text(this.font, "Officiant Altar Ceremony", x + 12, y + 6, 0xFFFFFFFF, false);
        graphics.text(this.font, "1. Village Couples (" + couples.size() + ")", x + 12, y + 22, 0xFF0F172A, false);
        if (couples.isEmpty()) {
            graphics.text(this.font, "No courting, engaged, or married pairs nearby.", x + 16, y + 68, 0xFF475569, false);
        }
        graphics.text(this.font, "2. Ceremony & Ring Options", x + 12, y + 119, 0xFF0F172A, false);
    }
}
