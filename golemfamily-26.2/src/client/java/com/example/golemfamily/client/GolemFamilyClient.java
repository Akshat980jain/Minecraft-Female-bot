package com.example.golemfamily.client;

import com.example.golemfamily.GolemFamilyMod;
import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import net.fabricmc.api.ClientModInitializer;
import net.minecraft.resources.Identifier;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class GolemFamilyClient implements ClientModInitializer {
    public static final Identifier MALE_TEXTURE =
            Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/male.png");
    public static final Identifier FEMALE_TEXTURE =
            Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/female.png");
    public static final Identifier BABY_TEXTURE =
            Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/baby.png");

    private static final Map<String, Identifier> VARIANT_TEXTURE_CACHE = new ConcurrentHashMap<>();

    public static Identifier getVariantTexture(GolemOre ore, GolemGender gender, GolemLifeStage stage) {
        GolemOre safeOre = ore == null ? GolemOre.IRON : ore;
        boolean isBaby = stage == GolemLifeStage.BABY;
        boolean isFemale = !isBaby && gender == GolemGender.FEMALE;
        if (safeOre == GolemOre.IRON) {
            if (isBaby) return BABY_TEXTURE;
            return isFemale ? FEMALE_TEXTURE : MALE_TEXTURE;
        }
        String variant = isBaby ? "baby" : (isFemale ? "female" : "male");
        String key = safeOre.id + "_" + variant;
        return VARIANT_TEXTURE_CACHE.computeIfAbsent(key, k ->
                Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/variants/" + k + ".png")
        );
    }

    @Override
    public void onInitializeClient() {
        GolemFamilyMod.LOGGER.info("Registered male, female, and baby Iron Golem textures across {} ore variants.", GolemOre.values().length);
    }
}
