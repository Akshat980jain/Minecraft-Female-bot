package com.example.grandarchitect;

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.fabricmc.fabric.api.object.builder.v1.block.entity.FabricBlockEntityTypeBuilder;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;

public final class ModBlocks {
    public static final ResourceKey<Block> DRAFTING_TABLE_KEY = ResourceKey.create(Registries.BLOCK, GrandArchitectMod.id("drafting_table"));
    public static final ResourceKey<Block> SUPPLY_DEPOT_KEY = ResourceKey.create(Registries.BLOCK, GrandArchitectMod.id("supply_depot"));
    public static final ResourceKey<Item> ARCHITECT_CODEX_KEY = ResourceKey.create(Registries.ITEM, GrandArchitectMod.id("architect_codex"));
    public static final ResourceKey<Item> BLUEPRINT_SCROLL_KEY = ResourceKey.create(Registries.ITEM, GrandArchitectMod.id("blueprint_scroll"));

    public static Block DRAFTING_TABLE;
    public static Block SUPPLY_DEPOT;
    public static BlockEntityType<SupplyDepotBlockEntity> SUPPLY_DEPOT_BE;
    public static Item ARCHITECT_CODEX;
    public static Item BLUEPRINT_SCROLL;

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        DRAFTING_TABLE = Registry.register(
            BuiltInRegistries.BLOCK,
            DRAFTING_TABLE_KEY,
            new Block(BlockBehaviour.Properties.of()
                .setId(DRAFTING_TABLE_KEY)
                .mapColor(MapColor.WOOD)
                .strength(2.5f)
                .sound(SoundType.WOOD))
        );
        registerBlockItem("drafting_table", DRAFTING_TABLE);

        SUPPLY_DEPOT = Registry.register(
            BuiltInRegistries.BLOCK,
            SUPPLY_DEPOT_KEY,
            new SupplyDepotBlock(BlockBehaviour.Properties.of()
                .setId(SUPPLY_DEPOT_KEY)
                .mapColor(MapColor.WOOD)
                .strength(2.5f)
                .sound(SoundType.WOOD))
        );
        registerBlockItem("supply_depot", SUPPLY_DEPOT);

        SUPPLY_DEPOT_BE = Registry.register(
            BuiltInRegistries.BLOCK_ENTITY_TYPE,
            GrandArchitectMod.id("supply_depot"),
            FabricBlockEntityTypeBuilder.create(SupplyDepotBlockEntity::new, SUPPLY_DEPOT).build()
        );

        ARCHITECT_CODEX = Registry.register(
            BuiltInRegistries.ITEM,
            ARCHITECT_CODEX_KEY,
            new ArchitectCodexItem(new Item.Properties().setId(ARCHITECT_CODEX_KEY).stacksTo(1))
        );

        BLUEPRINT_SCROLL = Registry.register(
            BuiltInRegistries.ITEM,
            BLUEPRINT_SCROLL_KEY,
            new BlueprintScrollItem(new Item.Properties().setId(BLUEPRINT_SCROLL_KEY).stacksTo(16))
        );

        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            GrandArchitectMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + GrandArchitectMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(DRAFTING_TABLE))
                .displayItems((parameters, output) -> {
                    output.accept(DRAFTING_TABLE);
                    output.accept(SUPPLY_DEPOT);
                    output.accept(ARCHITECT_CODEX);
                    output.accept(BLUEPRINT_SCROLL);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(DRAFTING_TABLE);
            entries.accept(SUPPLY_DEPOT);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(ARCHITECT_CODEX);
            entries.accept(BLUEPRINT_SCROLL);
        });
    }

    private static void registerBlockItem(String name, Block block) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, GrandArchitectMod.id(name));
        Registry.register(
            BuiltInRegistries.ITEM,
            key,
            new BlockItem(block, new Item.Properties().setId(key).useBlockDescriptionPrefix())
        );
    }

    public static void grantCodexOnce(Player player) {
        if (player.addTag(GrandArchitectMod.MOD_ID + "_codex_granted")) {
            ItemStack book = new ItemStack(ARCHITECT_CODEX);
            if (!player.getInventory().add(book)) {
                player.drop(book, false);
            }
            player.sendOverlayMessage(Component.literal("§bGrand Architect's Codex §fadded to your inventory."));
        }
    }
}
