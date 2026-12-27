package com.example.grandarchitect;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class MasonStatusScreen extends AbstractContainerScreen<MasonStatusScreenHandler> {
    public MasonStatusScreen(MasonStatusScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 188, 134);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.MasonOpenPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(
            Component.literal(s.paused() ? "Resume Work" : "Pause Work"),
            b -> ClientPlayNetworking.send(new ModPayloads.MasonActionC2S(s.entityId(), "toggle_pause"))
        ).bounds(x + 8, y + 96, 82, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Return Table"),
            b -> ClientPlayNetworking.send(new ModPayloads.MasonActionC2S(s.entityId(), "return_table"))
        ).bounds(x + 96, y + 96, 84, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.MasonOpenPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 16, 0xFF1F3F5B);
        graphics.fill(x, y + 15, x + this.imageWidth, y + 17, 0xFFDFB252);

        graphics.text(this.font, s.masonName() + " (Mason)", x + 8, y + 4, 0xFFF4F1EA, false);
        graphics.text(this.font, "Project: " + s.assignedProject(), x + 8, y + 28, 0xFF2C261E, false);
        graphics.text(this.font, "Phase: " + s.phaseNumber() + "/4  |  Sector: " + (s.sector() + 1), x + 8, y + 44, 0xFF1F3F5B, false);
        graphics.text(this.font, "Role: " + s.role() + "  |  Material: " + s.carriedBlock(), x + 8, y + 60, 0xFF2C261E, false);
        graphics.text(this.font, "State: " + (s.paused() ? "PAUSED" : "ACTIVE"), x + 8, y + 76, s.paused() ? 0xFFB23A2A : 0xFF2B6F4B, false);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
