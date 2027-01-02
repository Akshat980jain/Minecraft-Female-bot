// Auto-extracted verbatim from all 11 on-disk MC 26.2 recipe JSON directories.
// Verified total: 302 crafting recipes.

export interface RawGuideRecipe {
  id: string;
  modId: string;
  type: 'shaped' | 'shapeless';
  category: string;
  group?: string;
  pattern?: string[];
  key?: Record<string, string>;
  ingredients?: string[];
  resultId: string;
  resultCount: number;
}

export const MOD_GUIDE_RECIPES: Readonly<Record<string, readonly RawGuideRecipe[]>> = {
  "villagergender": [],
  "golemfamily": [
    {
      "id": "amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:amethyst_shard",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:amethyst_shard",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:bronze_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:coal",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:copper_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:diamond",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:emerald",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:gold_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:iron_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:lapis_lazuli",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:netherite_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:quartz",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:redstone",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:rose_gold_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "baby_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " O ",
        " E "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:starforge_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:baby_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:amethyst_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "golemfamily:bronze_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:coal_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:copper_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:diamond_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:emerald_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:gold_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:iron_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:lapis_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:netherite_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:quartz_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "minecraft:redstone_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "golemfamily:rose_gold_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "big_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        " E ",
        " B "
      ],
      "key": {
        "B": "golemfamily:starforge_block",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:big_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "bronze_block",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "building",
      "pattern": [
        "III",
        "III",
        "III"
      ],
      "key": {
        "I": "golemfamily:bronze_ingot"
      },
      "resultId": "golemfamily:bronze_block",
      "resultCount": 1
    },
    {
      "id": "bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:bronze_ingot",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "bronze_ingot",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "minecraft:copper_ingot",
        "minecraft:iron_ingot",
        "minecraft:coal"
      ],
      "resultId": "golemfamily:bronze_ingot",
      "resultCount": 2
    },
    {
      "id": "bronze_ingot_from_block",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:bronze_block"
      ],
      "resultId": "golemfamily:bronze_ingot",
      "resultCount": 9
    },
    {
      "id": "coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:coal",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:copper_ingot",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:diamond",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:emerald",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:amethyst_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_amethyst_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_bronze_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_coal_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_copper_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_diamond_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_emerald_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_iron_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_lapis_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_netherite_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_quartz_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_redstone_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_rose_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_baby_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_starforge_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_baby_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_amethyst_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_bronze_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_coal_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_copper_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_diamond_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_emerald_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_iron_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_lapis_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_netherite_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_quartz_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_redstone_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_rose_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_big_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_starforge_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_big_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:bronze_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:coal_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:copper_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:diamond_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:emerald_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:iron_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:lapis_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_amethyst_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_bronze_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_coal_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_copper_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_diamond_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_emerald_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_iron_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_lapis_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_netherite_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_quartz_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_redstone_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_rose_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_large_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_starforge_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_large_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:netherite_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:quartz_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:redstone_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:rose_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_amethyst_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_bronze_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_coal_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_copper_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_diamond_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_emerald_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_iron_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_lapis_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_netherite_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_quartz_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_redstone_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_rose_gold_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_small_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_starforge_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_small_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "female_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:starforge_golem_spawn_egg",
        "minecraft:pink_dye"
      ],
      "resultId": "golemfamily:female_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:gold_ingot",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "golem_command_baton",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "equipment",
      "pattern": [
        "  G",
        " C ",
        "S  "
      ],
      "key": {
        "G": "minecraft:gold_nugget",
        "C": "minecraft:copper_ingot",
        "S": "minecraft:stick"
      },
      "resultId": "golemfamily:golem_command_baton",
      "resultCount": 1
    },
    {
      "id": "iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:iron_ingot",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:lapis_lazuli",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:amethyst_block",
        "O": "minecraft:amethyst_shard",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "golemfamily:bronze_block",
        "O": "golemfamily:bronze_ingot",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:coal_block",
        "O": "minecraft:coal",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:copper_block",
        "O": "minecraft:copper_ingot",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:diamond_block",
        "O": "minecraft:diamond",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:emerald_block",
        "O": "minecraft:emerald",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:gold_block",
        "O": "minecraft:gold_ingot",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:iron_block",
        "O": "minecraft:iron_ingot",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:lapis_block",
        "O": "minecraft:lapis_lazuli",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:netherite_block",
        "O": "minecraft:netherite_ingot",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:quartz_block",
        "O": "minecraft:quartz",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "minecraft:redstone_block",
        "O": "minecraft:redstone",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "golemfamily:rose_gold_block",
        "O": "golemfamily:rose_gold_ingot",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "large_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "OEO",
        "BBB"
      ],
      "key": {
        "B": "golemfamily:starforge_block",
        "O": "golemfamily:starforge_ingot",
        "P": "minecraft:carved_pumpkin",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:large_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:amethyst_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_amethyst_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_bronze_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_coal_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_copper_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_diamond_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_emerald_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_iron_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_lapis_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_netherite_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_quartz_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_redstone_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_rose_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_baby_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:baby_starforge_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_baby_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_amethyst_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_bronze_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_coal_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_copper_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_diamond_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_emerald_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_iron_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_lapis_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_netherite_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_quartz_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_redstone_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_rose_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_big_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:big_starforge_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_big_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:bronze_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:coal_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:copper_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:diamond_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:emerald_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:iron_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:lapis_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_amethyst_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_bronze_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_coal_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_copper_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_diamond_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_emerald_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_iron_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_lapis_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_netherite_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_quartz_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_redstone_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_rose_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_large_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:large_starforge_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_large_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:netherite_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:quartz_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:redstone_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:rose_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_amethyst_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_bronze_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_coal_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_copper_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_diamond_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_emerald_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_iron_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_lapis_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_netherite_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_quartz_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_redstone_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_rose_gold_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_small_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:small_starforge_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_small_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "male_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:starforge_golem_spawn_egg",
        "minecraft:blue_dye"
      ],
      "resultId": "golemfamily:male_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:netherite_ingot",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:quartz",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:redstone",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "rose_gold_block",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "building",
      "pattern": [
        "III",
        "III",
        "III"
      ],
      "key": {
        "I": "golemfamily:rose_gold_ingot"
      },
      "resultId": "golemfamily:rose_gold_block",
      "resultCount": 1
    },
    {
      "id": "rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:rose_gold_ingot",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "rose_gold_ingot",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "minecraft:gold_ingot",
        "minecraft:copper_ingot",
        "minecraft:redstone"
      ],
      "resultId": "golemfamily:rose_gold_ingot",
      "resultCount": 2
    },
    {
      "id": "rose_gold_ingot_from_block",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:rose_gold_block"
      ],
      "resultId": "golemfamily:rose_gold_ingot",
      "resultCount": 9
    },
    {
      "id": "small_amethyst_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:amethyst_shard",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_amethyst_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_bronze_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:bronze_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_bronze_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_coal_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:coal",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_coal_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_copper_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:copper_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_copper_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_diamond_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:diamond",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_diamond_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_emerald_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:emerald",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_emerald_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:gold_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_iron_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:iron_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_iron_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_lapis_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:lapis_lazuli",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_lapis_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_netherite_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:netherite_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_netherite_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_quartz_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:quartz",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_quartz_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_redstone_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "minecraft:redstone",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_redstone_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_rose_gold_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:rose_gold_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_rose_gold_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "small_starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO"
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:starforge_ingot",
        "E": "minecraft:egg"
      },
      "resultId": "golemfamily:small_starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "starforge_block",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "building",
      "pattern": [
        "III",
        "III",
        "III"
      ],
      "key": {
        "I": "golemfamily:starforge_ingot"
      },
      "resultId": "golemfamily:starforge_block",
      "resultCount": 1
    },
    {
      "id": "starforge_golem_spawn_egg",
      "modId": "golemfamily",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "OEO",
        " F "
      ],
      "key": {
        "P": "minecraft:carved_pumpkin",
        "O": "golemfamily:starforge_ingot",
        "E": "minecraft:egg",
        "F": "minecraft:poppy"
      },
      "resultId": "golemfamily:starforge_golem_spawn_egg",
      "resultCount": 1
    },
    {
      "id": "starforge_ingot",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "minecraft:netherite_ingot",
        "minecraft:diamond",
        "minecraft:gold_ingot",
        "minecraft:lapis_lazuli"
      ],
      "resultId": "golemfamily:starforge_ingot",
      "resultCount": 1
    },
    {
      "id": "starforge_ingot_from_block",
      "modId": "golemfamily",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "golemfamily:starforge_block"
      ],
      "resultId": "golemfamily:starforge_ingot",
      "resultCount": 9
    }
  ],
  "builder_villager": [
    {
      "id": "builder_guide",
      "modId": "builder_villager",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        "LBL",
        " P "
      ],
      "key": {
        "P": "minecraft:oak_planks",
        "L": "minecraft:brick",
        "B": "minecraft:book"
      },
      "resultId": "builder_villager:builder_guide",
      "resultCount": 1
    },
    {
      "id": "builders_workbench",
      "modId": "builder_villager",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PP",
        "CC"
      ],
      "key": {
        "P": "minecraft:oak_planks",
        "C": "minecraft:cobblestone"
      },
      "resultId": "builder_villager:builders_workbench",
      "resultCount": 1
    },
    {
      "id": "foremans_desk",
      "modId": "builder_villager",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PPP",
        " L ",
        "BBB"
      ],
      "key": {
        "P": "minecraft:paper",
        "L": "minecraft:lectern",
        "B": "minecraft:dark_oak_planks"
      },
      "resultId": "builder_villager:foremans_desk",
      "resultCount": 1
    }
  ],
  "grandarchitect": [
    {
      "id": "architect_codex",
      "modId": "grandarchitect",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " S ",
        "PBI",
        " G "
      ],
      "key": {
        "S": "grandarchitect:blueprint_scroll",
        "P": "minecraft:paper",
        "B": "minecraft:book",
        "I": "minecraft:ink_sac",
        "G": "minecraft:gold_nugget"
      },
      "resultId": "grandarchitect:architect_codex",
      "resultCount": 1
    },
    {
      "id": "blueprint_scroll",
      "modId": "grandarchitect",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "minecraft:paper",
        "minecraft:blue_dye"
      ],
      "resultId": "grandarchitect:blueprint_scroll",
      "resultCount": 2
    },
    {
      "id": "drafting_table",
      "modId": "grandarchitect",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PIF",
        "PTP",
        "PCP"
      ],
      "key": {
        "P": "minecraft:paper",
        "I": "minecraft:ink_sac",
        "F": "minecraft:feather",
        "T": "minecraft:crafting_table",
        "C": "minecraft:chest"
      },
      "resultId": "grandarchitect:drafting_table",
      "resultCount": 1
    },
    {
      "id": "supply_depot",
      "modId": "grandarchitect",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "ILI",
        "LCL",
        "III"
      ],
      "key": {
        "I": "minecraft:iron_nugget",
        "L": "#minecraft:logs",
        "C": "minecraft:chest"
      },
      "resultId": "grandarchitect:supply_depot",
      "resultCount": 1
    }
  ],
  "villageworkforce": [
    {
      "id": "apiary_rack",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "HCH",
        "OBO",
        "OSO"
      ],
      "key": {
        "H": "minecraft:honeycomb",
        "C": "minecraft:campfire",
        "O": "minecraft:oak_planks",
        "B": "minecraft:glass_bottle",
        "S": "minecraft:shears"
      },
      "resultId": "villageworkforce:apiary_rack",
      "resultCount": 1
    },
    {
      "id": "arcane_lectern",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "LAL",
        "BEB",
        "OOO"
      ],
      "key": {
        "L": "minecraft:lapis_lazuli",
        "A": "minecraft:amethyst_shard",
        "B": "minecraft:book",
        "E": "minecraft:obsidian",
        "O": "minecraft:deepslate_tiles"
      },
      "resultId": "villageworkforce:arcane_lectern",
      "resultCount": 1
    },
    {
      "id": "ballista_anvil",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "ADA",
        "ICI",
        "BBB"
      ],
      "key": {
        "A": "minecraft:arrow",
        "D": "minecraft:dispenser",
        "I": "minecraft:iron_ingot",
        "C": "minecraft:crossbow",
        "B": "minecraft:polished_deepslate"
      },
      "resultId": "villageworkforce:ballista_anvil",
      "resultCount": 1
    },
    {
      "id": "brick_oven",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BBB",
        "BFC",
        "BBB"
      ],
      "key": {
        "B": "minecraft:bricks",
        "F": "minecraft:furnace",
        "C": "minecraft:campfire"
      },
      "resultId": "villageworkforce:brick_oven",
      "resultCount": 1
    },
    {
      "id": "chopping_block",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " A ",
        "LLL",
        "LLL"
      ],
      "key": {
        "A": "minecraft:iron_axe",
        "L": "#minecraft:logs"
      },
      "resultId": "villageworkforce:chopping_block",
      "resultCount": 1
    },
    {
      "id": "drydock_table",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "CBO",
        "SSS",
        "L L"
      ],
      "key": {
        "C": "minecraft:compass",
        "B": "minecraft:oak_boat",
        "O": "minecraft:white_wool",
        "S": "minecraft:spruce_planks",
        "L": "#minecraft:logs"
      },
      "resultId": "villageworkforce:drydock_table",
      "resultCount": 1
    },
    {
      "id": "drying_rack",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "FFF",
        "SBS",
        "OGO"
      ],
      "key": {
        "F": "#minecraft:small_flowers",
        "S": "minecraft:stick",
        "B": "minecraft:glass_bottle",
        "O": "minecraft:oak_planks",
        "G": "minecraft:sugar"
      },
      "resultId": "villageworkforce:drying_rack",
      "resultCount": 1
    },
    {
      "id": "grading_table",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "SGS",
        "OCO",
        "DDD"
      ],
      "key": {
        "S": "minecraft:iron_shovel",
        "G": "minecraft:moss_block",
        "O": "minecraft:oak_planks",
        "C": "minecraft:crafting_table",
        "D": "minecraft:dirt"
      },
      "resultId": "villageworkforce:grading_table",
      "resultCount": 1
    },
    {
      "id": "ledger_chest",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BPB",
        "ICI",
        "OOO"
      ],
      "key": {
        "B": "minecraft:book",
        "P": "minecraft:paper",
        "I": "minecraft:iron_nugget",
        "C": "minecraft:chest",
        "O": "minecraft:oak_planks"
      },
      "resultId": "villageworkforce:ledger_chest",
      "resultCount": 1
    },
    {
      "id": "mail_rack",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PPP",
        "OBO",
        "OCO"
      ],
      "key": {
        "P": "minecraft:paper",
        "O": "minecraft:oak_planks",
        "B": "minecraft:blue_dye",
        "C": "minecraft:barrel"
      },
      "resultId": "villageworkforce:mail_rack",
      "resultCount": 1
    },
    {
      "id": "map_stand",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "CMC",
        "SLS",
        "OOO"
      ],
      "key": {
        "C": "minecraft:compass",
        "M": "minecraft:map",
        "S": "minecraft:stick",
        "L": "minecraft:spyglass",
        "O": "minecraft:spruce_planks"
      },
      "resultId": "villageworkforce:map_stand",
      "resultCount": 1
    },
    {
      "id": "potting_bench",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PFP",
        "DDD",
        "OOO"
      ],
      "key": {
        "P": "minecraft:flower_pot",
        "F": "minecraft:bone_meal",
        "D": "minecraft:dirt",
        "O": "minecraft:oak_planks"
      },
      "resultId": "villageworkforce:potting_bench",
      "resultCount": 1
    },
    {
      "id": "quarry_bench",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "IPI",
        "CRC",
        "OCO"
      ],
      "key": {
        "I": "minecraft:iron_ingot",
        "P": "minecraft:iron_pickaxe",
        "C": "minecraft:cobblestone",
        "R": "minecraft:torch",
        "O": "minecraft:oak_planks"
      },
      "resultId": "villageworkforce:quarry_bench",
      "resultCount": 1
    },
    {
      "id": "scriptorium_desk",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "IFP",
        "BKB",
        "OOO"
      ],
      "key": {
        "I": "minecraft:ink_sac",
        "F": "minecraft:feather",
        "P": "minecraft:paper",
        "B": "minecraft:book",
        "K": "minecraft:lectern",
        "O": "minecraft:dark_oak_planks"
      },
      "resultId": "villageworkforce:scriptorium_desk",
      "resultCount": 1
    },
    {
      "id": "survey_desk",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PMP",
        "RCR",
        "OOO"
      ],
      "key": {
        "P": "minecraft:paper",
        "M": "minecraft:rail",
        "R": "minecraft:lantern",
        "C": "minecraft:compass",
        "O": "minecraft:spruce_planks"
      },
      "resultId": "villageworkforce:survey_desk",
      "resultCount": 1
    },
    {
      "id": "tackle_bench",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "RSR",
        "CBC",
        "OOO"
      ],
      "key": {
        "R": "minecraft:fishing_rod",
        "S": "minecraft:string",
        "C": "minecraft:cod",
        "B": "minecraft:barrel",
        "O": "minecraft:spruce_planks"
      },
      "resultId": "villageworkforce:tackle_bench",
      "resultCount": 1
    },
    {
      "id": "vault_counter",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "GEG",
        "ICI",
        "DDD"
      ],
      "key": {
        "G": "minecraft:gold_ingot",
        "E": "minecraft:emerald",
        "I": "minecraft:iron_block",
        "C": "minecraft:chest",
        "D": "minecraft:deepslate_tiles"
      },
      "resultId": "villageworkforce:vault_counter",
      "resultCount": 1
    },
    {
      "id": "wiring_bench",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "RQR",
        "PCP",
        "III"
      ],
      "key": {
        "R": "minecraft:redstone",
        "Q": "minecraft:quartz",
        "P": "minecraft:repeater",
        "C": "minecraft:comparator",
        "I": "minecraft:iron_ingot"
      },
      "resultId": "villageworkforce:wiring_bench",
      "resultCount": 1
    },
    {
      "id": "workforce_codex",
      "modId": "villageworkforce",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " E ",
        "PBC",
        " G "
      ],
      "key": {
        "E": "minecraft:emerald",
        "P": "minecraft:paper",
        "B": "minecraft:book",
        "C": "minecraft:compass",
        "G": "minecraft:gold_nugget"
      },
      "resultId": "villageworkforce:workforce_codex",
      "resultCount": 1
    }
  ],
  "villagerrelations": [
    {
      "id": "altar_stand",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " C ",
        "WWW",
        " P "
      ],
      "key": {
        "C": "minecraft:white_candle",
        "W": "minecraft:white_wool",
        "P": "#minecraft:planks"
      },
      "resultId": "villagerrelations:altar_stand",
      "resultCount": 1
    },
    {
      "id": "black_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:black_bed"
      },
      "resultId": "villagerrelations:black_double_bed",
      "resultCount": 1
    },
    {
      "id": "blue_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:blue_bed"
      },
      "resultId": "villagerrelations:blue_double_bed",
      "resultCount": 1
    },
    {
      "id": "brown_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:brown_bed"
      },
      "resultId": "villagerrelations:brown_double_bed",
      "resultCount": 1
    },
    {
      "id": "cradle",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "P P",
        "PWP",
        "SSS"
      ],
      "key": {
        "P": "#minecraft:planks",
        "W": "minecraft:white_wool",
        "S": "#minecraft:wooden_slabs"
      },
      "resultId": "villagerrelations:cradle",
      "resultCount": 1
    },
    {
      "id": "cyan_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:cyan_bed"
      },
      "resultId": "villagerrelations:cyan_double_bed",
      "resultCount": 1
    },
    {
      "id": "divorce_scroll",
      "modId": "villagerrelations",
      "type": "shapeless",
      "category": "misc",
      "ingredients": [
        "minecraft:paper",
        "minecraft:ink_sac",
        "minecraft:feather"
      ],
      "resultId": "villagerrelations:divorce_scroll",
      "resultCount": 1
    },
    {
      "id": "gray_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:gray_bed"
      },
      "resultId": "villagerrelations:gray_double_bed",
      "resultCount": 1
    },
    {
      "id": "green_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:green_bed"
      },
      "resultId": "villagerrelations:green_double_bed",
      "resultCount": 1
    },
    {
      "id": "light_blue_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:light_blue_bed"
      },
      "resultId": "villagerrelations:light_blue_double_bed",
      "resultCount": 1
    },
    {
      "id": "light_gray_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:light_gray_bed"
      },
      "resultId": "villagerrelations:light_gray_double_bed",
      "resultCount": 1
    },
    {
      "id": "lime_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:lime_bed"
      },
      "resultId": "villagerrelations:lime_double_bed",
      "resultCount": 1
    },
    {
      "id": "magenta_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:magenta_bed"
      },
      "resultId": "villagerrelations:magenta_double_bed",
      "resultCount": 1
    },
    {
      "id": "orange_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:orange_bed"
      },
      "resultId": "villagerrelations:orange_double_bed",
      "resultCount": 1
    },
    {
      "id": "pink_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:pink_bed"
      },
      "resultId": "villagerrelations:pink_double_bed",
      "resultCount": 1
    },
    {
      "id": "purple_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:purple_bed"
      },
      "resultId": "villagerrelations:purple_double_bed",
      "resultCount": 1
    },
    {
      "id": "red_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:red_bed"
      },
      "resultId": "villagerrelations:red_double_bed",
      "resultCount": 1
    },
    {
      "id": "registry_board",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " B ",
        "PPP",
        " S "
      ],
      "key": {
        "B": "minecraft:book",
        "P": "#minecraft:planks",
        "S": "minecraft:stick"
      },
      "resultId": "villagerrelations:registry_board",
      "resultCount": 1
    },
    {
      "id": "wedding_ring_diamond",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "equipment",
      "pattern": [
        " D ",
        "DGD",
        " D "
      ],
      "key": {
        "D": "minecraft:diamond",
        "G": "minecraft:gold_ingot"
      },
      "resultId": "villagerrelations:wedding_ring_diamond",
      "resultCount": 1
    },
    {
      "id": "wedding_ring_gold",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "equipment",
      "pattern": [
        " G ",
        "G G",
        " G "
      ],
      "key": {
        "G": "minecraft:gold_ingot"
      },
      "resultId": "villagerrelations:wedding_ring_gold",
      "resultCount": 1
    },
    {
      "id": "wedding_ring_iron",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "equipment",
      "pattern": [
        " I ",
        "I I",
        " I "
      ],
      "key": {
        "I": "minecraft:iron_ingot"
      },
      "resultId": "villagerrelations:wedding_ring_iron",
      "resultCount": 1
    },
    {
      "id": "white_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:white_bed"
      },
      "resultId": "villagerrelations:white_double_bed",
      "resultCount": 1
    },
    {
      "id": "yellow_double_bed",
      "modId": "villagerrelations",
      "type": "shaped",
      "category": "misc",
      "group": "villagerrelations_double_bed",
      "pattern": [
        "BB"
      ],
      "key": {
        "B": "minecraft:yellow_bed"
      },
      "resultId": "villagerrelations:yellow_double_bed",
      "resultCount": 1
    }
  ],
  "villagecharter": [
    {
      "id": "border_banner",
      "modId": "villagecharter",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "WW",
        "WW",
        " S"
      ],
      "key": {
        "W": "minecraft:blue_wool",
        "S": "minecraft:stick"
      },
      "resultId": "villagecharter:border_banner",
      "resultCount": 2
    },
    {
      "id": "charter_book",
      "modId": "villagecharter",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " G ",
        "PBP",
        " G "
      ],
      "key": {
        "G": "minecraft:gold_nugget",
        "P": "minecraft:paper",
        "B": "minecraft:book"
      },
      "resultId": "villagecharter:charter_book",
      "resultCount": 1
    },
    {
      "id": "charter_lectern",
      "modId": "villagecharter",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "GBG",
        " L ",
        "PPP"
      ],
      "key": {
        "G": "minecraft:gold_ingot",
        "B": "minecraft:book",
        "L": "minecraft:lectern",
        "P": "minecraft:dark_oak_planks"
      },
      "resultId": "villagecharter:charter_lectern",
      "resultCount": 1
    },
    {
      "id": "claim_key",
      "modId": "villagecharter",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "G ",
        "GI"
      ],
      "key": {
        "G": "minecraft:gold_ingot",
        "I": "minecraft:iron_nugget"
      },
      "resultId": "villagecharter:claim_key",
      "resultCount": 1
    },
    {
      "id": "festival_pole",
      "modId": "villagecharter",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " R ",
        " F ",
        " F "
      ],
      "key": {
        "R": "minecraft:red_wool",
        "F": "minecraft:oak_fence"
      },
      "resultId": "villagecharter:festival_pole",
      "resultCount": 2
    },
    {
      "id": "house_signpost",
      "modId": "villagecharter",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " P ",
        " S ",
        " S "
      ],
      "key": {
        "P": "minecraft:oak_sign",
        "S": "minecraft:stick"
      },
      "resultId": "villagecharter:house_signpost",
      "resultCount": 2
    },
    {
      "id": "oak_table",
      "modId": "villagecharter",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PPP",
        "S S"
      ],
      "key": {
        "P": "minecraft:oak_planks",
        "S": "minecraft:stick"
      },
      "resultId": "villagecharter:oak_table",
      "resultCount": 1
    }
  ],
  "villageworld": [
    {
      "id": "directional_signpost",
      "modId": "villageworld",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PS",
        " S",
        " S"
      ],
      "key": {
        "P": "minecraft:oak_sign",
        "S": "minecraft:stick"
      },
      "resultId": "villageworld:directional_signpost",
      "resultCount": 2
    },
    {
      "id": "feed_trough",
      "modId": "villageworld",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PWP",
        "PPP"
      ],
      "key": {
        "P": "minecraft:oak_planks",
        "W": "minecraft:wheat"
      },
      "resultId": "villageworld:feed_trough",
      "resultCount": 1
    },
    {
      "id": "road_lantern",
      "modId": "villageworld",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " I ",
        " L ",
        " S "
      ],
      "key": {
        "I": "minecraft:iron_nugget",
        "L": "minecraft:lantern",
        "S": "minecraft:oak_fence"
      },
      "resultId": "villageworld:road_lantern",
      "resultCount": 2
    },
    {
      "id": "surveyors_post",
      "modId": "villageworld",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " C ",
        " P ",
        " S "
      ],
      "key": {
        "C": "minecraft:compass",
        "P": "minecraft:oak_planks",
        "S": "minecraft:cobblestone"
      },
      "resultId": "villageworld:surveyors_post",
      "resultCount": 1
    },
    {
      "id": "umbrella",
      "modId": "villageworld",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "RRR",
        " S ",
        " S "
      ],
      "key": {
        "R": "minecraft:red_wool",
        "S": "minecraft:stick"
      },
      "resultId": "villageworld:umbrella",
      "resultCount": 1
    }
  ],
  "villagewatch": [
    {
      "id": "guard_post",
      "modId": "villagewatch",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "ISI",
        "PLP",
        "CCC"
      ],
      "key": {
        "I": "minecraft:iron_ingot",
        "S": "minecraft:shield",
        "P": "minecraft:oak_planks",
        "L": "minecraft:lantern",
        "C": "minecraft:cobblestone"
      },
      "resultId": "villagewatch:guard_post",
      "resultCount": 1
    },
    {
      "id": "hearth_kettle",
      "modId": "villagewatch",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "I I",
        "ICI",
        " F "
      ],
      "key": {
        "I": "minecraft:iron_ingot",
        "C": "minecraft:cauldron",
        "F": "minecraft:campfire"
      },
      "resultId": "villagewatch:hearth_kettle",
      "resultCount": 1
    },
    {
      "id": "hearth_stew",
      "modId": "villagewatch",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " C ",
        "MBM",
        " W "
      ],
      "key": {
        "C": "minecraft:carrot",
        "M": "minecraft:brown_mushroom",
        "B": "minecraft:baked_potato",
        "W": "minecraft:bowl"
      },
      "resultId": "villagewatch:hearth_stew",
      "resultCount": 2
    },
    {
      "id": "notice_board",
      "modId": "villagewatch",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PPP",
        "S S",
        " S "
      ],
      "key": {
        "P": "minecraft:paper",
        "S": "minecraft:oak_planks"
      },
      "resultId": "villagewatch:notice_board",
      "resultCount": 1
    },
    {
      "id": "training_dummy",
      "modId": "villagewatch",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " H ",
        "SHS",
        " P "
      ],
      "key": {
        "H": "minecraft:hay_block",
        "S": "minecraft:stick",
        "P": "minecraft:oak_planks"
      },
      "resultId": "villagewatch:training_dummy",
      "resultCount": 1
    },
    {
      "id": "watch_horn",
      "modId": "villagewatch",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " GI",
        "GIG",
        "G  "
      ],
      "key": {
        "G": "minecraft:gold_ingot",
        "I": "minecraft:iron_ingot"
      },
      "resultId": "villagewatch:watch_horn",
      "resultCount": 1
    }
  ],
  "builderkit": [
    {
      "id": "chalk_stick",
      "modId": "builderkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " C ",
        " B ",
        "   "
      ],
      "key": {
        "C": "minecraft:calcite",
        "B": "minecraft:bone_meal"
      },
      "resultId": "builderkit:chalk_stick",
      "resultCount": 4
    },
    {
      "id": "lantern_pole",
      "modId": "builderkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " L ",
        " I ",
        " I "
      ],
      "key": {
        "L": "minecraft:lantern",
        "I": "minecraft:iron_ingot"
      },
      "resultId": "builderkit:lantern_pole",
      "resultCount": 2
    },
    {
      "id": "marker_post",
      "modId": "builderkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PBP",
        " S ",
        " S "
      ],
      "key": {
        "P": "minecraft:oak_planks",
        "B": "minecraft:bone_meal",
        "S": "minecraft:stick"
      },
      "resultId": "builderkit:marker_post",
      "resultCount": 2
    },
    {
      "id": "moss_brush",
      "modId": "builderkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "  M",
        " P ",
        "S  "
      ],
      "key": {
        "M": "minecraft:moss_block",
        "P": "minecraft:oak_planks",
        "S": "minecraft:stick"
      },
      "resultId": "builderkit:moss_brush",
      "resultCount": 1
    },
    {
      "id": "symmetry_wand",
      "modId": "builderkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "  A",
        " G ",
        "S  "
      ],
      "key": {
        "A": "minecraft:amethyst_shard",
        "G": "minecraft:gold_ingot",
        "S": "minecraft:stick"
      },
      "resultId": "builderkit:symmetry_wand",
      "resultCount": 1
    },
    {
      "id": "tape_measure",
      "modId": "builderkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " G ",
        "GSG",
        " I "
      ],
      "key": {
        "G": "minecraft:gold_ingot",
        "S": "minecraft:string",
        "I": "minecraft:iron_ingot"
      },
      "resultId": "builderkit:tape_measure",
      "resultCount": 1
    },
    {
      "id": "torch_launcher",
      "modId": "builderkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "IFT",
        " SS",
        "   "
      ],
      "key": {
        "I": "minecraft:iron_ingot",
        "F": "minecraft:flint",
        "T": "minecraft:torch",
        "S": "minecraft:stick"
      },
      "resultId": "builderkit:torch_launcher",
      "resultCount": 1
    }
  ],
  "trailkit": [
    {
      "id": "deposit_lectern",
      "modId": "trailkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "PPP",
        " C ",
        " S "
      ],
      "key": {
        "P": "minecraft:oak_planks",
        "C": "minecraft:chest",
        "S": "minecraft:oak_slab"
      },
      "resultId": "trailkit:deposit_lectern",
      "resultCount": 1
    },
    {
      "id": "leaf_rake",
      "modId": "trailkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "BBB",
        " S ",
        " S "
      ],
      "key": {
        "B": "minecraft:bamboo",
        "S": "minecraft:stick"
      },
      "resultId": "trailkit:leaf_rake",
      "resultCount": 1
    },
    {
      "id": "picnic_blanket",
      "modId": "trailkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "RWR",
        "WRW",
        "   "
      ],
      "key": {
        "R": "minecraft:red_carpet",
        "W": "minecraft:white_carpet"
      },
      "resultId": "trailkit:picnic_blanket",
      "resultCount": 2
    },
    {
      "id": "pocket_satchel",
      "modId": "trailkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "SLS",
        "LIL",
        "LLL"
      ],
      "key": {
        "S": "minecraft:string",
        "L": "minecraft:leather",
        "I": "minecraft:iron_ingot"
      },
      "resultId": "trailkit:pocket_satchel",
      "resultCount": 1
    },
    {
      "id": "roasting_stick",
      "modId": "trailkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "  S",
        " T ",
        "K  "
      ],
      "key": {
        "S": "minecraft:sugar",
        "T": "minecraft:sweet_berries",
        "K": "minecraft:stick"
      },
      "resultId": "trailkit:roasting_stick",
      "resultCount": 4
    },
    {
      "id": "thermos_flask",
      "modId": "trailkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        " R ",
        "IBI",
        " I "
      ],
      "key": {
        "R": "minecraft:red_dye",
        "I": "minecraft:iron_ingot",
        "B": "minecraft:glass_bottle"
      },
      "resultId": "trailkit:thermos_flask",
      "resultCount": 1
    },
    {
      "id": "timber_saw",
      "modId": "trailkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "IIS",
        " IS",
        "  P"
      ],
      "key": {
        "I": "minecraft:iron_ingot",
        "S": "minecraft:stick",
        "P": "minecraft:oak_planks"
      },
      "resultId": "trailkit:timber_saw",
      "resultCount": 1
    },
    {
      "id": "toolbelt",
      "modId": "trailkit",
      "type": "shaped",
      "category": "misc",
      "pattern": [
        "LLL",
        "LGL",
        "   "
      ],
      "key": {
        "L": "minecraft:leather",
        "G": "minecraft:gold_ingot"
      },
      "resultId": "trailkit:toolbelt",
      "resultCount": 1
    }
  ]
};

export const TOTAL_GUIDE_RECIPE_COUNT = Object.values(MOD_GUIDE_RECIPES).reduce(
  (sum, list) => sum + list.length,
  0,
);
