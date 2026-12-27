package com.example.villagewatch;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class WatchCaptainScreen extends AbstractContainerScreen<WatchCaptainScreenHandler> {
    public WatchCaptainScreen(WatchCaptainScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 220, 220);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WatchCaptainPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(Component.literal("-"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "patrol_radius", -4))
        ).bounds(x + 128, y + 36, 20, 16).build());
        this.addRenderableWidget(Button.builder(Component.literal("+"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "patrol_radius", 4))
        ).bounds(x + 190, y + 36, 20, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Dusk: " + (s.duskPatrols() ? "ON" : "OFF")), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "toggle_dusk", 0))
        ).bounds(x + 10, y + 56, 98, 16).build());
        this.addRenderableWidget(Button.builder(Component.literal("Sparring: " + (s.sparringEnabled() ? "ON" : "OFF")), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "toggle_sparring", 0))
        ).bounds(x + 112, y + 56, 98, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Rally Guards"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "rally", 0))
        ).bounds(x + 10, y + 76, 98, 18).build());
        this.addRenderableWidget(Button.builder(Component.literal("Raise Horn"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "horn", 0))
        ).bounds(x + 112, y + 76, 98, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WatchCaptainPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF7B2424);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF2ECE4);
        graphics.fill(x, y, x + this.imageWidth, y + 18, 0xFF7B2424);
        graphics.fill(x, y + 17, x + this.imageWidth, y + 19, 0xFFD9AE43);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF4A3F35);

        graphics.text(this.font, "Watch Captain Command", x + 10, y + 5, 0xFFF4F1EA, false);
        graphics.text(this.font, "Garrison Nearby: " + s.garrisonCount() + " Watch Captain" + (s.garrisonCount() == 1 ? "" : "s"), x + 10, y + 24, 0xFF2B221D, false);
        graphics.text(this.font, "Patrol Radius:", x + 10, y + 40, 0xFF2B221D, false);
        graphics.text(this.font, s.patrolRadius() + "m", x + 158, y + 40, 0xFF7B2424, false);
        graphics.text(this.font, "Gear Supply Tray", x + 29, y + 98, 0xFF5A4E44, false);
        graphics.text(this.font, "Inventory", x + 29, y + 128, 0xFF5A4E44, false);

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
        graphics.fill(sx, sy, sx + 18, sy + 18, 0xFF8B8074);
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFE3DACF);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
