package com.example.golemfamily.client;

import com.example.golemfamily.GolemFamilyMod;
import net.fabricmc.api.ClientModInitializer;
import net.minecraft.resources.Identifier;

public class GolemFamilyClient implements ClientModInitializer {
    public static final Identifier MALE_TEXTURE =
            Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/male.png");
    public static final Identifier FEMALE_TEXTURE =
            Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/female.png");
    public static final Identifier BABY_TEXTURE =
            Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "textures/entity/iron_golem/baby.png");

    @Override
    public void onInitializeClient() {
        GolemFamilyMod.LOGGER.info("Registered male, female, and baby Iron Golem textures.");
    }
}
