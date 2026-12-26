package com.example.villagecharter;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

public final class CharterScreen extends Screen {
    private static final int PANEL_W = 320;
    private static final int PANEL_H = 196;

    public CharterScreen() {
        super(Component.literal("Village Charter & Life"));
    }

    @Override
    protected void init() {
        int left = (this.width - PANEL_W) / 2;
        int top = (this.height - PANEL_H) / 2;
        this.addRenderableWidget(
            Button.builder(Component.literal("Close"), b -> this.onClose())
                .bounds(left + PANEL_W - 76, top + PANEL_H - 28, 64, 20)
                .build()
        );
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor extractor, int mouseX, int mouseY, float delta) {
        super.extractRenderState(extractor, mouseX, mouseY, delta);
        int left = (this.width - PANEL_W) / 2;
        int top = (this.height - PANEL_H) / 2;
        extractor.fill(left, top, left + PANEL_W, top + PANEL_H, 0xEE1F3448);
        extractor.fill(left + 2, top + 2, left + PANEL_W - 2, top + 26, 0xFF285078);
        extractor.fill(left, top, left + PANEL_W, top + 2, 0xFFE6B23D);
        extractor.fill(left, top + PANEL_H - 2, left + PANEL_W, top + PANEL_H, 0xFFE6B23D);
        extractor.text(this.font, "Village Charter & Life Guide", left + 14, top + 10, 0xFFF5E6B8);
        extractor.text(this.font, "Tier Progression:", left + 14, top + 40, 0xFFE6B23D);
        extractor.text(this.font, "• Hamlet (2+ pop): Door claims & nameplates", left + 18, top + 56, 0xFFEFE5CC);
        extractor.text(this.font, "• Village (6+ pop): Stalls & Festival Days", left + 18, top + 70, 0xFFEFE5CC);
        extractor.text(this.font, "• Town (14+ pop): Faster restocks & fireworks", left + 18, top + 84, 0xFFEFE5CC);
        extractor.text(this.font, "• City (26+ pop): Full border aura & banquets", left + 18, top + 98, 0xFFEFE5CC);
        extractor.text(this.font, "Quick Commands:", left + 14, top + 122, 0xFFE6B23D);
        extractor.text(this.font, "/villagecharter status  — Live town stats", left + 18, top + 138, 0xFFCBD5E1);
        extractor.text(this.font, "/villagecharter borders — Pulse town border", left + 18, top + 152, 0xFFCBD5E1);
        extractor.text(this.font, "/villagecharter festival start — Celebrate!", left + 18, top + 166, 0xFFCBD5E1);
    }
}
