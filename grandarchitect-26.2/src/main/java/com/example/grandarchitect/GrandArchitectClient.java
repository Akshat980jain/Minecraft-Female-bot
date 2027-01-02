package com.example.grandarchitect;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class GrandArchitectClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MonumentCatalog.registerDefaults();
        MenuScreens.register(ModScreenHandlers.ARCHITECT_HANDLER, ArchitectCommandScreen::new);
        MenuScreens.register(ModScreenHandlers.MASON_HANDLER, MasonStatusScreen::new);
        MenuScreens.register(ModScreenHandlers.SUPPLY_DEPOT_HANDLER, SupplyDepotScreen::new);
        ArchitectCodexItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new ArchitectCodexScreen());

        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.ArchitectSyncS2C.TYPE, (payload, context) ->
            context.client().execute(() -> {
                if (context.client().gui.screen() instanceof ArchitectCommandScreen screen) {
                    screen.applySync(payload.snapshot());
                }
            })
        );

        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.MasonSyncS2C.TYPE, (payload, context) ->
            context.client().execute(() -> {
                if (context.client().gui.screen() instanceof MasonStatusScreen screen) {
                    screen.applySync(payload.snapshot());
                }
            })
        );
    }
}
