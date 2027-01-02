package com.example.villageworkforce;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.util.FormattedCharSequence;
import net.minecraft.world.entity.player.Inventory;
import java.util.List;
import java.util.Map;

public final class SpecialistWorkstationScreen extends AbstractContainerScreen<SpecialistWorkstationScreenHandler> {
    public SpecialistWorkstationScreen(SpecialistWorkstationScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, Component.empty(), 256, 208);
    }

    public void applySync(ModScreenHandlers.WorkstationOpenPayload updated) {
        if (!updated.pos().equals(this.menu.pos)) return;
        this.menu.snapshot = updated;
        this.rebuildWidgets();
    }

    private void sendAction(String action, String key, String value) {
        ModScreenHandlers.WorkstationOpenPayload s = this.menu.snapshot;
        ClientPlayNetworking.send(new ModPayloads.WorkstationActionC2S(
            this.menu.pos, s.specialistId(), action, key, value
        ));
    }

    @Override
    protected void init() {
        super.init();
        this.titleLabelY = -9999;
        this.inventoryLabelY = -9999;

        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkstationOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());
        Map<String, String> values = WorkforceState.parseParams(s.paramsPacked());

        int rowY = y + 30;
        for (SpecialistCatalog.ControlDef ctrl : def.controls()) {
            String current = values.getOrDefault(ctrl.id(), ctrl.defaultValue());
            if ("toggle".equals(ctrl.type())) {
                boolean on = "true".equals(current);
                this.addRenderableWidget(Button.builder(
                    Component.literal(ctrl.label() + ": " + (on ? "ON" : "OFF")),
                    b -> sendAction("set_param", ctrl.id(), String.valueOf(!on))
                ).bounds(x + 10, rowY, 236, 18).build());
            } else if ("select".equals(ctrl.type())) {
                this.addRenderableWidget(Button.builder(
                    Component.literal(ctrl.label() + ": " + current),
                    b -> {
                        int idx = ctrl.options().indexOf(current);
                        String next = ctrl.options().get((idx + 1) % ctrl.options().size());
                        sendAction("set_param", ctrl.id(), next);
                    }
                ).bounds(x + 10, rowY, 236, 18).build());
            } else {
                int val;
                try { val = Integer.parseInt(current); } catch (Exception e) { val = ctrl.min(); }
                int step = Math.max(1, (ctrl.max() - ctrl.min()) / 8);
                int dec = Math.max(ctrl.min(), val - step);
                int inc = Math.min(ctrl.max(), val + step);
                this.addRenderableWidget(Button.builder(Component.literal("-"), b -> sendAction("set_param", ctrl.id(), String.valueOf(dec)))
                    .bounds(x + 162, rowY, 22, 18).build());
                this.addRenderableWidget(Button.builder(Component.literal("+"), b -> sendAction("set_param", ctrl.id(), String.valueOf(inc)))
                    .bounds(x + 224, rowY, 22, 18).build());
            }
            rowY += 22;
        }

        this.addRenderableWidget(Button.builder(
            Component.literal(s.active() ? "Pause" : "Start"),
            b -> sendAction("toggle_active", "", "")
        ).bounds(x + 10, y + 136, 56, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal(def.primaryAction()),
            b -> sendAction("primary", "", "")
        ).bounds(x + 70, y + 136, 120, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Guide"),
            b -> {
                if (this.minecraft != null) this.minecraft.gui.setScreen(new WorkforceCodexScreen());
            }
        ).bounds(x + 194, y + 136, 52, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkstationOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());
        Map<String, String> values = WorkforceState.parseParams(s.paramsPacked());

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, def.guildArgb());
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 22, def.guildArgb());
        graphics.fill(x, y + 21, x + this.imageWidth, y + 23, 0xFFDFB252);

        String badge = s.active() ? "ACTIVE" : "PAUSED";
        int badgeW = this.font.width(badge);
        int maxTitleW = this.imageWidth - badgeW - 24;
        String titleStr = this.font.plainSubstrByWidth(def.workstationName() + " · " + def.name(), maxTitleW);
        graphics.text(this.font, titleStr, x + 8, y + 7, 0xFFF4F1EA, false);
        graphics.text(this.font, badge, x + this.imageWidth - badgeW - 8, y + 7, 0xFFDFB252, false);

        int rowY = y + 30;
        for (SpecialistCatalog.ControlDef ctrl : def.controls()) {
            if ("slider".equals(ctrl.type())) {
                String current = values.getOrDefault(ctrl.id(), ctrl.defaultValue());
                String valText = current + ctrl.unit();
                graphics.text(this.font, ctrl.label(), x + 12, rowY + 5, 0xFF2C261E, false);
                int centerValX = x + 204 - (this.font.width(valText) / 2);
                graphics.text(this.font, valText, centerValX, rowY + 5, def.guildArgb(), false);
            }
            rowY += 22;
        }

        graphics.text(this.font, "Cycles: " + s.cyclesCompleted(), x + 10, y + 122, 0xFF5E5649, false);

        graphics.fill(x + 10, y + 160, x + this.imageWidth - 10, y + this.imageHeight - 8, 0xFFEAE3D5);
        graphics.outline(x + 10, y + 160, this.imageWidth - 20, this.imageHeight - 168, 0xFFD4CBB8);

        List<FormattedCharSequence> lines = this.font.split(Component.literal(s.lastStatus()), this.imageWidth - 28);
        int maxLines = Math.min(3, lines.size());
        for (int i = 0; i < maxLines; i++) {
            graphics.text(this.font, lines.get(i), x + 14, y + 165 + i * 10, 0xFF1F3F5B, false);
        }
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
