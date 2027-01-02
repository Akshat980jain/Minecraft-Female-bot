package com.example.golemfamily.data;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;

public enum GolemOre {
    IRON("iron", "Iron", Blocks.IRON_BLOCK, Items.IRON_INGOT, 1.00, 1.00, 1.00, 0.0, 1.0, false),
    COAL("coal", "Coal", Blocks.COAL_BLOCK, Items.COAL, 0.80, 0.88, 1.08, 0.0, 0.6, false),
    COPPER("copper", "Copper", BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", "copper_block")), Items.COPPER_INGOT, 0.92, 0.96, 1.12, 2.0, 0.8, false),
    GOLD("gold", "Gold", Blocks.GOLD_BLOCK, Items.GOLD_INGOT, 0.85, 0.95, 1.20, 2.0, 0.7, false),
    REDSTONE("redstone", "Redstone", Blocks.REDSTONE_BLOCK, Items.REDSTONE, 0.98, 1.15, 1.05, 1.0, 0.9, false),
    LAPIS("lapis", "Lapis Lazuli", Blocks.LAPIS_BLOCK, Items.LAPIS_LAZULI, 1.05, 1.02, 1.02, 3.0, 0.9, false),
    QUARTZ("quartz", "Quartz", Blocks.QUARTZ_BLOCK, Items.QUARTZ, 1.02, 1.10, 1.04, 2.0, 0.9, false),
    AMETHYST("amethyst", "Amethyst", Blocks.AMETHYST_BLOCK, Items.AMETHYST_SHARD, 1.06, 1.08, 1.08, 3.0, 0.95, false),
    EMERALD("emerald", "Emerald", Blocks.EMERALD_BLOCK, Items.EMERALD, 1.20, 1.14, 1.06, 4.0, 1.0, false),
    DIAMOND("diamond", "Diamond", Blocks.DIAMOND_BLOCK, Items.DIAMOND, 1.65, 1.42, 1.02, 8.0, 1.0, false),
    NETHERITE("netherite", "Netherite", Blocks.NETHERITE_BLOCK, Items.NETHERITE_INGOT, 2.35, 1.75, 0.96, 12.0, 1.0, true),
    BRONZE("bronze", "Bronze", null, null, 1.15, 1.12, 1.12, 3.0, 0.92, false, "golemfamily:bronze_block", "golemfamily:bronze_ingot"),
    ROSE_GOLD("rose_gold", "Rose Gold", null, null, 1.08, 1.10, 1.22, 3.0, 0.85, false, "golemfamily:rose_gold_block", "golemfamily:rose_gold_ingot"),
    STARFORGE("starforge", "Starforge", null, null, 2.65, 1.95, 1.06, 14.0, 1.0, true, "golemfamily:starforge_block", "golemfamily:starforge_ingot");

    public final String id;
    public final String displayName;
    public final Block sourceBlock;
    public final Item repairItem;
    private final String blockIdOverride;
    private final String repairItemIdOverride;
    public final double healthMult;
    public final double damageMult;
    public final double speedMult;
    public final double armor;
    public final double knockbackResist;
    public final boolean fireImmune;

    GolemOre(
            String id,
            String displayName,
            Block sourceBlock,
            Item repairItem,
            double healthMult,
            double damageMult,
            double speedMult,
            double armor,
            double knockbackResist,
            boolean fireImmune
    ) {
        this(id, displayName, sourceBlock, repairItem, healthMult, damageMult, speedMult, armor, knockbackResist, fireImmune, null, null);
    }

    GolemOre(
            String id,
            String displayName,
            Block sourceBlock,
            Item repairItem,
            double healthMult,
            double damageMult,
            double speedMult,
            double armor,
            double knockbackResist,
            boolean fireImmune,
            String blockIdOverride,
            String repairItemIdOverride
    ) {
        this.id = id;
        this.displayName = displayName;
        this.sourceBlock = sourceBlock;
        this.repairItem = repairItem;
        this.healthMult = healthMult;
        this.damageMult = damageMult;
        this.speedMult = speedMult;
        this.armor = armor;
        this.knockbackResist = knockbackResist;
        this.fireImmune = fireImmune;
        this.blockIdOverride = blockIdOverride;
        this.repairItemIdOverride = repairItemIdOverride;
    }

    public Block getSourceBlock() {
        if (this.sourceBlock != null) return this.sourceBlock;
        if (this.blockIdOverride != null) {
            return BuiltInRegistries.BLOCK.getValue(Identifier.parse(this.blockIdOverride));
        }
        return Blocks.IRON_BLOCK;
    }

    public Item getRepairItem() {
        if (this.repairItem != null) return this.repairItem;
        if (this.repairItemIdOverride != null) {
            return BuiltInRegistries.ITEM.getValue(Identifier.parse(this.repairItemIdOverride));
        }
        return Items.IRON_INGOT;
    }

    public static GolemOre fromId(String raw) {
        if (raw == null) return IRON;
        for (GolemOre ore : values()) {
            if (ore.id.equalsIgnoreCase(raw) || ore.name().equalsIgnoreCase(raw)) {
                return ore;
            }
        }
        return IRON;
    }

    public static GolemOre fromOrdinalSafe(int ord) {
        GolemOre[] values = values();
        return values[Math.max(0, Math.min(values.length - 1, ord))];
    }

    public static GolemOre fromBlock(Block block) {
        if (block == null) return null;
        for (GolemOre ore : values()) {
            if (ore.getSourceBlock() == block) {
                return ore;
            }
        }
        return null;
    }
}
