package com.yourname.villagerrelations.screen;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

/**
 * 3-panel Officiant Ceremony client GUI (Sec. 4.3).
 */
public class OfficiantScreen extends AbstractContainerScreen<OfficiantScreenHandler> {
    public OfficiantScreen(OfficiantScreenHandler menu, Inventory inventory, Component title) {
        super(menu, inventory, title);
        this.imageWidth = 256;
        this.imageHeight = 166;
    }

    @Override
    protected void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = (this.width - this.imageWidth) / 2;
        int y = (this.height - this.imageHeight) / 2;
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF8FAFC);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFFCBD5E1);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        int x = (this.width - this.imageWidth) / 2;
        int y = (this.height - this.imageHeight) / 2;
        graphics.text(this.font, "1. Eligible Couples (ENGAGED)", x + 12, y + 24, 0xFF0F172A, false);
        graphics.text(this.font, "2. Ceremony Scheduler", x + 12, y + 72, 0xFF0F172A, false);
        graphics.text(this.font, "3. Vow / Ring Tier (Iron / Gold / Diamond)", x + 12, y + 114, 0xFF0F172A, false);
    }
}
