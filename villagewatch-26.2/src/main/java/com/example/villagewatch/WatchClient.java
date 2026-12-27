package com.example.villagewatch;

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.gui.screens.MenuScreens;

public final class WatchClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.WATCH_CAPTAIN_HANDLER, WatchCaptainScreen::new);
        MenuScreens.register(ModScreenHandlers.INNKEEPER_HANDLER, InnkeeperScreen::new);
    }
}
