package com.example.villageworkforce;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class VillageWorkforceClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.WORKSTATION_HANDLER, SpecialistWorkstationScreen::new);
        MenuScreens.register(ModScreenHandlers.WORKER_HANDLER, SpecialistWorkerScreen::new);
        WorkforceCodexItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new WorkforceCodexScreen());

        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.WorkstationSyncS2C.ID, (payload, ctx) ->
            ctx.client().execute(() -> {
                if (ctx.client().gui.screen() instanceof SpecialistWorkstationScreen screen) {
                    screen.applySync(payload.snapshot());
                }
            })
        );

        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.WorkerSyncS2C.ID, (payload, ctx) ->
            ctx.client().execute(() -> {
                if (ctx.client().gui.screen() instanceof SpecialistWorkerScreen screen) {
                    screen.applySync(payload.snapshot());
                }
            })
        );
    }
}
