package com.example.villageworkforce;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;

public final class SpecialistWorkerScreen extends AbstractContainerScreen<SpecialistWorkerScreenHandler> {
    public SpecialistWorkerScreen(SpecialistWorkerScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 210, 142);
    }

    @Override
    protected void init() {
        super.init();
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkerOpenPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(
            Component.literal(s.paused() ? "Resume" : "Pause"),
            b -> ClientPlayNetworking.send(new ModPayloads.WorkerActionC2S(s.entityId(), "toggle_pause"))
        ).bounds(x + 10, y + 106, 62, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Return"),
            b -> ClientPlayNetworking.send(new ModPayloads.WorkerActionC2S(s.entityId(), "return_station"))
        ).bounds(x + 76, y + 106, 62, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Guide"),
            b -> {
                if (this.minecraft != null) this.minecraft.gui.setScreen(new WorkforceCodexScreen());
            }
        ).bounds(x + 142, y + 106, 58, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkerOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, def.guildArgb());
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 18, def.guildArgb());
        graphics.fill(x, y + 17, x + this.imageWidth, y + 19, 0xFFDFB252);

        graphics.text(this.font, s.workerName() + " (" + def.name() + ")", x + 8, y + 5, 0xFFF4F1EA, false);
        graphics.text(this.font, "Role: " + def.subtitle(), x + 10, y + 30, 0xFF2C261E, false);
        graphics.text(this.font, "Station: " + s.stationLabel(), x + 10, y + 46, def.guildArgb(), false);
        graphics.text(this.font, "State: " + (s.paused() ? "PAUSED" : "ACTIVE"), x + 10, y + 62, s.paused() ? 0xFFB23A2A : 0xFF15803D, false);
        String msg = s.statusText().length() > 32 ? s.statusText().substring(0, 32) : s.statusText();
        graphics.text(this.font, msg, x + 10, y + 80, 0xFF5E5649, false);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
