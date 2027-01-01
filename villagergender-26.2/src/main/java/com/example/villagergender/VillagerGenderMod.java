package com.example.villagergender;

import net.fabricmc.api.ModInitializer;
import net.minecraft.resources.Identifier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class VillagerGenderMod implements ModInitializer {
    public static final String MOD_ID = "villagergender";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    /** NBT key saved via ValueOutput / loaded via ValueInput in Minecraft 26.2. */
    public static final String NBT_GENDER_KEY = "Gender";

    /** NBT key storing the villager's assigned first name. */
    public static final String NBT_NAME_KEY = "GenderName";

    /** NBT key storing the villager's inherited family surname. */
    public static final String NBT_SURNAME_KEY = "GenderSurname";

    /** Probability (0.0 - 1.0) that a newly spawned villager is assigned FEMALE. */
    public static final double FEMALE_SPAWN_CHANCE = 0.50;

    /** Voice pitch multiplier applied to female villagers (clamped safely to avoid chipmunk audio). */
    public static final float FEMALE_VOICE_PITCH_SCALE = 1.18F;

    public static final int MALE_NAMETAG_COLOR = 0x7CB5EC;
    public static final int FEMALE_NAMETAG_COLOR = 0xF4A4C0;

    public static final double TWIN_SPAWN_CHANCE = 0.08;

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        VillagerGenderConfig.load();
        VillagerGenderCommand.register();
        VillagerGenderGuideBook.register();
        LOGGER.info("Initialized {} (female spawn chance: {}%, culture: english)", MOD_ID, (int) (FEMALE_SPAWN_CHANCE * 100));
    }
}
