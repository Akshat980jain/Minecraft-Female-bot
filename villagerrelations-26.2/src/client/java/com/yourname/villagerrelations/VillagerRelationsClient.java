package com.yourname.villagerrelations;

import com.yourname.villagerrelations.item.GuideBookItem;
import com.yourname.villagerrelations.network.VRPayloads;
import com.yourname.villagerrelations.registry.MRRegistries;
import com.yourname.villagerrelations.screen.GiftExchangeScreen;
import com.yourname.villagerrelations.screen.OfficiantScreen;
import com.yourname.villagerrelations.screen.RegistryBoardScreen;
import com.yourname.villagerrelations.screen.RelationsRecipeScreen;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.MenuScreens;

/**
 * Client entrypoint registering screens, sync payload receivers, and overlay caches (Sec. 1).
 */
public class VillagerRelationsClient implements ClientModInitializer {
    private static VRPayloads.OfficiantSyncPayload lastOfficiantSync;
    private static VRPayloads.GiftSyncPayload lastGiftSync;
    private static VRPayloads.RegistrySyncPayload lastRegistrySync;

    private static OfficiantScreen activeOfficiantScreen;
    private static GiftExchangeScreen activeGiftScreen;
    private static RegistryBoardScreen activeRegistryScreen;

    public static void setActiveOfficiantScreen(OfficiantScreen screen) {
        activeOfficiantScreen = screen;
    }

    public static void setActiveGiftScreen(GiftExchangeScreen screen) {
        activeGiftScreen = screen;
    }

    public static void setActiveRegistryScreen(RegistryBoardScreen screen) {
        activeRegistryScreen = screen;
    }

    public static VRPayloads.OfficiantSyncPayload getLastOfficiantSync() {
        return lastOfficiantSync;
    }

    public static VRPayloads.GiftSyncPayload getLastGiftSync() {
        return lastGiftSync;
    }

    public static VRPayloads.RegistrySyncPayload getLastRegistrySync() {
        return lastRegistrySync;
    }

    @Override
    public void onInitializeClient() {
        GuideBookItem.clientOpener = () -> Minecraft.getInstance().gui.setScreen(new RelationsRecipeScreen());
        MenuScreens.register(MRRegistries.OFFICIANT_SCREEN_HANDLER, OfficiantScreen::new);
        MenuScreens.register(MRRegistries.GIFT_EXCHANGE_SCREEN_HANDLER, GiftExchangeScreen::new);
        MenuScreens.register(MRRegistries.REGISTRY_BOARD_SCREEN_HANDLER, RegistryBoardScreen::new);

        ClientPlayNetworking.registerGlobalReceiver(VRPayloads.OfficiantSyncPayload.TYPE, (payload, ctx) ->
                ctx.client().execute(() -> {
                    lastOfficiantSync = payload;
                    if (activeOfficiantScreen != null) {
                        activeOfficiantScreen.applySync(payload);
                    }
                })
        );

        ClientPlayNetworking.registerGlobalReceiver(VRPayloads.GiftSyncPayload.TYPE, (payload, ctx) ->
                ctx.client().execute(() -> {
                    lastGiftSync = payload;
                    if (activeGiftScreen != null) {
                        activeGiftScreen.applySync(payload);
                    }
                })
        );

        ClientPlayNetworking.registerGlobalReceiver(VRPayloads.RegistrySyncPayload.TYPE, (payload, ctx) ->
                ctx.client().execute(() -> {
                    lastRegistrySync = payload;
                    if (activeRegistryScreen != null) {
                        activeRegistryScreen.applySync(payload);
                    }
                })
        );
    }
}
