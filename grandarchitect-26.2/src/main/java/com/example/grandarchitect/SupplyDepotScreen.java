package com.example.grandarchitect;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class SupplyDepotScreen extends AbstractContainerScreen<SupplyDepotScreenHandler> {
    public SupplyDepotScreen(SupplyDepotScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, Component.empty(), 176, 174);
    }

    @Override
    protected void init() {
        super.init();
        this.titleLabelY = -9999;
        this.inventoryLabelY = -9999;
    }

    private static void drawSlotFrame(GuiGraphicsExtractor g, int sx, int sy) {
        g.fill(sx, sy, sx + 18, sy + 18, 0xFF8B7E68);
        g.fill(sx + 1, sy + 1, sx + 18, sy + 18, 0xFFFFFFFF);
        g.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFD9D2C4);
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 18, 0xFF1F3F5B);
        graphics.fill(x, y + 18, x + this.imageWidth, y + 20, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, "Supply Depot Chest", x + 8, y + 5, 0xFFF4F1EA, false);
        graphics.text(this.font, "Inventory", x + 8, y + 81, 0xFF5E5649, false);

        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                drawSlotFrame(graphics, x + 7 + col * 18, y + 23 + row * 18);
                drawSlotFrame(graphics, x + 7 + col * 18, y + 91 + row * 18);
            }
        }
        for (int col = 0; col < 9; col++) {
            drawSlotFrame(graphics, x + 7 + col * 18, y + 149);
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
