package com.example.villageworld;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class BarnkeeperScreen extends AbstractContainerScreen<BarnkeeperScreenHandler> {
    public BarnkeeperScreen(BarnkeeperScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 220, 220);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.BarnkeeperPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(Component.literal("-"), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "herd_radius", -2))
        ).bounds(x + 128, y + 36, 20, 16).build());
        this.addRenderableWidget(Button.builder(Component.literal("+"), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "herd_radius", 2))
        ).bounds(x + 190, y + 36, 20, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Named Pets: " + (s.namedPetsEnabled() ? "ON" : "OFF")), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "toggle_pets", 0))
        ).bounds(x + 10, y + 56, 102, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Herd Animals"), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "herd", 0))
        ).bounds(x + 10, y + 76, 98, 18).build());
        this.addRenderableWidget(Button.builder(Component.literal("Survey Roads"), b ->
            ClientPlayNetworking.send(new ModPayloads.WorldActionC2S(s.anchor(), s.entityId(), "survey_roads", 0))
        ).bounds(x + 112, y + 76, 98, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.BarnkeeperPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF2B6F4B);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF2F0E8);
        graphics.fill(x, y, x + this.imageWidth, y + 18, 0xFF2B6F4B);
        graphics.fill(x, y + 17, x + this.imageWidth, y + 19, 0xFFC59B3B);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF475248);

        graphics.text(this.font, "Barnkeeper Field Desk", x + 10, y + 5, 0xFFF4F7F2, false);
        graphics.text(this.font, "Livestock Nearby: " + s.animalCount(), x + 10, y + 24, 0xFF243026, false);
        graphics.text(this.font, "Herd Radius:", x + 10, y + 40, 0xFF243026, false);
        graphics.text(this.font, s.herdRadius() + "m", x + 158, y + 40, 0xFF2B6F4B, false);
        graphics.text(this.font, s.weatherStatus(), x + 116, y + 60, 0xFF4B6155, false);
        graphics.text(this.font, "Feed & Lead Tray", x + 29, y + 98, 0xFF4E5B50, false);
        graphics.text(this.font, "Inventory", x + 29, y + 128, 0xFF4E5B50, false);

        for (int col = 0; col < 9; col++) {
            drawSlotFrame(graphics, x + 28 + col * 18, y + 107);
        }
        for (int row = 0; row < 3; row++) {
            for (int col = 0; col < 9; col++) {
                drawSlotFrame(graphics, x + 28 + col * 18, y + 137 + row * 18);
            }
        }
        for (int col = 0; col < 9; col++) {
            drawSlotFrame(graphics, x + 28 + col * 18, y + 195);
        }
    }

    private void drawSlotFrame(GuiGraphicsExtractor graphics, int sx, int sy) {
        graphics.fill(sx, sy, sx + 18, sy + 18, 0xFF7B857C);
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFE2E6DD);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
