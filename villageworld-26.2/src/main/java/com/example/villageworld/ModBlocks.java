package com.example.villageworld;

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
    public static final ResourceKey<Block> SURVEYORS_POST_KEY = blockKey("surveyors_post");
    public static final ResourceKey<Block> ROAD_LANTERN_KEY = blockKey("road_lantern");
    public static final ResourceKey<Block> DIRECTIONAL_SIGNPOST_KEY = blockKey("directional_signpost");
    public static final ResourceKey<Block> FEED_TROUGH_KEY = blockKey("feed_trough");

    public static final Block SURVEYORS_POST = registerBlock(
        SURVEYORS_POST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(SURVEYORS_POST_KEY).strength(2.4f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block ROAD_LANTERN = registerBlock(
        ROAD_LANTERN_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.LANTERN).setId(ROAD_LANTERN_KEY).strength(2.0f).noOcclusion().lightLevel(state -> 15).sound(SoundType.LANTERN))
    );
    public static final Block DIRECTIONAL_SIGNPOST = registerBlock(
        DIRECTIONAL_SIGNPOST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_FENCE).setId(DIRECTIONAL_SIGNPOST_KEY).strength(1.8f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block FEED_TROUGH = registerBlock(
        FEED_TROUGH_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.COMPOSTER).setId(FEED_TROUGH_KEY).strength(2.2f).noOcclusion().sound(SoundType.WOOD))
    );

    public static final Item SURVEYORS_POST_ITEM = registerBlockItem("surveyors_post", SURVEYORS_POST);
    public static final Item ROAD_LANTERN_ITEM = registerBlockItem("road_lantern", ROAD_LANTERN);
    public static final Item DIRECTIONAL_SIGNPOST_ITEM = registerBlockItem("directional_signpost", DIRECTIONAL_SIGNPOST);
    public static final Item FEED_TROUGH_ITEM = registerBlockItem("feed_trough", FEED_TROUGH);

    public static final ResourceKey<Item> UMBRELLA_KEY = itemKey("umbrella");
    public static final Item UMBRELLA = Registry.register(
        BuiltInRegistries.ITEM,
        UMBRELLA_KEY,
        new UmbrellaItem(new Item.Properties().setId(UMBRELLA_KEY).stacksTo(1))
    );

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, VillageWorldMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, VillageWorldMod.id(name));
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

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            VillageWorldMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + VillageWorldMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(SURVEYORS_POST_ITEM))
                .displayItems((parameters, output) -> {
                    output.accept(SURVEYORS_POST_ITEM);
                    output.accept(ROAD_LANTERN_ITEM);
                    output.accept(DIRECTIONAL_SIGNPOST_ITEM);
                    output.accept(FEED_TROUGH_ITEM);
                    output.accept(UMBRELLA);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(out -> {
            out.accept(SURVEYORS_POST_ITEM);
            out.accept(ROAD_LANTERN_ITEM);
            out.accept(DIRECTIONAL_SIGNPOST_ITEM);
            out.accept(FEED_TROUGH_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(out ->
            out.accept(UMBRELLA)
        );
    }
}
