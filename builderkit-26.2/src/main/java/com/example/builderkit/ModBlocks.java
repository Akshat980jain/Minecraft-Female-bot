package com.example.builderkit;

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
    public static final ResourceKey<Block> MARKER_POST_KEY = blockKey("marker_post");
    public static final ResourceKey<Block> LANTERN_POLE_KEY = blockKey("lantern_pole");

    public static final Block MARKER_POST = registerBlock(
        MARKER_POST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(MARKER_POST_KEY).strength(1.5f).noOcclusion().lightLevel(state -> 4).sound(SoundType.WOOD))
    );
    public static final Block LANTERN_POLE = registerBlock(
        LANTERN_POLE_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.IRON_BARS).setId(LANTERN_POLE_KEY).strength(2.4f).noOcclusion().lightLevel(state -> 15).sound(SoundType.METAL))
    );

    public static final Item MARKER_POST_ITEM = registerBlockItem("marker_post", MARKER_POST);
    public static final Item LANTERN_POLE_ITEM = registerBlockItem("lantern_pole", LANTERN_POLE);

    public static final ResourceKey<Item> SYMMETRY_WAND_KEY = itemKey("symmetry_wand");
    public static final Item SYMMETRY_WAND = Registry.register(
        BuiltInRegistries.ITEM,
        SYMMETRY_WAND_KEY,
        new SymmetryWandItem(new Item.Properties().setId(SYMMETRY_WAND_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> TAPE_MEASURE_KEY = itemKey("tape_measure");
    public static final Item TAPE_MEASURE = Registry.register(
        BuiltInRegistries.ITEM,
        TAPE_MEASURE_KEY,
        new TapeMeasureItem(new Item.Properties().setId(TAPE_MEASURE_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> CHALK_STICK_KEY = itemKey("chalk_stick");
    public static final Item CHALK_STICK = Registry.register(
        BuiltInRegistries.ITEM,
        CHALK_STICK_KEY,
        new ChalkStickItem(new Item.Properties().setId(CHALK_STICK_KEY).stacksTo(16))
    );

    public static final ResourceKey<Item> MOSS_BRUSH_KEY = itemKey("moss_brush");
    public static final Item MOSS_BRUSH = Registry.register(
        BuiltInRegistries.ITEM,
        MOSS_BRUSH_KEY,
        new MossBrushItem(new Item.Properties().setId(MOSS_BRUSH_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> TORCH_LAUNCHER_KEY = itemKey("torch_launcher");
    public static final Item TORCH_LAUNCHER = Registry.register(
        BuiltInRegistries.ITEM,
        TORCH_LAUNCHER_KEY,
        new TorchLauncherItem(new Item.Properties().setId(TORCH_LAUNCHER_KEY).stacksTo(1))
    );

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            BuilderKitMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + BuilderKitMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(SYMMETRY_WAND))
                .displayItems((parameters, output) -> {
                    output.accept(MARKER_POST_ITEM);
                    output.accept(LANTERN_POLE_ITEM);
                    output.accept(SYMMETRY_WAND);
                    output.accept(TAPE_MEASURE);
                    output.accept(CHALK_STICK);
                    output.accept(MOSS_BRUSH);
                    output.accept(TORCH_LAUNCHER);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(MARKER_POST_ITEM);
            entries.accept(LANTERN_POLE_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(SYMMETRY_WAND);
            entries.accept(TAPE_MEASURE);
            entries.accept(CHALK_STICK);
            entries.accept(MOSS_BRUSH);
            entries.accept(TORCH_LAUNCHER);
        });
    }

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, BuilderKitMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, BuilderKitMod.id(name));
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
