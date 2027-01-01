package com.example.builderkit;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;

public final class BuilderKitClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        ClientPlayNetworking.registerGlobalReceiver(ModPayloads.OpenGuideS2C.TYPE, (pkt, ctx) ->
            ctx.client().execute(() -> Minecraft.getInstance().gui.setScreen(new BuilderKitGuideScreen()))
        );
    }
}
