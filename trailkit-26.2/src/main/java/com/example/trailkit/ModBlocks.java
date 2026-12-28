package com.example.trailkit;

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
import net.minecraft.world.level.material.MapColor;

public final class ModBlocks {
    public static final ResourceKey<Block> DEPOSIT_LECTERN_KEY = blockKey("deposit_lectern");
    public static final ResourceKey<Block> PICNIC_BLANKET_KEY = blockKey("picnic_blanket");

    public static final Block DEPOSIT_LECTERN = registerBlock(
        DEPOSIT_LECTERN_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(DEPOSIT_LECTERN_KEY).strength(2.2f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block PICNIC_BLANKET = registerBlock(
        PICNIC_BLANKET_KEY,
        new Block(BlockBehaviour.Properties.of().setId(PICNIC_BLANKET_KEY).mapColor(MapColor.COLOR_RED).strength(0.6f).noOcclusion().sound(SoundType.WOOL))
    );

    public static final Item DEPOSIT_LECTERN_ITEM = registerBlockItem("deposit_lectern", DEPOSIT_LECTERN);
    public static final Item PICNIC_BLANKET_ITEM = registerBlockItem("picnic_blanket", PICNIC_BLANKET);

    public static final ResourceKey<Item> TOOLBELT_KEY = itemKey("toolbelt");
    public static final Item TOOLBELT = Registry.register(
        BuiltInRegistries.ITEM,
        TOOLBELT_KEY,
        new ToolbeltItem(new Item.Properties().setId(TOOLBELT_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> TIMBER_SAW_KEY = itemKey("timber_saw");
    public static final Item TIMBER_SAW = Registry.register(
        BuiltInRegistries.ITEM,
        TIMBER_SAW_KEY,
        new TimberSawItem(new Item.Properties().setId(TIMBER_SAW_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> LEAF_RAKE_KEY = itemKey("leaf_rake");
    public static final Item LEAF_RAKE = Registry.register(
        BuiltInRegistries.ITEM,
        LEAF_RAKE_KEY,
        new LeafRakeItem(new Item.Properties().setId(LEAF_RAKE_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> POCKET_SATCHEL_KEY = itemKey("pocket_satchel");
    public static final Item POCKET_SATCHEL = Registry.register(
        BuiltInRegistries.ITEM,
        POCKET_SATCHEL_KEY,
        new PocketSatchelItem(new Item.Properties().setId(POCKET_SATCHEL_KEY).stacksTo(1))
    );

    public static final ResourceKey<Item> ROASTING_STICK_KEY = itemKey("roasting_stick");
    public static final Item ROASTING_STICK = Registry.register(
        BuiltInRegistries.ITEM,
        ROASTING_STICK_KEY,
        new RoastingStickItem(new Item.Properties().setId(ROASTING_STICK_KEY).stacksTo(16))
    );

    public static final ResourceKey<Item> THERMOS_FLASK_KEY = itemKey("thermos_flask");
    public static final Item THERMOS_FLASK = Registry.register(
        BuiltInRegistries.ITEM,
        THERMOS_FLASK_KEY,
        new ThermosFlaskItem(new Item.Properties().setId(THERMOS_FLASK_KEY).stacksTo(1))
    );

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            TrailKitMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + TrailKitMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(TOOLBELT))
                .displayItems((parameters, output) -> {
                    output.accept(DEPOSIT_LECTERN_ITEM);
                    output.accept(PICNIC_BLANKET_ITEM);
                    output.accept(TOOLBELT);
                    output.accept(TIMBER_SAW);
                    output.accept(LEAF_RAKE);
                    output.accept(POCKET_SATCHEL);
                    output.accept(ROASTING_STICK);
                    output.accept(THERMOS_FLASK);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(DEPOSIT_LECTERN_ITEM);
            entries.accept(PICNIC_BLANKET_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(TOOLBELT);
            entries.accept(TIMBER_SAW);
            entries.accept(LEAF_RAKE);
            entries.accept(POCKET_SATCHEL);
            entries.accept(ROASTING_STICK);
            entries.accept(THERMOS_FLASK);
        });
    }

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, TrailKitMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, TrailKitMod.id(name));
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
