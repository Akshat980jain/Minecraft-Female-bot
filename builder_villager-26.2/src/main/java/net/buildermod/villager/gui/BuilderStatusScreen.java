package net.buildermod.villager.gui;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;
import net.buildermod.villager.registry.ModScreenHandlers;

public final class BuilderStatusScreen extends AbstractContainerScreen<BuilderStatusScreenHandler> {
    public BuilderStatusScreen(BuilderStatusScreenHandler handler, Inventory inventory, Component title) {
        super(handler, inventory, title, 198, 128);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;

        this.addRenderableWidget(
            Button.builder(Component.literal("Open Guide Book"), btn -> {
                if (this.minecraft != null) {
                    this.minecraft.gui.setScreen(new BuilderGuideScreen());
                }
            }).bounds(x + 8, y + 92, 108, 18).build()
        );

        this.addRenderableWidget(
            Button.builder(Component.literal("Close"), btn -> this.onClose())
                .bounds(x + 122, y + 92, 68, 18).build()
        );
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.BuilderStatusPayload s = this.menu.snapshot;

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, 0xFF245075);
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 16, 0xFF245075);
        graphics.fill(x, y + 15, x + this.imageWidth, y + 17, 0xFFDFB252);
        graphics.outline(x, y, this.imageWidth, this.imageHeight, 0xFF8B7E68);

        graphics.text(this.font, s.builderName() + " (Builder)", x + 8, y + 4, 0xFFF4F1EA, false);
        graphics.text(this.font, "Role: Construction Crew Worker", x + 8, y + 28, 0xFF2C261E, false);
        graphics.text(this.font, "Right-click a Foreman to assign", x + 8, y + 44, 0xFF245075, false);
        graphics.text(this.font, "blueprints, coordinates & supplies.", x + 8, y + 56, 0xFF245075, false);
        graphics.text(this.font, "Tip: Check Guide Book for recipes.", x + 8, y + 74, 0xFF5E5649, false);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
