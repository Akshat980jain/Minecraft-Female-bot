package com.yourname.villagerrelations.registry;

import com.google.common.collect.ImmutableSet;
import com.yourname.villagerrelations.VillagerRelations;
import com.yourname.villagerrelations.block.*;
import com.yourname.villagerrelations.item.DivorceScrollItem;
import com.yourname.villagerrelations.item.GuideBookItem;
import com.yourname.villagerrelations.item.WeddingRingItem;
import com.yourname.villagerrelations.screen.GiftExchangeScreenHandler;
import com.yourname.villagerrelations.screen.OfficiantScreenHandler;
import com.yourname.villagerrelations.screen.RegistryBoardScreenHandler;
import it.unimi.dsi.fastutil.ints.Int2ObjectMaps;
import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.fabricmc.fabric.api.menu.v1.ExtendedMenuType;
import net.fabricmc.fabric.api.object.builder.v1.block.entity.FabricBlockEntityTypeBuilder;
import net.fabricmc.fabric.api.object.builder.v1.world.poi.PoiHelper;
import net.minecraft.advancements.triggers.PlayerTrigger;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.entity.ai.village.poi.PoiType;
import net.minecraft.world.entity.npc.villager.VillagerProfession;
import net.minecraft.world.inventory.MenuType;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;

import java.util.EnumMap;
import java.util.Map;
import java.util.function.Function;

/**
 * Centralized registries checklist matching Specification Sec. 18 (MC 26.2 Mojmap).
 */
public class MRRegistries {
    // --- Blocks ---
    public static Block ALTAR_STAND;
    public static Block CRADLE;
    public static Block REGISTRY_BOARD;
    public static final Map<DyeColor, Block> DOUBLE_BEDS = new EnumMap<>(DyeColor.class);

    // --- Block Entities ---
    public static BlockEntityType<AltarStandBlockEntity> ALTAR_STAND_BE;
    public static BlockEntityType<CradleBlockEntity> CRADLE_BE;
    public static BlockEntityType<RegistryBoardBlockEntity> REGISTRY_BOARD_BE;

    // --- POI & Profession (Sec. 4.1 & 4.2) ---
    public static final ResourceKey<PoiType> ALTAR_STAND_POI_KEY =
            ResourceKey.create(Registries.POINT_OF_INTEREST_TYPE, id("altar_stand"));
    public static final ResourceKey<VillagerProfession> OFFICIANT_KEY =
            ResourceKey.create(Registries.VILLAGER_PROFESSION, id("officiant"));
    public static PoiType ALTAR_STAND_POI;
    public static VillagerProfession OFFICIANT;

    // --- Items (Sec. 18 & Sec. 22) ---
    public static Item WEDDING_RING_IRON;
    public static Item WEDDING_RING_GOLD;
    public static Item WEDDING_RING_DIAMOND;
    public static Item DIVORCE_SCROLL;
    public static Item GUIDE_BOOK;

    // --- Screen Handlers (Menus in 26.2) ---
    public static MenuType<OfficiantScreenHandler> OFFICIANT_SCREEN_HANDLER;
    public static MenuType<GiftExchangeScreenHandler> GIFT_EXCHANGE_SCREEN_HANDLER;
    public static MenuType<RegistryBoardScreenHandler> REGISTRY_BOARD_SCREEN_HANDLER;

    // --- Sound Events ---
    public static final SoundEvent WEDDING_BELL_CHIME = registerSound("wedding_bell_chime");
    public static final SoundEvent MOURNING_WISP = registerSound("mourning_wisp");

    // --- Advancement Criteria ---
    public static PlayerTrigger FIRST_WEDDING_CRITERION;
    public static PlayerTrigger FIRST_CHILD_RAISED_CRITERION;
    public static PlayerTrigger MAYOR_ELECTED_CRITERION;

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(VillagerRelations.MOD_ID, path);
    }

    public static void registerAll() {
        registerBlocks();
        registerBlockEntities();
        registerPoiAndProfession();
        registerItems();
        registerScreenHandlers();
        registerCriteria();
    }

    private static void registerBlocks() {
        ALTAR_STAND = registerBlock("altar_stand", AltarStandBlock::new,
                BlockBehaviour.Properties.ofFullCopy(Blocks.LECTERN).lightLevel(s -> 4));
        CRADLE = registerBlock("cradle", CradleBlock::new,
                BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).noOcclusion());
        REGISTRY_BOARD = registerBlock("registry_board", RegistryBoardBlock::new,
                BlockBehaviour.Properties.ofFullCopy(Blocks.LECTERN).lightLevel(s -> 3));

        for (DyeColor color : DyeColor.values()) {
            String name = color.getSerializedName() + "_double_bed";
            Block bed = registerBlock(name, props -> new DoubleBedBlock(color, props),
                    BlockBehaviour.Properties.ofFullCopy(Blocks.OAK_PLANKS).strength(0.2F).noOcclusion());
            DOUBLE_BEDS.put(color, bed);
        }
    }

    private static Block registerBlock(String name, Function<BlockBehaviour.Properties, Block> factory,
                                       BlockBehaviour.Properties baseProps) {
        Identifier blockId = id(name);
        ResourceKey<Block> blockKey = ResourceKey.create(Registries.BLOCK, blockId);
        Block block = factory.apply(baseProps.setId(blockKey));
        Registry.register(BuiltInRegistries.BLOCK, blockKey, block);

        ResourceKey<Item> itemKey = ResourceKey.create(Registries.ITEM, blockId);
        Registry.register(BuiltInRegistries.ITEM, itemKey, new BlockItem(block, new Item.Properties().setId(itemKey).useBlockDescriptionPrefix()));
        return block;
    }

    private static void registerBlockEntities() {
        ALTAR_STAND_BE = Registry.register(
                BuiltInRegistries.BLOCK_ENTITY_TYPE, id("altar_stand"),
                FabricBlockEntityTypeBuilder.create(AltarStandBlockEntity::new, ALTAR_STAND).build()
        );
        CRADLE_BE = Registry.register(
                BuiltInRegistries.BLOCK_ENTITY_TYPE, id("cradle"),
                FabricBlockEntityTypeBuilder.create(CradleBlockEntity::new, CRADLE).build()
        );
        REGISTRY_BOARD_BE = Registry.register(
                BuiltInRegistries.BLOCK_ENTITY_TYPE, id("registry_board"),
                FabricBlockEntityTypeBuilder.create(RegistryBoardBlockEntity::new, REGISTRY_BOARD).build()
        );
    }

    private static void registerPoiAndProfession() {
        ALTAR_STAND_POI = PoiHelper.register(id("altar_stand"), 1, 48, ALTAR_STAND);
        OFFICIANT = Registry.register(
                BuiltInRegistries.VILLAGER_PROFESSION,
                OFFICIANT_KEY,
                new VillagerProfession(
                        Component.translatable("entity.minecraft.villager." + VillagerRelations.MOD_ID + ".officiant"),
                        holder -> holder.is(ALTAR_STAND_POI_KEY),
                        holder -> holder.is(ALTAR_STAND_POI_KEY),
                        ImmutableSet.of(),
                        ImmutableSet.of(),
                        SoundEvents.VILLAGER_WORK_CLERIC,
                        Int2ObjectMaps.emptyMap()
                )
        );
    }

    public static CreativeModeTab MOD_TAB;

    private static void registerItems() {
        WEDDING_RING_IRON = registerItem("wedding_ring_iron",
                props -> new WeddingRingItem(props.stacksTo(1), "Iron", 0));
        WEDDING_RING_GOLD = registerItem("wedding_ring_gold",
                props -> new WeddingRingItem(props.stacksTo(1), "Gold", 2));
        WEDDING_RING_DIAMOND = registerItem("wedding_ring_diamond",
                props -> new WeddingRingItem(props.stacksTo(1), "Diamond", 5));
        DIVORCE_SCROLL = registerItem("divorce_scroll",
                props -> new DivorceScrollItem(props.stacksTo(1)));
        GUIDE_BOOK = registerItem("guide_book",
                props -> new GuideBookItem(props.stacksTo(1)));

        MOD_TAB = Registry.register(
                BuiltInRegistries.CREATIVE_MODE_TAB,
                id("main"),
                FabricCreativeModeTab.builder()
                        .title(Component.translatable("itemGroup." + VillagerRelations.MOD_ID + ".main"))
                        .icon(() -> new ItemStack(WEDDING_RING_GOLD))
                        .displayItems((parameters, output) -> {
                            output.accept(ALTAR_STAND);
                            output.accept(CRADLE);
                            output.accept(REGISTRY_BOARD);
                            for (Block bed : DOUBLE_BEDS.values()) {
                                output.accept(bed);
                            }
                            output.accept(WEDDING_RING_IRON);
                            output.accept(WEDDING_RING_GOLD);
                            output.accept(WEDDING_RING_DIAMOND);
                            output.accept(DIVORCE_SCROLL);
                            output.accept(GUIDE_BOOK);
                        })
                        .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            entries.accept(ALTAR_STAND);
            entries.accept(CRADLE);
            entries.accept(REGISTRY_BOARD);
            entries.accept(DOUBLE_BEDS.get(DyeColor.RED));
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries -> {
            entries.accept(WEDDING_RING_IRON);
            entries.accept(WEDDING_RING_GOLD);
            entries.accept(WEDDING_RING_DIAMOND);
            entries.accept(DIVORCE_SCROLL);
            entries.accept(GUIDE_BOOK);
        });
    }

    private static Item registerItem(String name, Function<Item.Properties, Item> factory) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, id(name));
        return Registry.register(BuiltInRegistries.ITEM, key, factory.apply(new Item.Properties().setId(key)));
    }

    private static void registerScreenHandlers() {
        OFFICIANT_SCREEN_HANDLER = Registry.register(
                BuiltInRegistries.MENU, id("officiant"),
                new ExtendedMenuType<>(OfficiantScreenHandler::new, BlockPos.STREAM_CODEC.cast())
        );
        GIFT_EXCHANGE_SCREEN_HANDLER = Registry.register(
                BuiltInRegistries.MENU, id("gift_exchange"),
                new ExtendedMenuType<>(GiftExchangeScreenHandler::new, BlockPos.STREAM_CODEC.cast())
        );
        REGISTRY_BOARD_SCREEN_HANDLER = Registry.register(
                BuiltInRegistries.MENU, id("registry_board"),
                new ExtendedMenuType<>(RegistryBoardScreenHandler::new, BlockPos.STREAM_CODEC.cast())
        );
    }

    private static SoundEvent registerSound(String name) {
        Identifier soundId = id(name);
        return Registry.register(BuiltInRegistries.SOUND_EVENT, soundId, SoundEvent.createVariableRangeEvent(soundId));
    }

    private static void registerCriteria() {
        FIRST_WEDDING_CRITERION = Registry.register(
                BuiltInRegistries.TRIGGER_TYPES, id("first_wedding"), new PlayerTrigger());
        FIRST_CHILD_RAISED_CRITERION = Registry.register(
                BuiltInRegistries.TRIGGER_TYPES, id("first_child_raised"), new PlayerTrigger());
        MAYOR_ELECTED_CRITERION = Registry.register(
                BuiltInRegistries.TRIGGER_TYPES, id("village_mayor_elected"), new PlayerTrigger());
    }
}
