package com.example.grandarchitect;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class MasonStatusScreen extends AbstractContainerScreen<MasonStatusScreenHandler> {
    private Button pauseButton;

    public MasonStatusScreen(MasonStatusScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, Component.empty(), 228, 150);
    }

    public void applySync(ModScreenHandlers.MasonOpenPayload payload) {
        this.menu.snapshot = payload;
        if (this.pauseButton != null) {
            this.pauseButton.setMessage(Component.literal(payload.paused() ? "Resume Work" : "Pause Work"));
        }
    }

    @Override
    protected void init() {
        super.init();
        this.titleLabelY = -9999;
        this.inventoryLabelY = -9999;

        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.MasonOpenPayload s = this.menu.snapshot;

        this.pauseButton = this.addRenderableWidget(Button.builder(
            Component.literal(s.paused() ? "Resume Work" : "Pause Work"),
            b -> ClientPlayNetworking.send(new ModPayloads.MasonActionC2S(this.menu.snapshot.entityId(), "toggle_pause"))
        ).bounds(x + 10, y + 114, 100, 20).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Return Table"),
            b -> ClientPlayNetworking.send(new ModPayloads.MasonActionC2S(this.menu.snapshot.entityId(), "return_table"))
        ).bounds(x + 118, y + 114, 100, 20).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.MasonOpenPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF1F3F5B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 20, 0xFF1F3F5B);
        graphics.fill(x, y + 20, x + this.imageWidth, y + 22, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        String header = this.font.plainSubstrByWidth(s.masonName() + " (Architect Mason)", this.imageWidth - 16);
        graphics.text(this.font, header, x + 8, y + 6, 0xFFF4F1EA, false);

        String proj = this.font.plainSubstrByWidth("Project: " + s.assignedProject(), this.imageWidth - 20);
        graphics.text(this.font, proj, x + 10, y + 32, 0xFF2C261E, false);
        graphics.text(this.font, "Phase: " + s.phaseNumber() + "/4  |  Sector: " + (s.sector() + 1), x + 10, y + 50, 0xFF1F3F5B, false);
        graphics.text(this.font, "Role: " + s.role() + "  |  Tool: Iron Pickaxe", x + 10, y + 68, 0xFF2C261E, false);
        graphics.text(this.font, "State: " + (s.paused() ? "PAUSED" : "ACTIVE"), x + 10, y + 86, s.paused() ? 0xFFB23A2A : 0xFF2B6F4B, false);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
