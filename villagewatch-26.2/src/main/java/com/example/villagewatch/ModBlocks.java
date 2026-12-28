package com.example.villagewatch;

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;

public final class ModBlocks {
    public static final ResourceKey<Block> GUARD_POST_KEY = blockKey("guard_post");
    public static final ResourceKey<Block> TRAINING_DUMMY_KEY = blockKey("training_dummy");
    public static final ResourceKey<Block> HEARTH_KETTLE_KEY = blockKey("hearth_kettle");
    public static final ResourceKey<Block> NOTICE_BOARD_KEY = blockKey("notice_board");

    public static final Block GUARD_POST = registerBlock(
        GUARD_POST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(GUARD_POST_KEY).strength(2.6f).noOcclusion().lightLevel(state -> 12).sound(SoundType.WOOD))
    );
    public static final Block TRAINING_DUMMY = registerBlock(
        TRAINING_DUMMY_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.HAY_BLOCK).setId(TRAINING_DUMMY_KEY).strength(1.6f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block HEARTH_KETTLE = registerBlock(
        HEARTH_KETTLE_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.CAULDRON).setId(HEARTH_KETTLE_KEY).strength(2.5f).noOcclusion().lightLevel(state -> 13).sound(SoundType.METAL))
    );
    public static final Block NOTICE_BOARD = registerBlock(
        NOTICE_BOARD_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(NOTICE_BOARD_KEY).strength(2.0f).noOcclusion().sound(SoundType.WOOD))
    );

    public static final Item GUARD_POST_ITEM = registerBlockItem("guard_post", GUARD_POST);
    public static final Item TRAINING_DUMMY_ITEM = registerBlockItem("training_dummy", TRAINING_DUMMY);
    public static final Item HEARTH_KETTLE_ITEM = registerBlockItem("hearth_kettle", HEARTH_KETTLE);
    public static final Item NOTICE_BOARD_ITEM = registerBlockItem("notice_board", NOTICE_BOARD);

    public static final ResourceKey<Item> WATCH_HORN_KEY = itemKey("watch_horn");
    public static final Item WATCH_HORN = Registry.register(
        BuiltInRegistries.ITEM,
        WATCH_HORN_KEY,
        new WatchHornItem(new Item.Properties().setId(WATCH_HORN_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> HEARTH_STEW_KEY = itemKey("hearth_stew");
    public static final Item HEARTH_STEW = Registry.register(
        BuiltInRegistries.ITEM,
        HEARTH_STEW_KEY,
        new HearthStewItem(new Item.Properties().setId(HEARTH_STEW_KEY).stacksTo(16))
    );

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            VillageWatchMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + VillageWatchMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(GUARD_POST_ITEM))
                .displayItems((parameters, output) -> {
                    output.accept(GUARD_POST_ITEM);
                    output.accept(TRAINING_DUMMY_ITEM);
                    output.accept(HEARTH_KETTLE_ITEM);
                    output.accept(NOTICE_BOARD_ITEM);
                    output.accept(WATCH_HORN);
                    output.accept(HEARTH_STEW);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(GUARD_POST_ITEM);
            entries.accept(TRAINING_DUMMY_ITEM);
            entries.accept(HEARTH_KETTLE_ITEM);
            entries.accept(NOTICE_BOARD_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(WATCH_HORN);
            entries.accept(HEARTH_STEW);
        });
    }

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, VillageWatchMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, VillageWatchMod.id(name));
    }

    private static Block registerBlock(ResourceKey<Block> key, Block block) {
        return Registry.register(BuiltInRegistries.BLOCK, key, block);
    }

    private static Item registerBlockItem(String name, Block block) {
        ResourceKey<Item> key = itemKey(name);
        return Registry.register(
            BuiltInRegistries.ITEM,
            key,
            new BlockItem(block, new Item.Properties().useBlockDescriptionPrefix().setId(key))
        );
    }
}
