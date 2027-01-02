package com.example.golemfamily;

import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockBehaviour;

import java.util.ArrayList;
import java.util.List;

/**
 * Registers the 3 balanced mixed-ore alloy blocks & ingots (Bronze, Rose Gold, Starforge)
 * plus the Golem Command Baton tool.
 */
public final class GolemAlloyRegistry {
    public static Block BRONZE_BLOCK;
    public static Block ROSE_GOLD_BLOCK;
    public static Block STARFORGE_BLOCK;

    public static Item BRONZE_BLOCK_ITEM;
    public static Item ROSE_GOLD_BLOCK_ITEM;
    public static Item STARFORGE_BLOCK_ITEM;

    public static Item BRONZE_INGOT;
    public static Item ROSE_GOLD_INGOT;
    public static Item STARFORGE_INGOT;

    public static Item COMMAND_BATON;

    public static final List<Item> ALL_ITEMS = new ArrayList<>();

    private GolemAlloyRegistry() {}

    public static void register() {
        if (!ALL_ITEMS.isEmpty()) return;

        BRONZE_BLOCK = registerBlock("bronze_block", BlockBehaviour.Properties.ofFullCopy(Blocks.IRON_BLOCK).strength(4.5f, 6.0f));
        ROSE_GOLD_BLOCK = registerBlock("rose_gold_block", BlockBehaviour.Properties.ofFullCopy(Blocks.GOLD_BLOCK).strength(4.0f, 6.0f));
        STARFORGE_BLOCK = registerBlock("starforge_block", BlockBehaviour.Properties.ofFullCopy(Blocks.NETHERITE_BLOCK).strength(8.0f, 1200.0f).lightLevel(s -> 8));

        BRONZE_BLOCK_ITEM = registerBlockItem("bronze_block", BRONZE_BLOCK);
        ROSE_GOLD_BLOCK_ITEM = registerBlockItem("rose_gold_block", ROSE_GOLD_BLOCK);
        STARFORGE_BLOCK_ITEM = registerBlockItem("starforge_block", STARFORGE_BLOCK);

        BRONZE_INGOT = registerSimpleItem("bronze_ingot");
        ROSE_GOLD_INGOT = registerSimpleItem("rose_gold_ingot");
        STARFORGE_INGOT = registerSimpleItem("starforge_ingot");

        COMMAND_BATON = registerBaton("golem_command_baton");
    }

    private static Block registerBlock(String name, BlockBehaviour.Properties props) {
        ResourceKey<Block> key = ResourceKey.create(Registries.BLOCK, Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, name));
        return Registry.register(BuiltInRegistries.BLOCK, key, new Block(props.setId(key)));
    }

    private static Item registerBlockItem(String name, Block block) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, name));
        Item item = Registry.register(BuiltInRegistries.ITEM, key, new BlockItem(block, new Item.Properties().setId(key).useBlockDescriptionPrefix()));
        ALL_ITEMS.add(item);
        return item;
    }

    private static Item registerSimpleItem(String name) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, name));
        Item item = Registry.register(BuiltInRegistries.ITEM, key, new Item(new Item.Properties().setId(key)));
        ALL_ITEMS.add(item);
        return item;
    }

    private static Item registerBaton(String name) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, Identifier.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, name));
        Item item = Registry.register(BuiltInRegistries.ITEM, key, new GolemCommandBatonItem(new Item.Properties().setId(key).stacksTo(1)));
        ALL_ITEMS.add(item);
        return item;
    }
}
