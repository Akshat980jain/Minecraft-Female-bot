package com.example.villagergender.item;

import com.example.villagergender.VillagerGenderMod;
import net.minecraft.resources.Identifier;

/**
 * Dedicated Male and Female villager spawn egg identifiers & hex colors.
 * Wire into BuiltInRegistries.ITEM with your MC 26.2 SpawnEggItem constructor.
 */
public final class VillagerSpawnEggs {
    public static final Identifier MALE_EGG_ID = VillagerGenderMod.id("male_villager_spawn_egg");
    public static final Identifier FEMALE_EGG_ID = VillagerGenderMod.id("female_villager_spawn_egg");
    public static final int MALE_PRIMARY_COLOR = 0x563C33;
    public static final int MALE_SECONDARY_COLOR = 0x7CB5EC;
    public static final int FEMALE_PRIMARY_COLOR = 0x6D4C33;
    public static final int FEMALE_SECONDARY_COLOR = 0xF4A4C0;

    private VillagerSpawnEggs() {}
}
