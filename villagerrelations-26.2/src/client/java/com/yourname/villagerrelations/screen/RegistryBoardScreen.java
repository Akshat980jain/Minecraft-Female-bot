package com.yourname.villagerrelations.screen;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

/**
 * 5-tab Village Registry Board client GUI (Sec. 11 & Sec. 22.2).
 */
public class RegistryBoardScreen extends AbstractContainerScreen<RegistryBoardScreenHandler> {
    private static final int PANEL_WIDTH = 320;
    private static final int PANEL_HEIGHT = 200;
    private static final String[] TABS = {"Directory", "Housing", "Standing", "Elections", "Help"};
    private int activeTab = 0;

    public RegistryBoardScreen(RegistryBoardScreenHandler menu, Inventory inventory, Component title) {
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
        for (int i = 0; i < TABS.length; i++) {
            int color = (i == activeTab) ? 0xFF15803D : 0xFF475569;
            graphics.text(this.font, TABS[i], x + 12 + i * 60, y + 22, color, false);
        }
    }
}
