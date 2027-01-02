package com.example.golemfamily;

import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;
import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Registers all 210 Ore & Alloy Golem Spawn Eggs:
 * - 70 Core eggs (50/50 Male/Female, Sneak+use = Female) in "Golem Family" & vanilla Spawn Eggs tab.
 * - 70 Male + 70 Female dedicated eggs in "Golem Family · M/F Eggs".
 */
public final class GolemSpawnEggs {
    private static final Map<String, Item> BY_ID = new LinkedHashMap<>();
    private static final List<Item> CORE_EGGS = new ArrayList<>(70);
    private static final List<Item> GENDERED_EGGS = new ArrayList<>(140);
    public static CreativeModeTab MOD_TAB;
    public static CreativeModeTab GENDERED_TAB;

    private GolemSpawnEggs() {}

    public static String eggItemId(GolemOre ore, GolemSize size, boolean isBaby) {
        if (isBaby) return "baby_" + ore.id + "_golem_spawn_egg";
        if (size == GolemSize.REGULAR) return ore.id + "_golem_spawn_egg";
        return size.id + "_" + ore.id + "_golem_spawn_egg";
    }

    public static String genderedEggItemId(GolemOre ore, GolemSize size, boolean isBaby, GolemGender gender) {
        String base = eggItemId(ore, size, isBaby);
        return (gender == GolemGender.FEMALE ? "female_" : "male_") + base;
    }

    public static Item get(GolemOre ore, GolemSize size, boolean isBaby) {
        return BY_ID.get(eggItemId(ore, size, isBaby));
    }

    public static Item getGendered(GolemOre ore, GolemSize size, boolean isBaby, GolemGender gender) {
        return BY_ID.get(genderedEggItemId(ore, size, isBaby, gender));
    }

    public static List<Item> all() {
        return CORE_EGGS;
    }

    public static List<Item> allGendered() {
        return GENDERED_EGGS;
    }

    public static void register() {
        if (!CORE_EGGS.isEmpty()) return;

        // 1) Core 55 eggs (Baby 11 + Adult 44)
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(eggItemId(ore, GolemSize.REGULAR, true), ore, GolemSize.REGULAR, GolemLifeStage.BABY, null, CORE_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(eggItemId(ore, size, false), ore, size, GolemLifeStage.ADULT, null, CORE_EGGS);
            }
        }

        // 2) Dedicated Male 55 eggs (Baby 11 + Adult 44)
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(genderedEggItemId(ore, GolemSize.REGULAR, true, GolemGender.MALE), ore, GolemSize.REGULAR, GolemLifeStage.BABY, GolemGender.MALE, GENDERED_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(genderedEggItemId(ore, size, false, GolemGender.MALE), ore, size, GolemLifeStage.ADULT, GolemGender.MALE, GENDERED_EGGS);
            }
        }

        // 3) Dedicated Female 55 eggs (Baby 11 + Adult 44)
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(genderedEggItemId(ore, GolemSize.REGULAR, true, GolemGender.FEMALE), ore, GolemSize.REGULAR, GolemLifeStage.BABY, GolemGender.FEMALE, GENDERED_EGGS);
        }
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(genderedEggItemId(ore, size, false, GolemGender.FEMALE), ore, size, GolemLifeStage.ADULT, GolemGender.FEMALE, GENDERED_EGGS);
            }
        }

        Item tabIcon = get(GolemOre.DIAMOND, GolemSize.REGULAR, false);
        MOD_TAB = Registry.register(
                BuiltInRegistries.CREATIVE_MODE_TAB,
                Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "main"),
                FabricCreativeModeTab.builder()
                        .title(Component.translatable("itemGroup." + GolemFamilyMod.MOD_ID + ".main"))
                        .icon(() -> new ItemStack(tabIcon != null ? tabIcon : CORE_EGGS.get(0)))
                        .displayItems((parameters, output) -> {
                            GolemAlloyRegistry.ALL_ITEMS.forEach(output::accept);
                            CORE_EGGS.forEach(output::accept);
                        })
                        .build()
        );

        Item genderedIcon = getGendered(GolemOre.DIAMOND, GolemSize.REGULAR, false, GolemGender.FEMALE);
        GENDERED_TAB = Registry.register(
                BuiltInRegistries.CREATIVE_MODE_TAB,
                Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "gendered"),
                FabricCreativeModeTab.builder()
                        .title(Component.translatable("itemGroup." + GolemFamilyMod.MOD_ID + ".gendered"))
                        .icon(() -> new ItemStack(genderedIcon != null ? genderedIcon : GENDERED_EGGS.get(0)))
                        .displayItems((parameters, output) -> GENDERED_EGGS.forEach(output::accept))
                        .build()
        );

        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.SPAWN_EGGS).register(entries -> {
            for (Item egg : CORE_EGGS) {
                entries.accept(egg);
            }
        });
    }

    private static void registerEgg(
            String path,
            GolemOre ore,
            GolemSize size,
            GolemLifeStage stage,
            GolemGender forcedGender,
            List<Item> bucket
    ) {
        ResourceKey<Item> key = ResourceKey.create(
                Registries.ITEM,
                Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, path)
        );
        Item item = Registry.register(
                BuiltInRegistries.ITEM,
                key,
                new GolemSpawnEggItem(new Item.Properties().setId(key), ore, size, stage, forcedGender)
        );
        BY_ID.put(path, item);
        bucket.add(item);
    }
}
