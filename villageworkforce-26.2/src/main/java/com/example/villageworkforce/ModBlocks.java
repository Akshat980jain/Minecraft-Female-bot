package com.example.villageworkforce;

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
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
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import java.util.LinkedHashMap;
import java.util.Map;

public final class ModBlocks {
    public static final Map<String, Block> WORKSTATIONS = new LinkedHashMap<>();
    public static Item WORKFORCE_CODEX;

    private ModBlocks() {}

    public static CreativeModeTab MOD_TAB;

    public static void registerAll() {
        for (SpecialistCatalog.SpecialistDef def : SpecialistCatalog.all()) {
            ResourceKey<Block> bKey = ResourceKey.create(Registries.BLOCK, VillageWorkforceMod.id(def.workstationId()));
            MapColor mapColor = switch (def.guild()) {
                case "engineering" -> MapColor.COLOR_ORANGE;
                case "logistics" -> MapColor.COLOR_BLUE;
                case "nature" -> MapColor.COLOR_GREEN;
                default -> MapColor.COLOR_PURPLE;
            };
            Block block = new Block(
                BlockBehaviour.Properties.of()
                    .setId(bKey)
                    .mapColor(mapColor)
                    .strength(2.4F)
            );
            Registry.register(BuiltInRegistries.BLOCK, bKey, block);
            WORKSTATIONS.put(def.workstationId(), block);

            ResourceKey<Item> iKey = ResourceKey.create(Registries.ITEM, VillageWorkforceMod.id(def.workstationId()));
            Item item = new BlockItem(block, new Item.Properties().setId(iKey).useBlockDescriptionPrefix());
            Registry.register(BuiltInRegistries.ITEM, iKey, item);
        }

        ResourceKey<Item> codexKey = ResourceKey.create(Registries.ITEM, VillageWorkforceMod.id("workforce_codex"));
        WORKFORCE_CODEX = Registry.register(
            BuiltInRegistries.ITEM,
            codexKey,
            new WorkforceCodexItem(new Item.Properties().setId(codexKey).stacksTo(1))
        );

        MOD_TAB = Registry.register(
            BuiltInRegistries.CREATIVE_MODE_TAB,
            VillageWorkforceMod.id("main"),
            FabricCreativeModeTab.builder()
                .title(Component.translatable("itemGroup." + VillageWorkforceMod.MOD_ID + ".main"))
                .icon(() -> new ItemStack(WORKFORCE_CODEX))
                .displayItems((parameters, output) -> {
                    output.accept(WORKFORCE_CODEX);
                    for (Block block : WORKSTATIONS.values()) {
                        output.accept(block);
                    }
                })
                .build()
        );
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FUNCTIONAL_BLOCKS).register(entries -> {
            for (Block block : WORKSTATIONS.values()) {
                entries.accept(block);
            }
        });
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.TOOLS_AND_UTILITIES).register(entries ->
            entries.accept(WORKFORCE_CODEX)
        );
    }

    public static Block workstation(String workstationId) {
        return WORKSTATIONS.get(workstationId);
    }

    public static void grantCodexOnce(Player player) {
        if (player.addTag(VillageWorkforceMod.MOD_ID + "_codex_granted")) {
            ItemStack book = new ItemStack(WORKFORCE_CODEX);
            if (!player.getInventory().add(book)) {
                player.drop(book, false);
            }
            player.sendOverlayMessage(Component.literal("§bVillage Workforce Codex §fadded to your inventory."));
        }
    }
}
