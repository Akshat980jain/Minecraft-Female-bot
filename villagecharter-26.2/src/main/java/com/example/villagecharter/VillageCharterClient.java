package com.example.villagecharter;

import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.Minecraft;

public final class VillageCharterClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        CharterBookItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new CharterScreen());
    }
}
