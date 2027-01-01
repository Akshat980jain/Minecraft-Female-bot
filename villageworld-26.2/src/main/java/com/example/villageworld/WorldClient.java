package com.example.villageworld;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class WorldClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.BARNKEEPER_HANDLER, BarnkeeperScreen::new);
        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.OpenGuideS2C.TYPE, (pkt, ctx) ->
            ctx.client().execute(() -> Minecraft.getInstance().gui.setScreen(new WorldGuideScreen()))
        );
    }
}
