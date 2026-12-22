package com.example.villagergender;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public final class VillagerGenderConfig {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path CONFIG_PATH =
            FabricLoader.getInstance().getConfigDir().resolve(VillagerGenderMod.MOD_ID + ".json");

    public int femaleSpawnPercent = 50;
    public boolean enableCustomNames = true;
    public boolean enableSurnames = true;
    public boolean enableFemaleVoicePitch = true;
    public float femaleVoicePitchScale = 1.18F;
    public boolean requireOppositeGenderToBreed = true;
    public boolean avoidCloseRelativeBreeding = true;
    public int twinChancePercent = 8;
    public String nameCulture = "english";

    private static VillagerGenderConfig instance = new VillagerGenderConfig();

    public static VillagerGenderConfig get() {
        return instance;
    }

    public static void load() {
        if (Files.exists(CONFIG_PATH)) {
            try {
                VillagerGenderConfig loaded = GSON.fromJson(Files.readString(CONFIG_PATH), VillagerGenderConfig.class);
                if (loaded != null) {
                    instance = loaded;
                }
            } catch (IOException | RuntimeException ex) {
                VillagerGenderMod.LOGGER.warn("Could not read {}, using defaults", CONFIG_PATH, ex);
            }
        }
        save();
    }

    public static void save() {
        try {
            Files.createDirectories(CONFIG_PATH.getParent());
            Files.writeString(CONFIG_PATH, GSON.toJson(instance));
        } catch (IOException ex) {
            VillagerGenderMod.LOGGER.warn("Could not save {}", CONFIG_PATH, ex);
        }
    }
}
