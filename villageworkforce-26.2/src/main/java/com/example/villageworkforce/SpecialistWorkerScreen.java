package com.example.villageworkforce;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.util.FormattedCharSequence;
import net.minecraft.world.entity.player.Inventory;
import java.util.List;

public final class SpecialistWorkerScreen extends AbstractContainerScreen<SpecialistWorkerScreenHandler> {
    public SpecialistWorkerScreen(SpecialistWorkerScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, Component.empty(), 244, 168);
    }

    public void applySync(ModScreenHandlers.WorkerOpenPayload updated) {
        if (updated.entityId() != this.menu.snapshot.entityId()) return;
        this.menu.snapshot = updated;
        this.rebuildWidgets();
    }

    @Override
    protected void init() {
        super.init();
        this.titleLabelY = -9999;
        this.inventoryLabelY = -9999;

        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkerOpenPayload s = this.menu.snapshot;

        this.addRenderableWidget(Button.builder(
            Component.literal(s.paused() ? "Resume" : "Pause"),
            b -> ClientPlayNetworking.send(new ModPayloads.WorkerActionC2S(s.entityId(), "toggle_pause"))
        ).bounds(x + 10, y + 132, 72, 20).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Return"),
            b -> ClientPlayNetworking.send(new ModPayloads.WorkerActionC2S(s.entityId(), "return_station"))
        ).bounds(x + 86, y + 132, 72, 20).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Guide"),
            b -> {
                if (this.minecraft != null) this.minecraft.gui.setScreen(new WorkforceCodexScreen());
            }
        ).bounds(x + 162, y + 132, 72, 20).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkerOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, def.guildArgb());
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 20, def.guildArgb());
        graphics.fill(x, y + 19, x + this.imageWidth, y + 21, 0xFFDFB252);

        String header = this.font.plainSubstrByWidth(s.workerName() + " (" + def.name() + ")", this.imageWidth - 16);
        graphics.text(this.font, header, x + 8, y + 6, 0xFFF4F1EA, false);
        graphics.text(this.font, "Role: " + def.subtitle(), x + 10, y + 28, 0xFF2C261E, false);
        graphics.text(this.font, "Station: " + s.stationLabel(), x + 10, y + 42, def.guildArgb(), false);
        graphics.text(this.font, "State: " + (s.paused() ? "PAUSED" : "ACTIVE"), x + 10, y + 56, s.paused() ? 0xFFB23A2A : 0xFF15803D, false);

        graphics.fill(x + 10, y + 72, x + this.imageWidth - 10, y + 120, 0xFFEAE3D5);
        graphics.outline(x + 10, y + 72, this.imageWidth - 20, 48, 0xFFD4CBB8);

        List<FormattedCharSequence> lines = this.font.split(Component.literal(s.statusText()), this.imageWidth - 28);
        int maxLines = Math.min(3, lines.size());
        for (int i = 0; i < maxLines; i++) {
            graphics.text(this.font, lines.get(i), x + 14, y + 77 + i * 11, 0xFF1F3F5B, false);
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
