package com.example.golemfamily;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class GolemFamilyMod implements ModInitializer {
    public static final String MOD_ID = "golemfamily";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static final double FEMALE_CHANCE = 0.50;
    public static final int PREGNANCY_DURATION_TICKS = 2400;
    public static final int GROWTH_DURATION_TICKS = 24000;
    public static final int IRON_COST_PER_BIRTH = 18;

    @Override
    public void onInitialize() {
        GolemAlloyRegistry.register();
        GolemSpawnEggs.register();
        GolemFamilyGuideBook.register();
        GolemVariantSummoner.register();
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
                GolemFamilyCommand.register(dispatcher)
        );
        LOGGER.info("[Golem Family & Builders] Loaded standalone mod id '{}' for MC 26.2.", MOD_ID);
    }
}
