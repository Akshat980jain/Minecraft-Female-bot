package com.example.villageworkforce;

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

public final class VillageWorkforceClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(ModScreenHandlers.WORKSTATION_HANDLER, SpecialistWorkstationScreen::new);
        MenuScreens.register(ModScreenHandlers.WORKER_HANDLER, SpecialistWorkerScreen::new);
        WorkforceCodexItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new WorkforceCodexScreen());
    }
}
