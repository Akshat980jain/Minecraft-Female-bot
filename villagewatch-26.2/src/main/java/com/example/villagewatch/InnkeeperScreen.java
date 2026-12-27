package com.example.villagewatch;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class InnkeeperScreen extends AbstractContainerScreen<InnkeeperScreenHandler> {
    public InnkeeperScreen(InnkeeperScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 220, 220);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.InnkeeperPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(Component.literal("-"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "stew_duration", -10))
        ).bounds(x + 128, y + 36, 20, 16).build());
        this.addRenderableWidget(Button.builder(Component.literal("+"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "stew_duration", 10))
        ).bounds(x + 190, y + 36, 20, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Gatherings: " + (s.eveningGatherings() ? "ON" : "OFF")), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "toggle_gathering", 0))
        ).bounds(x + 10, y + 56, 106, 16).build());

        this.addRenderableWidget(Button.builder(Component.literal("Serve Warmth"), b ->
            ClientPlayNetworking.send(new ModPayloads.WatchActionC2S(s.anchor(), s.entityId(), "serve_warmth", 0))
        ).bounds(x + 10, y + 76, 198, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.InnkeeperPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF9C521A);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF7F0E3);
        graphics.fill(x, y, x + this.imageWidth, y + 18, 0xFF9C521A);
        graphics.fill(x, y + 17, x + this.imageWidth, y + 19, 0xFFE3B14B);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF5A4633);

        graphics.text(this.font, "Tavern Innkeeper Pantry", x + 10, y + 5, 0xFFFFF8EC, false);
        graphics.text(this.font, "Locals Nearby: " + s.warmedCount() + " villager" + (s.warmedCount() == 1 ? "" : "s"), x + 10, y + 24, 0xFF33261B, false);
        graphics.text(this.font, "Stew Warmth:", x + 10, y + 40, 0xFF33261B, false);
        graphics.text(this.font, s.stewWarmthSeconds() + "s", x + 158, y + 40, 0xFF9C521A, false);
        graphics.text(this.font, s.caravanStatus(), x + 120, y + 60, 0xFF6B5A49, false);
        graphics.text(this.font, "Pantry Ingredient Tray", x + 29, y + 98, 0xFF5A4E44, false);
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
        graphics.fill(sx + 1, sy + 1, sx + 17, sy + 17, 0xFFE9E0D2);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
