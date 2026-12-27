package com.yourname.villagerrelations.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.yourname.villagerrelations.VillagerRelations;
import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Config schema matching Specification Sec. 16 (config/villagerrelations.json).
 */
public class VRConfig {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path CONFIG_PATH = FabricLoader.getInstance()
            .getConfigDir().resolve("villagerrelations.json");

    private static VRConfig INSTANCE = createDefault();

    public AffectionConfig affection = new AffectionConfig();
    public Map<String, Integer> gifts = defaultGifts();
    public DivorceConfig divorce = new DivorceConfig();
    public MourningConfig mourning = new MourningConfig();
    public StandingConfig standing = new StandingConfig();
    public ElectionsConfig elections = new ElectionsConfig();
    public ClientConfig client = new ClientConfig();
    public GuideBookConfig guideBook = new GuideBookConfig();

    public static class AffectionConfig {
        public int courtingThreshold = 60;
        public int engagementThreshold = 85;
        public int decayPerDayIfInactive = 1;
        public int inactivityDaysBeforeDecay = 3;
    }

    public static class DivorceConfig {
        public int lowAffectionThreshold = 10;
        public int daysBeforeAutoDivorce = 7;
        public int standingPenalty = 5;
    }

    public static class MourningConfig {
        public int durationTicks = 24000;
        public int workSpeedDebuffPercent = 20;
    }

    public static class StandingConfig {
        public int workDailyGain = 1;
        public int marriageBonus = 10;
        public int childRaisedBonus = 15;
        public int idleDailyPenalty = 1;
        public int minStandingToCourt = 0;
        public int minStandingForWeddingGuest = 0;
        public int minStandingForElder = 10;
        public int raidDefenseBonusPerHit = 1;
        public int raidDefenseCapPerRaid = 5;
    }

    public static class ElectionsConfig {
        public int minStandingToRun = 20;
        public int votingWindowTicks = 200;
        public int mayorDecreeCooldownTicks = 24000;
        public int registryRefreshIntervalTicks = 200;
        public int minPlayerStandingToCallElection = 30;
    }

    public static class ClientConfig {
        public boolean showRelationshipIcons = true;
        public boolean showAffectionTooltip = false;
    }

    public static class GuideBookConfig {
        public boolean giveOnFirstJoin = true;
    }

    private static Map<String, Integer> defaultGifts() {
        Map<String, Integer> map = new LinkedHashMap<>();
        map.put("minecraft:poppy", 8);
        map.put("minecraft:cake", 15);
        map.put("minecraft:emerald", 5);
        map.put("minecraft:enchanted_book", 20);
        map.put("minecraft:netherite_scrap", 30);
        return map;
    }

    public static VRConfig createDefault() {
        return new VRConfig();
    }

    public static VRConfig get() {
        return INSTANCE;
    }

    public static void load() {
        if (Files.exists(CONFIG_PATH)) {
            try (Reader reader = Files.newBufferedReader(CONFIG_PATH)) {
                VRConfig loaded = GSON.fromJson(reader, VRConfig.class);
                if (loaded != null) {
                    INSTANCE = loaded;
                    INSTANCE.sanitize();
                    return;
                }
            } catch (Exception e) {
                VillagerRelations.LOGGER.error("Failed to load villagerrelations.json, using defaults", e);
            }
        }
        INSTANCE = createDefault();
        save();
    }

    public static void save() {
        try {
            Files.createDirectories(CONFIG_PATH.getParent());
            try (Writer writer = Files.newBufferedWriter(CONFIG_PATH)) {
                GSON.toJson(INSTANCE, writer);
            }
        } catch (IOException e) {
            VillagerRelations.LOGGER.error("Failed to save villagerrelations.json", e);
        }
    }

    private void sanitize() {
        if (affection == null) affection = new AffectionConfig();
        if (gifts == null || gifts.isEmpty()) gifts = defaultGifts();
        if (divorce == null) divorce = new DivorceConfig();
        if (mourning == null) mourning = new MourningConfig();
        if (standing == null) standing = new StandingConfig();
        if (elections == null) elections = new ElectionsConfig();
        if (client == null) client = new ClientConfig();
        if (guideBook == null) guideBook = new GuideBookConfig();
        affection.courtingThreshold = Math.max(1, Math.min(100, affection.courtingThreshold));
        affection.engagementThreshold = Math.max(affection.courtingThreshold, Math.min(100, affection.engagementThreshold));
    }
}
