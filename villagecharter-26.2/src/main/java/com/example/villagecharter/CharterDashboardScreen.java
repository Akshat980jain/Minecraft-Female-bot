package com.example.villagecharter;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class CharterDashboardScreen extends AbstractContainerScreen<CharterDashboardScreenHandler> {
    public CharterDashboardScreen(CharterDashboardScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 212, 148);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.DashboardPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(Component.literal("Trigger Festival"), b ->
            ClientPlayNetworking.send(new ModPayloads.CharterActionC2S(s.lecternPos(), "festival"))
        ).bounds(x + 8, y + 114, 94, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("Guide Book"), b -> {
            if (this.minecraft != null) {
                this.minecraft.gui.setScreen(new CharterScreen());
            }
        }).bounds(x + 108, y + 114, 62, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("OK"), b -> this.onClose())
            .bounds(x + 174, y + 114, 30, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.DashboardPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF264587);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 16, 0xFF264587);
        graphics.fill(x, y + 15, x + this.imageWidth, y + 17, 0xFFD9AE43);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, "Town Charter — " + s.tier(), x + 8, y + 4, 0xFFF4F1EA, false);
        graphics.text(this.font, "Population: " + s.population() + " (" + s.babies() + " babies)", x + 8, y + 28, 0xFF2C261E, false);
        graphics.text(this.font, "Assigned Jobs: " + s.jobs() + "  |  Beds: " + s.beds(), x + 8, y + 44, 0xFF2C261E, false);
        graphics.text(this.font, "Happiness: " + s.happiness() + "%", x + 8, y + 60, 0xFF2B6F4B, false);
        graphics.text(this.font, "Border Radius: " + s.borderRadius() + "m", x + 8, y + 76, 0xFF264587, false);
        graphics.text(this.font, "Claimed Homes: " + s.claimedHomes(), x + 8, y + 92, 0xFF2C261E, false);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
