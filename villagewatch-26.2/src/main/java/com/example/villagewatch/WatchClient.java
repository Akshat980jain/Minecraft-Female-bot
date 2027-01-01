package com.example.villagewatch;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class WatchClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.WATCH_CAPTAIN_HANDLER, WatchCaptainScreen::new);
        MenuScreens.register(ModScreenHandlers.INNKEEPER_HANDLER, InnkeeperScreen::new);
        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.OpenGuideS2C.TYPE, (pkt, ctx) ->
            ctx.client().execute(() -> Minecraft.getInstance().gui.setScreen(new WatchGuideScreen()))
        );
    }
}
