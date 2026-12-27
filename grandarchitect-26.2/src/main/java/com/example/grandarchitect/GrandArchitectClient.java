package com.example.grandarchitect;

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class GrandArchitectClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.ARCHITECT_HANDLER, ArchitectCommandScreen::new);
        MenuScreens.register(ModScreenHandlers.MASON_HANDLER, MasonStatusScreen::new);
        ArchitectCodexItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new ArchitectCodexScreen());
        ModPayloads.registerClient();
    }
}
