package com.example.villagecharter;

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.block.state.BlockState;
import org.jspecify.annotations.Nullable;

public final class ModBlocks {
    public static final ResourceKey<Block> CHARTER_LECTERN_KEY = blockKey("charter_lectern");
    public static final ResourceKey<Block> HOUSE_SIGNPOST_KEY = blockKey("house_signpost");
    public static final ResourceKey<Block> FESTIVAL_POLE_KEY = blockKey("festival_pole");
    public static final ResourceKey<Block> OAK_TABLE_KEY = blockKey("oak_table");

    public static final Block CHARTER_LECTERN = registerBlock(
        CHARTER_LECTERN_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.LECTERN).setId(CHARTER_LECTERN_KEY).strength(2.6f).noOcclusion().sound(SoundType.WOOD)) {
            @Override
            public void setPlacedBy(Level level, BlockPos pos, BlockState state, @Nullable LivingEntity placer, ItemStack stack) {
                super.setPlacedBy(level, pos, state, placer, stack);
                if (!level.isClientSide() && placer instanceof Player player) {
                    grantCharterBookOnce(player);
                }
            }
        }
    );
    public static final Block HOUSE_SIGNPOST = registerBlock(
        HOUSE_SIGNPOST_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(HOUSE_SIGNPOST_KEY).strength(1.8f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block FESTIVAL_POLE = registerBlock(
        FESTIVAL_POLE_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_FENCE).setId(FESTIVAL_POLE_KEY).strength(2.0f).noOcclusion().sound(SoundType.WOOD))
    );
    public static final Block OAK_TABLE = registerBlock(
        OAK_TABLE_KEY,
        new Block(BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).setId(OAK_TABLE_KEY).strength(2.2f).noOcclusion().sound(SoundType.WOOD))
    );

    public static final Item CHARTER_LECTERN_ITEM = registerBlockItem("charter_lectern", CHARTER_LECTERN);
    public static final Item HOUSE_SIGNPOST_ITEM = registerBlockItem("house_signpost", HOUSE_SIGNPOST);
    public static final Item FESTIVAL_POLE_ITEM = registerBlockItem("festival_pole", FESTIVAL_POLE);
    public static final Item OAK_TABLE_ITEM = registerBlockItem("oak_table", OAK_TABLE);

    public static final ResourceKey<Item> CHARTER_BOOK_KEY = itemKey("charter_book");
    public static final ResourceKey<Item> BORDER_BANNER_KEY = itemKey("border_banner");
    public static final ResourceKey<Item> CLAIM_KEY_KEY = itemKey("claim_key");

    public static final Item CHARTER_BOOK = Registry.register(
        BuiltInRegistries.ITEM,
        CHARTER_BOOK_KEY,
        new CharterBookItem(new Item.Properties().setId(CHARTER_BOOK_KEY).stacksTo(1))
    );
    public static final Item BORDER_BANNER = Registry.register(
        BuiltInRegistries.ITEM,
        BORDER_BANNER_KEY,
        new Item(new Item.Properties().setId(BORDER_BANNER_KEY).stacksTo(16))
    );
    public static final Item CLAIM_KEY = Registry.register(
        BuiltInRegistries.ITEM,
        CLAIM_KEY_KEY,
        new Item(new Item.Properties().setId(CLAIM_KEY_KEY).stacksTo(1))
    );

    private static ResourceKey<Block> blockKey(String name) {
        return ResourceKey.create(Registries.BLOCK, VillageCharterMod.id(name));
    }

    private static ResourceKey<Item> itemKey(String name) {
        return ResourceKey.create(Registries.ITEM, VillageCharterMod.id(name));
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

    public static void grantCharterBookOnce(Player player) {
        if (!player.addTag("charter_book_granted")) {
            return;
        }
        ItemStack book = new ItemStack(CHARTER_BOOK);
        if (!player.getInventory().add(book)) {
            player.drop(book, false);
        }
    }

    public static CreativeModeTab MOD_TAB;

    public static void register() {
        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            VillageCharterMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + VillageCharterMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(CHARTER_LECTERN_ITEM))
                .displayItems((parameters, output) -> {
                    output.accept(CHARTER_LECTERN_ITEM);
                    output.accept(HOUSE_SIGNPOST_ITEM);
                    output.accept(FESTIVAL_POLE_ITEM);
                    output.accept(OAK_TABLE_ITEM);
                    output.accept(CHARTER_BOOK);
                    output.accept(BORDER_BANNER);
                    output.accept(CLAIM_KEY);
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(out -> {
            out.accept(CHARTER_LECTERN_ITEM);
            out.accept(HOUSE_SIGNPOST_ITEM);
            out.accept(FESTIVAL_POLE_ITEM);
            out.accept(OAK_TABLE_ITEM);
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(out -> {
            out.accept(CHARTER_BOOK);
            out.accept(BORDER_BANNER);
            out.accept(CLAIM_KEY);
        });
    }
}
