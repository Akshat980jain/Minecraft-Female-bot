package com.example.villageworkforce;

import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;
import java.util.Map;

public final class SpecialistWorkstationScreen extends AbstractContainerScreen<SpecialistWorkstationScreenHandler> {
    public SpecialistWorkstationScreen(SpecialistWorkstationScreenHandler handler, Inventory inv, Component title) {
        super(handler, inv, title, 238, 186);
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
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkstationOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());
        Map<String, String> values = WorkforceState.parseParams(s.paramsPacked());

        int rowY = y + 36;
        for (SpecialistCatalog.ControlDef ctrl : def.controls()) {
            String current = values.getOrDefault(ctrl.id(), ctrl.defaultValue());
            if ("toggle".equals(ctrl.type())) {
                boolean on = "true".equals(current);
                this.addRenderableWidget(Button.builder(
                    Component.literal(ctrl.label() + ": " + (on ? "ON" : "OFF")),
                    b -> sendAction("set_param", ctrl.id(), String.valueOf(!on))
                ).bounds(x + 10, rowY, 218, 18).build());
            } else if ("select".equals(ctrl.type())) {
                this.addRenderableWidget(Button.builder(
                    Component.literal(ctrl.label() + ": " + current),
                    b -> {
                        int idx = ctrl.options().indexOf(current);
                        String next = ctrl.options().get((idx + 1) % ctrl.options().size());
                        sendAction("set_param", ctrl.id(), next);
                    }
                ).bounds(x + 10, rowY, 218, 18).build());
            } else {
                int val;
                try { val = Integer.parseInt(current); } catch (Exception e) { val = ctrl.min(); }
                int step = Math.max(1, (ctrl.max() - ctrl.min()) / 8);
                int dec = Math.max(ctrl.min(), val - step);
                int inc = Math.min(ctrl.max(), val + step);
                this.addRenderableWidget(Button.builder(Component.literal("-"), b -> sendAction("set_param", ctrl.id(), String.valueOf(dec)))
                    .bounds(x + 150, rowY, 22, 18).build());
                this.addRenderableWidget(Button.builder(Component.literal("+"), b -> sendAction("set_param", ctrl.id(), String.valueOf(inc)))
                    .bounds(x + 206, rowY, 22, 18).build());
            }
            rowY += 22;
        }

        this.addRenderableWidget(Button.builder(
            Component.literal(s.active() ? "Pause" : "Start"),
            b -> sendAction("toggle_active", "", "")
        ).bounds(x + 10, y + 144, 52, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal(def.primaryAction()),
            b -> sendAction("primary", "", "")
        ).bounds(x + 66, y + 144, 108, 18).build());

        this.addRenderableWidget(Button.builder(
            Component.literal("Guide"),
            b -> {
                if (this.minecraft != null) this.minecraft.gui.setScreen(new WorkforceCodexScreen());
            }
        ).bounds(x + 178, y + 144, 50, 18).build());
    }

    @Override
    public void extractBackground(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractBackground(graphics, mouseX, mouseY, delta);
        int x = this.leftPos;
        int y = this.topPos;
        ModScreenHandlers.WorkstationOpenPayload s = this.menu.snapshot;
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(s.specialistId());
        Map<String, String> values = WorkforceState.parseParams(s.paramsPacked());

        graphics.fill(x - 1, y - 1, x + this.imageWidth + 1, y + this.imageHeight + 1, def.guildArgb());
        graphics.fill(x, y, x + this.imageWidth, y + this.imageHeight, 0xFFF4F1EA);
        graphics.fill(x, y, x + this.imageWidth, y + 20, def.guildArgb());
        graphics.fill(x, y + 19, x + this.imageWidth, y + 21, 0xFFDFB252);

        graphics.text(this.font, def.workstationName() + " · " + def.name(), x + 8, y + 6, 0xFFF4F1EA, false);
        graphics.text(this.font, s.active() ? "ACTIVE" : "PAUSED", x + this.imageWidth - 46, y + 6, 0xFFDFB252, false);

        int rowY = y + 36;
        for (SpecialistCatalog.ControlDef ctrl : def.controls()) {
            if ("slider".equals(ctrl.type())) {
                String current = values.getOrDefault(ctrl.id(), ctrl.defaultValue());
                graphics.text(this.font, ctrl.label(), x + 12, rowY + 5, 0xFF2C261E, false);
                graphics.text(this.font, current + ctrl.unit(), x + 175, rowY + 5, def.guildArgb(), false);
            }
            rowY += 22;
        }

        graphics.text(this.font, "Cycles: " + s.cyclesCompleted(), x + 10, y + 128, 0xFF5E5649, false);
        String msg = s.lastStatus().length() > 36 ? s.lastStatus().substring(0, 36) : s.lastStatus();
        graphics.text(this.font, msg, x + 10, y + 168, 0xFF1F3F5B, false);
    }

    @Override
    public void extractRenderState(GuiGraphicsExtractor graphics, int mouseX, int mouseY, float delta) {
        super.extractRenderState(graphics, mouseX, mouseY, delta);
        this.extractTooltip(graphics, mouseX, mouseY);
    }
}
