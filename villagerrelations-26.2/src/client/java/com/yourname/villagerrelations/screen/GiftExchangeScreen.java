package com.yourname.villagerrelations.screen;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

/**
 * Gift Exchange & Affection panel client GUI (Sec. 6.2).
 */
public class GiftExchangeScreen extends AbstractContainerScreen<GiftExchangeScreenHandler> {
    private static final int PANEL_WIDTH = 220;
    private static final int PANEL_HEIGHT = 160;

    public GiftExchangeScreen(GiftExchangeScreenHandler menu, Inventory inventory, Component title) {
        super(menu, inventory, title);
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = (this.width - PANEL_WIDTH) / 2;
        int y = (this.height - PANEL_HEIGHT) / 2;
        graphics.fill(x, y, x + PANEL_WIDTH, y + PANEL_HEIGHT, 0xFFF8FAFC);
        graphics.outline(x, y, PANEL_WIDTH, PANEL_HEIGHT, 0xFFCBD5E1);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int x = (this.width - PANEL_WIDTH) / 2;
        int y = (this.height - PANEL_HEIGHT) / 2;
        graphics.text(this.font, "Affection Meter (0-100)", x + 12, y + 26, 0xFF0F172A, false);
        graphics.text(this.font, "Recent Gift History (Last 10)", x + 12, y + 66, 0xFF0F172A, false);
    }
}
