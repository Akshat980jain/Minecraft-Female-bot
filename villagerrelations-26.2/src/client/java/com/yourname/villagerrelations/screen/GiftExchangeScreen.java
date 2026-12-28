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
import java.util.UUID;

/**
 * Interactive Gift Exchange & Affection panel client GUI (Sec. 6.2).
 */
public class GiftExchangeScreen extends AbstractContainerScreen<GiftExchangeScreenHandler> {
    private static final int PANEL_WIDTH = 244;
    private static final int PANEL_HEIGHT = 196;
    private static final int VISIBLE_ROWS = 5;

    private UUID targetUuid = null;
    private String targetName = "Loading...";
    private int affection = 0;
    private RelationshipState relState = RelationshipState.SINGLE;
    private UUID partnerUuid = null;
    private String partnerName = "";
    private List<VRPayloads.GiftHistoryRow> history = List.of();
    private int scrollOffset = 0;
    private boolean confirmDivorce = false;

    public GiftExchangeScreen(GiftExchangeScreenHandler menu, Inventory inventory, Component title) {
        super(menu, inventory, title, PANEL_WIDTH, PANEL_HEIGHT);
        VRPayloads.GiftSyncPayload cached = VillagerRelationsClient.getLastGiftSync();
        if (cached != null) {
            applyFields(cached);
        }
    }

    private void applyFields(VRPayloads.GiftSyncPayload payload) {
        this.targetUuid = payload.targetUuid();
        this.targetName = payload.targetName();
        this.affection = Math.max(0, Math.min(100, payload.affection()));
        this.relState = RelationshipState.fromOrdinal(payload.stateOrdinal());
        this.partnerUuid = VRPayloads.isZeroUuid(payload.partnerUuid()) ? null : payload.partnerUuid();
        this.partnerName = payload.partnerName();
        this.history = payload.history();
        int maxScroll = Math.max(0, history.size() - VISIBLE_ROWS);
        if (scrollOffset > maxScroll) {
            scrollOffset = maxScroll;
        }
        this.confirmDivorce = false;
    }

    public void applySync(VRPayloads.GiftSyncPayload payload) {
        applyFields(payload);
        this.rebuildWidgets();
    }

    @Override
    protected void init() {
        super.init();
        VillagerRelationsClient.setActiveGiftScreen(this);

        int x = this.leftPos;
        int y = this.topPos;
        int maxScroll = Math.max(0, history.size() - VISIBLE_ROWS);

        Button upBtn = Button.builder(Component.literal("^"), b -> {
            if (scrollOffset > 0) {
                scrollOffset--;
                this.rebuildWidgets();
            }
        }).bounds(x + 212, y + 72, 20, 32).build();
        upBtn.active = scrollOffset > 0;
        this.addRenderableWidget(upBtn);

        Button downBtn = Button.builder(Component.literal("v"), b -> {
            if (scrollOffset < maxScroll) {
                scrollOffset++;
                this.rebuildWidgets();
            }
        }).bounds(x + 212, y + 108, 20, 32).build();
        downBtn.active = scrollOffset < maxScroll;
        this.addRenderableWidget(downBtn);

        boolean hasPartner = targetUuid != null && partnerUuid != null;

        Button proposeBtn = Button.builder(Component.literal("Propose"), b -> {
            if (hasPartner) {
                ClientPlayNetworking.send(new VRPayloads.ProposePayload(targetUuid, partnerUuid));
            }
        }).bounds(x + 12, y + 148, 72, 18).build();
        proposeBtn.active = hasPartner && (relState == RelationshipState.SINGLE || relState == RelationshipState.COURTING);
        this.addRenderableWidget(proposeBtn);

        Button divorceBtn = Button.builder(
                Component.literal(confirmDivorce ? "Confirm!" : "Divorce"),
                b -> {
                    if (!hasPartner) return;
                    if (!confirmDivorce) {
                        confirmDivorce = true;
                        this.rebuildWidgets();
                    } else {
                        ClientPlayNetworking.send(new VRPayloads.DivorceConfirmPayload(
                                targetUuid, partnerUuid, "Filed via Gift Panel"));
                        confirmDivorce = false;
                    }
                }
        ).bounds(x + 90, y + 148, 72, 18).build();
        divorceBtn.active = hasPartner && relState == RelationshipState.MARRIED;
        this.addRenderableWidget(divorceBtn);

        this.addRenderableWidget(Button.builder(Component.literal("Close"), b -> this.onClose())
                .bounds(x + 168, y + 148, 64, 18).build());
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double scrollX, double scrollY) {
        int maxScroll = Math.max(0, history.size() - VISIBLE_ROWS);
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
        VillagerRelationsClient.setActiveGiftScreen(null);
        super.removed();
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        graphics.fill(x, y, x + PANEL_WIDTH, y + PANEL_HEIGHT, 0xFFF8FAFC);
        graphics.outline(x, y, PANEL_WIDTH, PANEL_HEIGHT, 0xFFCBD5E1);
        graphics.fill(x, y, x + PANEL_WIDTH, y + 20, 0xFF831843);

        // Affection bar background + fill
        int barX = x + 12;
        int barY = y + 40;
        int barW = 220;
        graphics.fill(barX, barY, barX + barW, barY + 12, 0xFFE2E8F0);
        int fillW = (barW * affection) / 100;
        int fillColor = affection >= 75 ? 0xFF16A34A : affection >= 30 ? 0xFFDB2777 : 0xFF64748B;
        graphics.fill(barX, barY, barX + fillW, barY + 12, fillColor);
        graphics.outline(barX, barY, barW, 12, 0xFF94A3B8);

        // History list frame
        graphics.fill(x + 12, y + 72, x + 208, y + 140, 0xFFE2E8F0);
        graphics.outline(x + 12, y + 72, 196, 68, 0xFFCBD5E1);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;

        graphics.text(this.font, targetName + " — " + relState.name(), x + 12, y + 6, 0xFFFFFFFF, false);
        graphics.text(this.font, "Affection: " + affection + "/100"
                + (partnerName.isEmpty() ? "" : " (" + partnerName + ")"), x + 12, y + 26, 0xFF0F172A, false);
        graphics.text(this.font, "Recent Gifts (" + history.size() + "/10)", x + 12, y + 58, 0xFF0F172A, false);

        if (history.isEmpty()) {
            graphics.text(this.font, "No gifts recorded yet.", x + 18, y + 100, 0xFF475569, false);
        } else {
            for (int i = 0; i < VISIBLE_ROWS; i++) {
                int idx = scrollOffset + i;
                if (idx >= history.size()) break;
                VRPayloads.GiftHistoryRow row = history.get(idx);
                String shortItem = row.itemId().replace("minecraft:", "").replace("villagerrelations:", "");
                String line = "D" + row.day() + " " + row.giverName() + ": " + shortItem;
                graphics.text(this.font, line, x + 16, y + 76 + i * 13, 0xFF1E293B, false);
            }
        }
        graphics.text(this.font, "Tip: Right-click villager holding a gift item.", x + 12, y + 174, 0xFF475569, false);
    }
}
