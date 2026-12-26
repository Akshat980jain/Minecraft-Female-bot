package com.example.villagergender.client;

import com.example.villagergender.VillagerGenderMod;
import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.Minecraft;
import net.minecraft.resources.Identifier;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class VillagerGenderClient implements ClientModInitializer {
    private static final Map<Identifier, Identifier> RESOLVED_TEXTURE_CACHE = new ConcurrentHashMap<>();

    /**
     * Female base texture fallback:
     * assets/villagergender/textures/entity/villager/female/base.png
     */
    public static final Identifier FEMALE_BASE_TEXTURE =
            VillagerGenderMod.id("textures/entity/villager/female/base.png");

    public static final Identifier FEMALE_BABY_TEXTURE =
            VillagerGenderMod.id("textures/entity/villager/female/baby.png");

    public static final Identifier MALE_BABY_TEXTURE =
            VillagerGenderMod.id("textures/entity/villager/male/baby.png");

    public static final List<Identifier> FEMALE_VARIANT_TEXTURES = List.of(
            VillagerGenderMod.id("textures/entity/villager/female/variants/female_1.png"),
            VillagerGenderMod.id("textures/entity/villager/female/variants/female_2.png"),
            VillagerGenderMod.id("textures/entity/villager/female/variants/female_3.png"),
            VillagerGenderMod.id("textures/entity/villager/female/variants/female_4.png")
    );

    public static final List<Identifier> MALE_VARIANT_TEXTURES = List.of(
            VillagerGenderMod.id("textures/entity/villager/male/variants/male_1.png"),
            VillagerGenderMod.id("textures/entity/villager/male/variants/male_2.png"),
            VillagerGenderMod.id("textures/entity/villager/male/variants/male_3.png")
    );

    public static final Map<String, Identifier> FEMALE_PROFESSION_TEXTURES = Map.of(
            "farmer", VillagerGenderMod.id("textures/entity/villager/female/profession/farmer.png"),
            "librarian", VillagerGenderMod.id("textures/entity/villager/female/profession/librarian.png"),
            "cleric", VillagerGenderMod.id("textures/entity/villager/female/profession/cleric.png"),
            "armorer", VillagerGenderMod.id("textures/entity/villager/female/profession/blacksmith.png"),
            "fletcher", VillagerGenderMod.id("textures/entity/villager/female/profession/fletcher.png")
    );

    public static boolean hasTextureResource(Identifier candidate) {
        if (candidate == null) return false;
        try {
            Minecraft mc = Minecraft.getInstance();
            return mc != null && mc.getResourceManager().getResource(candidate).isPresent();
        } catch (RuntimeException ignored) {
            return false;
        }
    }

    public static Identifier resolveTexture(Identifier candidate) {
        if (candidate == null || FEMALE_BASE_TEXTURE.equals(candidate)) {
            return FEMALE_BASE_TEXTURE;
        }
        return RESOLVED_TEXTURE_CACHE.computeIfAbsent(candidate, id ->
                hasTextureResource(id) ? id : FEMALE_BASE_TEXTURE);
    }

    /**
     * Biome-specific female villager robes bundled under:
     * assets/villagergender/textures/entity/villager/female/biome/<biome>.png
     */
    public static final Map<String, Identifier> FEMALE_BIOME_TEXTURES = Map.of(
            "plains", VillagerGenderMod.id("textures/entity/villager/female/biome/plains.png"),
            "desert", VillagerGenderMod.id("textures/entity/villager/female/biome/desert.png"),
            "jungle", VillagerGenderMod.id("textures/entity/villager/female/biome/jungle.png"),
            "savanna", VillagerGenderMod.id("textures/entity/villager/female/biome/savanna.png"),
            "snow", VillagerGenderMod.id("textures/entity/villager/female/biome/snow.png"),
            "swamp", VillagerGenderMod.id("textures/entity/villager/female/biome/swamp.png"),
            "taiga", VillagerGenderMod.id("textures/entity/villager/female/biome/taiga.png")
    );

    public static Identifier getFemaleTexture(String biomeKey) {
        if (biomeKey == null || biomeKey.isEmpty()) {
            return FEMALE_BASE_TEXTURE;
        }
        String normalized = "snowy".equals(biomeKey) ? "snow" : biomeKey.toLowerCase();
        return resolveTexture(FEMALE_BIOME_TEXTURES.getOrDefault(normalized, FEMALE_BASE_TEXTURE));
    }

    @Override
    public void onInitializeClient() {
        RESOLVED_TEXTURE_CACHE.clear();
        VillagerGenderMod.LOGGER.info("Client initialized; biome switching=ON, female variants=4, baby skins=boy+girl");
    }
}
