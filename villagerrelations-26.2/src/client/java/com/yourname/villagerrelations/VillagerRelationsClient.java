package com.yourname.villagerrelations;

import com.yourname.villagerrelations.registry.MRRegistries;
import com.yourname.villagerrelations.screen.GiftExchangeScreen;
import com.yourname.villagerrelations.screen.OfficiantScreen;
import com.yourname.villagerrelations.screen.RegistryBoardScreen;
import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.gui.screens.MenuScreens;

/**
 * Client entrypoint registering screens and overlay configuration (Sec. 1).
 */
public class VillagerRelationsClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        MenuScreens.register(MRRegistries.OFFICIANT_SCREEN_HANDLER, OfficiantScreen::new);
        MenuScreens.register(MRRegistries.GIFT_EXCHANGE_SCREEN_HANDLER, GiftExchangeScreen::new);
        MenuScreens.register(MRRegistries.REGISTRY_BOARD_SCREEN_HANDLER, RegistryBoardScreen::new);
    }
}
