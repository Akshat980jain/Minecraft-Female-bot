package com.example.golemfamily;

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
 * Registers all 55 Ore Golem Spawn Eggs (11 ores × Baby, Small, Regular, Big, Large)
 * plus a dedicated "Golem Family" Creative tab and entries in the vanilla Spawn Eggs tab.
 */
public final class GolemSpawnEggs {
    private static final Map<String, Item> BY_ID = new LinkedHashMap<>();
    private static final List<Item> ALL = new ArrayList<>(55);
    public static CreativeModeTab MOD_TAB;

    private GolemSpawnEggs() {}

    public static String eggItemId(GolemOre ore, GolemSize size, boolean isBaby) {
        if (isBaby) return "baby_" + ore.id + "_golem_spawn_egg";
        if (size == GolemSize.REGULAR) return ore.id + "_golem_spawn_egg";
        return size.id + "_" + ore.id + "_golem_spawn_egg";
    }

    public static Item get(GolemOre ore, GolemSize size, boolean isBaby) {
        return BY_ID.get(eggItemId(ore, size, isBaby));
    }

    public static List<Item> all() {
        return ALL;
    }

    public static void register() {
        if (!ALL.isEmpty()) return;

        // 1) Baby Ore Golems (11)
        for (GolemOre ore : GolemOre.values()) {
            registerEgg(eggItemId(ore, GolemSize.REGULAR, true), ore, GolemSize.REGULAR, GolemLifeStage.BABY);
        }
        // 2) Small, Regular, Big, Large Adult Ore Golems (44)
        for (GolemSize size : GolemSize.values()) {
            for (GolemOre ore : GolemOre.values()) {
                registerEgg(eggItemId(ore, size, false), ore, size, GolemLifeStage.ADULT);
            }
        }

        Item tabIcon = get(GolemOre.DIAMOND, GolemSize.REGULAR, false);
        MOD_TAB = Registry.register(
                BuiltInRegistries.CREATIVE_MODE_TAB,
                Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, "main"),
                FabricCreativeModeTab.builder()
                        .title(Component.translatable("itemGroup." + GolemFamilyMod.MOD_ID + ".main"))
                        .icon(() -> new ItemStack(tabIcon != null ? tabIcon : ALL.get(0)))
                        .displayItems((parameters, output) -> ALL.forEach(output::accept))
                        .build()
        );

        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.SPAWN_EGGS).register(entries -> {
            for (Item egg : ALL) {
                entries.accept(egg);
            }
        });
    }

    private static void registerEgg(String path, GolemOre ore, GolemSize size, GolemLifeStage stage) {
        ResourceKey<Item> key = ResourceKey.create(
                Registries.ITEM,
                Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, path)
        );
        Item item = Registry.register(
                BuiltInRegistries.ITEM,
                key,
                new GolemSpawnEggItem(new Item.Properties().setId(key), ore, size, stage)
        );
        BY_ID.put(path, item);
        ALL.add(item);
    }
}
