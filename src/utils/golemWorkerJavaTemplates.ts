import type { GolemGeneratedFile } from '../types/golemMod';

export function generateGolemWorkerJavaFiles(
  modId: string,
  pkg: string,
  pkgPath: string,
  idClass: string,
  idImport: string,
  ironGolemImport: string,
): GolemGeneratedFile[] {
  return [
    {
      path: `src/main/java/${pkgPath}/data/GolemJobRole.java`,
      name: 'GolemJobRole.java',
      language: 'java',
      category: 'common',
      description: 'Worker role enum: Guardian, Hauler, Road & Crater Mason, and Village Leveler.',
      content: `package ${pkg}.data;

public enum GolemJobRole {
    GUARDIAN("guardian", "Guardian"),
    HAULER("hauler", "Hauler"),
    MASON("mason", "Road & Crater Mason"),
    LEVELER("leveler", "Village Leveler");

    public final String id;
    public final String displayName;

    GolemJobRole(String id, String displayName) {
        this.id = id;
        this.displayName = displayName;
    }

    public GolemJobRole next() {
        GolemJobRole[] vals = values();
        return vals[(this.ordinal() + 1) % vals.length];
    }

    public static GolemJobRole fromId(String raw) {
        if (raw == null) return GUARDIAN;
        for (GolemJobRole r : values()) {
            if (r.id.equalsIgnoreCase(raw) || r.name().equalsIgnoreCase(raw)) {
                return r;
            }
        }
        return GUARDIAN;
    }

    public static GolemJobRole fromOrdinalSafe(int ord) {
        GolemJobRole[] vals = values();
        return vals[Math.max(0, Math.min(vals.length - 1, ord))];
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/GolemAlloyRegistry.java`,
      name: 'GolemAlloyRegistry.java',
      language: 'java',
      category: 'common',
      description: 'Registers Bronze, Rose Gold & Starforge alloy blocks/ingots plus the Golem Command Baton.',
      content: `package ${pkg};

import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import ${idImport};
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

        COMMAND_BATON = registerBaton("${modId === 'golemfamily' ? 'golem_command_baton' : 'golem_command_baton'}");
    }

    private static Block registerBlock(String name, BlockBehaviour.Properties props) {
        ResourceKey<Block> key = ResourceKey.create(Registries.BLOCK, ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, name));
        return Registry.register(BuiltInRegistries.BLOCK, key, new Block(props.setId(key)));
    }

    private static Item registerBlockItem(String name, Block block) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, name));
        Item item = Registry.register(BuiltInRegistries.ITEM, key, new BlockItem(block, new Item.Properties().setId(key).useBlockDescriptionPrefix()));
        ALL_ITEMS.add(item);
        return item;
    }

    private static Item registerSimpleItem(String name) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, name));
        Item item = Registry.register(BuiltInRegistries.ITEM, key, new Item(new Item.Properties().setId(key)));
        ALL_ITEMS.add(item);
        return item;
    }

    private static Item registerBaton(String name) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, ${idClass}.fromNamespaceAndPath(GolemFamilyMod.MOD_ID, name));
        Item item = Registry.register(BuiltInRegistries.ITEM, key, new GolemCommandBatonItem(new Item.Properties().setId(key).stacksTo(1)));
        ALL_ITEMS.add(item);
        return item;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/GolemCommandBatonItem.java`,
      name: 'GolemCommandBatonItem.java',
      language: 'java',
      category: 'common',
      description: 'Baton item to cycle golem jobs, dispatch single/double chest Hauler tasks, and assign Mason/Leveler areas.',
      content: `package ${pkg};

import ${pkg}.data.GolemJobRole;
import ${pkg}.data.IronGolemFamilyAccess;
import ${pkg}.worker.GolemWorkerTaskManager;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionResult;
import ${ironGolemImport};
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

import java.util.Comparator;

public class GolemCommandBatonItem extends Item {
    public GolemCommandBatonItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        Level rawLevel = context.getLevel();
        if (rawLevel.isClientSide() || !(rawLevel instanceof ServerLevel level)) {
            return InteractionResult.SUCCESS;
        }
        Player player = context.getPlayer();
        if (player == null) return InteractionResult.PASS;

        BlockPos clicked = context.getClickedPos();
        BlockState state = level.getBlockState(clicked);

        if (player.isShiftKeyDown()) {
            GolemWorkerTaskManager.BatonSession session = GolemWorkerTaskManager.getSession(player);
            if (session == null || session.routeStart() == null) {
                GolemWorkerTaskManager.setPendingRouteStart(player, clicked);
                IronGolem leveler = findNearestByRole(level, clicked, GolemJobRole.LEVELER, 32.0);
                if (leveler != null) {
                    IronGolemFamilyAccess a = (IronGolemFamilyAccess) leveler;
                    a.${modId}$setWorkAnchor(clicked, clicked.getY(), a.${modId}$getWorkRadius());
                    a.${modId}$setWorkerActive(true);
                    level.sendParticles(ParticleTypes.ENCHANT, clicked.getX() + 0.5, clicked.getY() + 1.2, clicked.getZ() + 0.5, 10, 0.3, 0.3, 0.3, 0.05);
                    player.sendOverlayMessage(Component.literal(
                            "Leveler anchored at (" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + ") r=" + a.${modId}$getWorkRadius()
                                    + " — Sneak+click a 2nd block for Mason road/bridge."
                    ));
                } else {
                    player.sendOverlayMessage(Component.literal(
                            "Route start marked (" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + ") — Sneak+click end block for Mason road/bridge."
                    ));
                }
                level.playSound(null, clicked, SoundEvents.EXPERIENCE_ORB_PICKUP, net.minecraft.sounds.SoundSource.PLAYERS, 0.7f, 1.3f);
                return InteractionResult.SUCCESS;
            }

            BlockPos start = session.routeStart();
            GolemWorkerTaskManager.clearSession(player);
            IronGolem mason = findNearestByRole(level, start, GolemJobRole.MASON, 48.0);
            if (mason == null) {
                player.sendOverlayMessage(Component.literal("No Mason Golem nearby (right-click a golem with this baton until Mason)."));
                return InteractionResult.SUCCESS;
            }
            IronGolemFamilyAccess ma = (IronGolemFamilyAccess) mason;
            ma.${modId}$setMasonRoute(start, clicked);
            ma.${modId}$setWorkerActive(true);
            level.sendParticles(ParticleTypes.HAPPY_VILLAGER, clicked.getX() + 0.5, clicked.getY() + 1.2, clicked.getZ() + 0.5, 10, 0.3, 0.3, 0.3, 0.04);
            level.playSound(null, clicked, SoundEvents.ANVIL_USE, net.minecraft.sounds.SoundSource.PLAYERS, 0.5f, 1.35f);
            player.sendOverlayMessage(Component.literal(
                    "Mason dispatched to build road/bridge from (" + start.getX() + "," + start.getZ() + ") to (" + clicked.getX() + "," + clicked.getZ() + ")."
            ));
            return InteractionResult.SUCCESS;
        }

        if (GolemWorkerTaskManager.isChestBlock(state)) {
            BlockPos partner = GolemWorkerTaskManager.getDoubleChestPartner(level, clicked);
            boolean isDouble = partner != null;
            GolemWorkerTaskManager.setPendingChest(player, clicked, isDouble);
            level.sendParticles(ParticleTypes.WAX_ON, clicked.getX() + 0.5, clicked.getY() + 1.0, clicked.getZ() + 0.5, 10, 0.35, 0.25, 0.35, 0.02);
            level.playSound(null, clicked, SoundEvents.WOOD_PLACE, net.minecraft.sounds.SoundSource.PLAYERS, 0.8f, 1.25f);
            player.sendOverlayMessage(Component.literal(
                    (isDouble ? "Linked Double Chest" : "Linked Single Chest")
                            + " at (" + clicked.getX() + ", " + clicked.getY() + ", " + clicked.getZ() + ") — right-click destination block to haul!"
            ));
            return InteractionResult.SUCCESS;
        }

        GolemWorkerTaskManager.BatonSession session = GolemWorkerTaskManager.getSession(player);
        if (session != null && session.chestPos() != null) {
            BlockPos dest = clicked.relative(context.getClickedFace());
            IronGolem hauler = findNearestByRole(level, session.chestPos(), GolemJobRole.HAULER, 48.0);
            if (hauler == null) {
                hauler = findNearestByRole(level, dest, GolemJobRole.HAULER, 48.0);
            }
            if (hauler == null) {
                player.sendOverlayMessage(Component.literal("No Hauler Golem within 48 blocks! Right-click a golem with this baton to set it as Hauler."));
                return InteractionResult.SUCCESS;
            }
            IronGolemFamilyAccess ha = (IronGolemFamilyAccess) hauler;
            ha.${modId}$assignHaulTask(session.chestPos(), dest, player.getUUID());
            GolemWorkerTaskManager.clearSession(player);
            level.sendParticles(ParticleTypes.HAPPY_VILLAGER, dest.getX() + 0.5, dest.getY() + 0.7, dest.getZ() + 0.5, 10, 0.3, 0.2, 0.3, 0.04);
            level.playSound(null, dest, SoundEvents.EXPERIENCE_ORB_PICKUP, net.minecraft.sounds.SoundSource.PLAYERS, 0.7f, 1.4f);
            player.sendOverlayMessage(Component.literal(
                    "Hauler dispatched to move " + (session.isDouble() ? "Double Chest" : "Chest")
                            + " to (" + dest.getX() + ", " + dest.getY() + ", " + dest.getZ() + ")!"
            ));
            return InteractionResult.SUCCESS;
        }

        player.sendOverlayMessage(Component.literal("Baton: Click a golem to change job · Click chest→spot to haul · Sneak+click 2 blocks for road/level."));
        return InteractionResult.SUCCESS;
    }

    public static IronGolem findNearestByRole(ServerLevel level, BlockPos near, GolemJobRole role, double radius) {
        Vec3 center = Vec3.atCenterOf(near);
        AABB box = AABB.ofSize(center, radius * 2, radius, radius * 2);
        return level.getEntitiesOfClass(IronGolem.class, box, g -> {
            if (!g.isAlive()) return false;
            IronGolemFamilyAccess a = (IronGolemFamilyAccess) g;
            return a.${modId}$getJobRole() == role;
        }).stream().min(Comparator.comparingDouble(g -> g.distanceToSqr(center))).orElse(null);
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/worker/GolemBlockSafety.java`,
      name: 'GolemBlockSafety.java',
      language: 'java',
      category: 'common',
      description: 'Protects houses, chests, beds, doors, crops, stairs, slabs, and all modded blocks from Mason/Leveler edits.',
      content: `package ${pkg}.worker;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

public final class GolemBlockSafety {
    private GolemBlockSafety() {}

    public static boolean isProtectedBlock(ServerLevel level, BlockPos pos, BlockState state) {
        if (state == null || state.isAir()) return false;
        if (level.getBlockEntity(pos) != null) return true;

        Block b = state.getBlock();
        if (b == Blocks.BEDROCK || b == Blocks.OBSIDIAN || b == Blocks.CRYING_OBSIDIAN
                || b == Blocks.END_PORTAL_FRAME || b == Blocks.SPAWNER || b == Blocks.BELL
                || b == Blocks.CRAFTING_TABLE || b == Blocks.FURNACE || b == Blocks.BLAST_FURNACE
                || b == Blocks.SMOKER || b == Blocks.SMITHING_TABLE || b == Blocks.CARTOGRAPHY_TABLE
                || b == Blocks.FLETCHING_TABLE || b == Blocks.LOOM || b == Blocks.STONECUTTER
                || b == Blocks.GRINDSTONE || b == Blocks.COMPOSTER || b == Blocks.LECTERN
                || b == Blocks.BREWING_STAND || b == Blocks.CAULDRON || b == Blocks.WATER_CAULDRON
                || b == Blocks.BARREL || b == Blocks.CHEST || b == Blocks.TRAPPED_CHEST
                || b == Blocks.ENDER_CHEST || b == Blocks.HOPPER || b == Blocks.FARMLAND
                || b == Blocks.BEACON || b == Blocks.CONDUIT || b == Blocks.ANVIL
                || b == Blocks.CHIPPED_ANVIL || b == Blocks.DAMAGED_ANVIL
                || b == Blocks.ENCHANTING_TABLE || b == Blocks.BOOKSHELF) {
            return true;
        }

        String path = BuiltInRegistries.BLOCK.getKey(b).getPath();
        String ns = BuiltInRegistries.BLOCK.getKey(b).getNamespace();
        if (!"minecraft".equals(ns)) {
            return true;
        }

        return path.endsWith("_bed")
                || path.endsWith("_door")
                || path.endsWith("_trapdoor")
                || path.endsWith("_fence")
                || path.endsWith("_fence_gate")
                || path.endsWith("_wall")
                || path.endsWith("_stairs")
                || path.endsWith("_slab")
                || path.endsWith("_sign")
                || path.endsWith("_hanging_sign")
                || path.endsWith("_banner")
                || path.endsWith("_planks")
                || path.endsWith("_log")
                || path.endsWith("_wood")
                || path.endsWith("_glass")
                || path.endsWith("_pane")
                || path.endsWith("_carpet")
                || path.endsWith("_wool")
                || path.endsWith("_bricks")
                || path.endsWith("_shulker_box")
                || path.endsWith("_lantern")
                || path.endsWith("_torch")
                || path.contains("chest")
                || path.contains("barrel")
                || path.contains("furnace")
                || path.contains("terracotta")
                || path.contains("concrete")
                || path.contains("glazed")
                || path.contains("cradle")
                || path.contains("torch")
                || path.contains("lantern")
                || path.contains("campfire")
                || path.contains("rail")
                || path.contains("redstone")
                || path.contains("piston")
                || path.contains("repeater")
                || path.contains("comparator")
                || path.contains("lever")
                || path.contains("button")
                || path.contains("pressure_plate")
                || path.contains("wheat")
                || path.contains("carrots")
                || path.contains("potatoes")
                || path.contains("beetroots")
                || path.contains("melon_stem")
                || path.contains("pumpkin_stem")
                || path.contains("crop")
                || path.contains("farmland")
                || path.contains("sapling")
                || path.contains("path")
                || path.equals("cobblestone")
                || path.equals("mossy_cobblestone")
                || path.equals("stone_bricks")
                || path.equals("hay_block")
                || path.equals("ladder")
                || path.equals("scaffolding")
                || path.equals("spawner")
                || path.equals("iron_bars")
                || path.equals("chain");
    }

    public static boolean isNaturalTerrain(BlockState state) {
        if (state == null) return false;
        Block b = state.getBlock();
        return b == Blocks.GRASS_BLOCK
                || b == Blocks.DIRT
                || b == Blocks.COARSE_DIRT
                || b == Blocks.PODZOL
                || b == Blocks.MYCELIUM
                || b == Blocks.ROOTED_DIRT
                || b == Blocks.SAND
                || b == Blocks.RED_SAND
                || b == Blocks.GRAVEL
                || b == Blocks.CLAY
                || b == Blocks.STONE
                || b == Blocks.ANDESITE
                || b == Blocks.DIORITE
                || b == Blocks.GRANITE
                || b == Blocks.TUFF
                || b == Blocks.DEEPSLATE
                || b == Blocks.SNOW
                || b == Blocks.SNOW_BLOCK
                || b == Blocks.SHORT_GRASS
                || b == Blocks.TALL_GRASS
                || b == Blocks.FERN
                || b == Blocks.LARGE_FERN
                || b == Blocks.DEAD_BUSH
                || b == Blocks.DANDELION
                || b == Blocks.POPPY;
    }

    public static boolean isSolidFloorForChest(ServerLevel level, BlockPos floorPos) {
        BlockState state = level.getBlockState(floorPos);
        if (state.isAir()) return false;
        Block b = state.getBlock();
        if (b == Blocks.WATER || b == Blocks.LAVA || b == Blocks.FIRE || b == Blocks.MAGMA_BLOCK || b == Blocks.CACTUS) {
            return false;
        }
        return state.blocksMotion();
    }

    public static boolean isReplaceableForChest(ServerLevel level, BlockPos pos) {
        BlockState state = level.getBlockState(pos);
        if (state.isAir()) return true;
        Block b = state.getBlock();
        if (b == Blocks.LAVA || b == Blocks.FIRE || b == Blocks.WATER) return false;
        return state.canBeReplaced() && level.getBlockEntity(pos) == null;
    }

    public static boolean isWaterOrGap(ServerLevel level, BlockPos pos) {
        BlockState state = level.getBlockState(pos);
        return state.isAir() || state.getBlock() == Blocks.WATER;
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/worker/GolemWorkerTaskManager.java`,
      name: 'GolemWorkerTaskManager.java',
      language: 'java',
      category: 'common',
      description: 'Per-player Baton link sessions, double-chest partner detection, and 6-block spiral fallback placement.',
      content: `package ${pkg}.worker;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.ChestBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.ChestType;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class GolemWorkerTaskManager {
    public record BatonSession(BlockPos chestPos, boolean isDouble, BlockPos routeStart) {}
    public record ChestSpot(BlockPos primaryPos, BlockPos secondaryPos, Direction facing, boolean usedFallback) {}

    private static final Map<UUID, BatonSession> BATON_SESSIONS = new ConcurrentHashMap<>();

    private GolemWorkerTaskManager() {}

    public static BatonSession getSession(Player player) {
        if (player == null) return null;
        return BATON_SESSIONS.get(player.getUUID());
    }

    public static void setPendingChest(Player player, BlockPos chestPos, boolean isDouble) {
        if (player == null || chestPos == null) return;
        BATON_SESSIONS.put(player.getUUID(), new BatonSession(chestPos.immutable(), isDouble, null));
    }

    public static void setPendingRouteStart(Player player, BlockPos startPos) {
        if (player == null || startPos == null) return;
        BATON_SESSIONS.put(player.getUUID(), new BatonSession(null, false, startPos.immutable()));
    }

    public static void clearSession(Player player) {
        if (player == null) return;
        BATON_SESSIONS.remove(player.getUUID());
    }

    public static BlockPos getDoubleChestPartner(ServerLevel level, BlockPos pos) {
        BlockState state = level.getBlockState(pos);
        if (!(state.getBlock() instanceof ChestBlock)) return null;
        if (!state.hasProperty(ChestBlock.TYPE) || !state.hasProperty(ChestBlock.FACING)) return null;
        ChestType type = state.getValue(ChestBlock.TYPE);
        if (type == ChestType.SINGLE) return null;
        Direction facing = state.getValue(ChestBlock.FACING);
        Direction offset = type == ChestType.LEFT ? facing.getClockWise() : facing.getCounterClockWise();
        BlockPos neighbor = pos.relative(offset);
        BlockState nState = level.getBlockState(neighbor);
        if (nState.getBlock() == state.getBlock()
                && nState.hasProperty(ChestBlock.TYPE)
                && nState.hasProperty(ChestBlock.FACING)
                && nState.getValue(ChestBlock.FACING) == facing
                && nState.getValue(ChestBlock.TYPE) != ChestType.SINGLE
                && nState.getValue(ChestBlock.TYPE) != type) {
            return neighbor;
        }
        return null;
    }

    public static boolean isChestBlock(BlockState state) {
        return state != null && (state.is(Blocks.CHEST) || state.is(Blocks.TRAPPED_CHEST));
    }

    public static ChestSpot findSafeChestSpot(ServerLevel level, BlockPos desired, boolean isDouble, Direction facing) {
        Direction safeFacing = (facing == null || !facing.getAxis().isHorizontal()) ? Direction.NORTH : facing;
        Direction pairDir = safeFacing.getClockWise();
        if (canFitChestAt(level, desired, isDouble, pairDir)) {
            return new ChestSpot(desired, isDouble ? desired.relative(pairDir) : null, safeFacing, false);
        }
        int[] dyOrder = {0, 1, -1, 2};
        for (int radius = 1; radius <= 6; radius++) {
            for (int dy : dyOrder) {
                for (int dx = -radius; dx <= radius; dx++) {
                    for (int dz = -radius; dz <= radius; dz++) {
                        if (Math.max(Math.abs(dx), Math.abs(dz)) != radius) continue;
                        BlockPos candidate = desired.offset(dx, dy, dz);
                        if (canFitChestAt(level, candidate, isDouble, pairDir)) {
                            return new ChestSpot(candidate, isDouble ? candidate.relative(pairDir) : null, safeFacing, true);
                        }
                        if (isDouble && canFitChestAt(level, candidate, true, pairDir.getOpposite())) {
                            BlockPos leftPos = candidate.relative(pairDir.getOpposite());
                            return new ChestSpot(leftPos, candidate, safeFacing, true);
                        }
                    }
                }
            }
        }
        return null;
    }

    private static boolean canFitChestAt(ServerLevel level, BlockPos primary, boolean isDouble, Direction pairDir) {
        if (!GolemBlockSafety.isReplaceableForChest(level, primary)) return false;
        if (!GolemBlockSafety.isSolidFloorForChest(level, primary.below())) return false;
        if (!isDouble) return true;
        BlockPos secondary = primary.relative(pairDir);
        return GolemBlockSafety.isReplaceableForChest(level, secondary)
                && GolemBlockSafety.isSolidFloorForChest(level, secondary.below());
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/worker/GolemWorkerEngine.java`,
      name: 'GolemWorkerEngine.java',
      language: 'java',
      category: 'common',
      description: 'Physically animated 1-block-per-swing AI engine for Hauler, Mason, and Village Leveler golems.',
      content: `package ${pkg}.worker;

import ${pkg}.data.GolemJobRole;
import ${pkg}.data.IronGolemFamilyAccess;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.NonNullList;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import ${ironGolemImport};
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.ChestBlock;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.ChestBlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.ChestType;

import java.util.UUID;

public final class GolemWorkerEngine {
    public static final int HAUL_IDLE = 0;
    public static final int HAUL_TO_SOURCE = 1;
    public static final int HAUL_LIFTING = 2;
    public static final int HAUL_TO_DEST = 3;
    public static final int HAUL_PLACING = 4;

    private static final int WORK_SWING_TICKS = 12;
    private static final double REACH_SQ = 22.0;

    private GolemWorkerEngine() {}

    public static void tickWorker(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data, int ageTicks) {
        GolemJobRole role = data.${modId}$getJobRole();
        if (role == GolemJobRole.GUARDIAN) return;
        if (ageTicks % 40 == 0) {
            emitRoleShimmer(level, golem, role, data.${modId}$getHaulPhase() >= HAUL_TO_DEST);
        }
        switch (role) {
            case HAULER -> tickHauler(level, golem, data, ageTicks);
            case MASON -> tickMason(level, golem, data);
            case LEVELER -> tickLeveler(level, golem, data);
            default -> {}
        }
    }

    private static void emitRoleShimmer(ServerLevel level, IronGolem golem, GolemJobRole role, boolean carrying) {
        double x = golem.getX();
        double y = golem.getY() + (carrying ? 2.6 : 1.7);
        double z = golem.getZ();
        switch (role) {
            case HAULER -> level.sendParticles(carrying ? ParticleTypes.WAX_ON : ParticleTypes.SMOKE, x, y, z, carrying ? 3 : 1, 0.25, 0.15, 0.25, 0.01);
            case MASON -> level.sendParticles(ParticleTypes.HAPPY_VILLAGER, x, y, z, 1, 0.25, 0.15, 0.25, 0.01);
            case LEVELER -> level.sendParticles(ParticleTypes.ENCHANT, x, y, z, 2, 0.3, 0.15, 0.3, 0.02);
            default -> {}
        }
    }

    private static void tickHauler(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data, int ageTicks) {
        int phase = data.${modId}$getHaulPhase();
        if (phase == HAUL_IDLE) return;
        BlockPos src = data.${modId}$getHaulSource();
        BlockPos dst = data.${modId}$getHaulDest();
        if (src == null || dst == null) {
            data.${modId}$clearHaulTask();
            return;
        }
        if ((phase == HAUL_TO_DEST || phase == HAUL_PLACING) && ageTicks % 6 == 0) {
            level.sendParticles(ParticleTypes.WAX_ON, golem.getX(), golem.getY() + 2.45, golem.getZ(), 2, 0.2, 0.1, 0.2, 0.0);
        }
        if (phase == HAUL_TO_SOURCE) {
            if (!GolemWorkerTaskManager.isChestBlock(level.getBlockState(src))) {
                notifyOwner(level, data.${modId}$getOwnerPlayer(), "Hauler: source chest is no longer there.");
                data.${modId}$clearHaulTask();
                return;
            }
            if (golem.blockPosition().distSqr(src) > REACH_SQ) {
                golem.getNavigation().moveTo(src.getX() + 0.5, src.getY(), src.getZ() + 0.5, 1.05);
                return;
            }
            golem.getNavigation().stop();
            golem.getLookControl().setLookAt(src.getX() + 0.5, src.getY() + 0.5, src.getZ() + 0.5);
            golem.swing(InteractionHand.MAIN_HAND);
            data.${modId}$setHaulPhase(HAUL_LIFTING);
            data.${modId}$setWorkTimer(WORK_SWING_TICKS);
            return;
        }
        if (phase == HAUL_LIFTING) {
            int t = data.${modId}$getWorkTimer() - 1;
            data.${modId}$setWorkTimer(t);
            if (t > 0) return;
            if (!liftChestIntoCargo(level, data, src)) {
                notifyOwner(level, data.${modId}$getOwnerPlayer(), "Hauler: could not read chest safely — cancelled.");
                data.${modId}$clearHaulTask();
                return;
            }
            level.playSound(null, src, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.9f, 0.8f);
            level.sendParticles(ParticleTypes.CLOUD, src.getX() + 0.5, src.getY() + 0.5, src.getZ() + 0.5, 10, 0.35, 0.3, 0.35, 0.03);
            data.${modId}$setHaulPhase(HAUL_TO_DEST);
            notifyOwner(level, data.${modId}$getOwnerPlayer(),
                    "Hauler lifted " + (data.${modId}$isCargoDouble() ? "Double Chest" : "Single Chest") + " — moving to destination!");
            return;
        }
        if (phase == HAUL_TO_DEST) {
            if (golem.blockPosition().distSqr(dst) > REACH_SQ) {
                golem.getNavigation().moveTo(dst.getX() + 0.5, dst.getY(), dst.getZ() + 0.5, 1.0);
                return;
            }
            golem.getNavigation().stop();
            golem.getLookControl().setLookAt(dst.getX() + 0.5, dst.getY() + 0.5, dst.getZ() + 0.5);
            golem.swing(InteractionHand.MAIN_HAND);
            data.${modId}$setHaulPhase(HAUL_PLACING);
            data.${modId}$setWorkTimer(WORK_SWING_TICKS);
            return;
        }
        if (phase == HAUL_PLACING) {
            int t = data.${modId}$getWorkTimer() - 1;
            data.${modId}$setWorkTimer(t);
            if (t > 0) return;
            boolean isDouble = data.${modId}$isCargoDouble();
            Direction facing = data.${modId}$getCargoFacing();
            GolemWorkerTaskManager.ChestSpot spot = GolemWorkerTaskManager.findSafeChestSpot(level, dst, isDouble, facing);
            if (spot == null) {
                dropCargoAt(level, golem.blockPosition(), data);
                notifyOwner(level, data.${modId}$getOwnerPlayer(),
                        "Hauler: destination area completely full — safely dropped chest contents beside the golem.");
                data.${modId}$clearHaulTask();
                return;
            }
            placeCargoAtSpot(level, data, spot);
            level.playSound(null, spot.primaryPos(), SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 1.0f, 1.05f);
            level.sendParticles(ParticleTypes.HAPPY_VILLAGER, spot.primaryPos().getX() + 0.5, spot.primaryPos().getY() + 0.8, spot.primaryPos().getZ() + 0.5, 10, 0.35, 0.25, 0.35, 0.04);
            notifyOwner(level, data.${modId}$getOwnerPlayer(),
                    "Hauler placed " + (isDouble ? "Double Chest" : "Single Chest")
                            + " at (" + spot.primaryPos().getX() + ", " + spot.primaryPos().getY() + ", " + spot.primaryPos().getZ() + ")"
                            + (spot.usedFallback() ? " (nearest open spot)." : "!"));
            data.${modId}$clearHaulTask();
        }
    }

    private static boolean liftChestIntoCargo(ServerLevel level, IronGolemFamilyAccess data, BlockPos primary) {
        BlockState primaryState = level.getBlockState(primary);
        if (!GolemWorkerTaskManager.isChestBlock(primaryState)) return false;
        BlockEntity be1 = level.getBlockEntity(primary);
        if (!(be1 instanceof ChestBlockEntity chest1)) return false;
        boolean trapped = primaryState.is(Blocks.TRAPPED_CHEST);
        Direction facing = primaryState.hasProperty(ChestBlock.FACING) ? primaryState.getValue(ChestBlock.FACING) : Direction.NORTH;
        BlockPos partner = GolemWorkerTaskManager.getDoubleChestPartner(level, primary);
        boolean isDouble = partner != null;
        NonNullList<ItemStack> cargo = data.${modId}$getCargoItems();
        for (int i = 0; i < cargo.size(); i++) cargo.set(i, ItemStack.EMPTY);
        if (isDouble && level.getBlockEntity(partner) instanceof ChestBlockEntity chest2) {
            ChestType t1 = primaryState.getValue(ChestBlock.TYPE);
            ChestBlockEntity leftChest = t1 == ChestType.LEFT ? chest1 : chest2;
            ChestBlockEntity rightChest = t1 == ChestType.LEFT ? chest2 : chest1;
            for (int i = 0; i < 27; i++) {
                cargo.set(i, leftChest.getItem(i).copy());
                cargo.set(27 + i, rightChest.getItem(i).copy());
            }
            leftChest.clearContent();
            rightChest.clearContent();
            level.removeBlockEntity(primary);
            level.removeBlockEntity(partner);
            level.setBlock(primary, Blocks.AIR.defaultBlockState(), 3);
            level.setBlock(partner, Blocks.AIR.defaultBlockState(), 3);
        } else {
            isDouble = false;
            for (int i = 0; i < 27; i++) cargo.set(i, chest1.getItem(i).copy());
            chest1.clearContent();
            level.removeBlockEntity(primary);
            level.setBlock(primary, Blocks.AIR.defaultBlockState(), 3);
        }
        data.${modId}$setCargoMeta(isDouble, trapped, facing);
        return true;
    }

    private static void placeCargoAtSpot(ServerLevel level, IronGolemFamilyAccess data, GolemWorkerTaskManager.ChestSpot spot) {
        Block chestBlock = data.${modId}$isCargoTrapped() ? Blocks.TRAPPED_CHEST : Blocks.CHEST;
        NonNullList<ItemStack> cargo = data.${modId}$getCargoItems();
        if (spot.secondaryPos() != null) {
            level.setBlock(spot.primaryPos(), chestBlock.defaultBlockState().setValue(ChestBlock.FACING, spot.facing()).setValue(ChestBlock.TYPE, ChestType.LEFT), 3);
            level.setBlock(spot.secondaryPos(), chestBlock.defaultBlockState().setValue(ChestBlock.FACING, spot.facing()).setValue(ChestBlock.TYPE, ChestType.RIGHT), 3);
            if (level.getBlockEntity(spot.primaryPos()) instanceof ChestBlockEntity leftBe) {
                for (int i = 0; i < 27; i++) leftBe.setItem(i, cargo.get(i).copy());
                leftBe.setChanged();
            }
            if (level.getBlockEntity(spot.secondaryPos()) instanceof ChestBlockEntity rightBe) {
                for (int i = 0; i < 27; i++) rightBe.setItem(i, cargo.get(27 + i).copy());
                rightBe.setChanged();
            }
        } else {
            level.setBlock(spot.primaryPos(), chestBlock.defaultBlockState().setValue(ChestBlock.FACING, spot.facing()).setValue(ChestBlock.TYPE, ChestType.SINGLE), 3);
            if (level.getBlockEntity(spot.primaryPos()) instanceof ChestBlockEntity be) {
                for (int i = 0; i < 27; i++) be.setItem(i, cargo.get(i).copy());
                be.setChanged();
            }
        }
        for (int i = 0; i < cargo.size(); i++) cargo.set(i, ItemStack.EMPTY);
    }

    public static void dropCargoOnDeath(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data) {
        int phase = data.${modId}$getHaulPhase();
        if (phase != HAUL_TO_DEST && phase != HAUL_PLACING) return;
        dropCargoAt(level, golem.blockPosition(), data);
    }

    private static void dropCargoAt(ServerLevel level, BlockPos pos, IronGolemFamilyAccess data) {
        NonNullList<ItemStack> cargo = data.${modId}$getCargoItems();
        for (int i = 0; i < cargo.size(); i++) {
            ItemStack s = cargo.get(i);
            if (!s.isEmpty()) {
                level.addFreshEntity(new ItemEntity(level, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5, s.copy()));
                cargo.set(i, ItemStack.EMPTY);
            }
        }
        int chestCount = data.${modId}$isCargoDouble() ? 2 : 1;
        ItemStack chestItem = new ItemStack(data.${modId}$isCargoTrapped() ? Items.TRAPPED_CHEST : Items.CHEST, chestCount);
        level.addFreshEntity(new ItemEntity(level, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5, chestItem));
    }

    private static void tickMason(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data) {
        if (!data.${modId}$isWorkerActive()) return;
        int timer = data.${modId}$getWorkTimer();
        if (timer > 0) {
            data.${modId}$setWorkTimer(timer - 1);
            return;
        }
        BlockPos target = null;
        BlockState placeState = null;
        BlockPos rStart = data.${modId}$getRouteStart();
        BlockPos rEnd = data.${modId}$getRouteEnd();
        if (rStart != null && rEnd != null) {
            BlockPos step = findNextRouteBlock(level, rStart, rEnd);
            if (step != null) {
                target = step;
                placeState = GolemBlockSafety.isWaterOrGap(level, step.below()) ? Blocks.STONE_BRICKS.defaultBlockState() : Blocks.COBBLESTONE.defaultBlockState();
            } else {
                data.${modId}$clearMasonRoute();
                notifyOwner(level, data.${modId}$getOwnerPlayer(), "Mason finished road/bridge route!");
            }
        }
        if (target == null) {
            BlockPos center = data.${modId}$getWorkAnchor() != null ? data.${modId}$getWorkAnchor() : golem.blockPosition();
            int refY = data.${modId}$getTargetY() != Integer.MIN_VALUE ? data.${modId}$getTargetY() : center.getY();
            BlockPos hole = findNearestCraterBlock(level, center, refY, 14);
            if (hole != null) {
                target = hole;
                placeState = hole.getY() >= refY ? Blocks.GRASS_BLOCK.defaultBlockState() : Blocks.DIRT.defaultBlockState();
            }
        }
        if (target == null || placeState == null) {
            data.${modId}$setWorkTimer(25);
            return;
        }
        if (golem.blockPosition().distSqr(target) > REACH_SQ) {
            golem.getNavigation().moveTo(target.getX() + 0.5, target.getY(), target.getZ() + 0.5, 1.0);
            return;
        }
        golem.getNavigation().stop();
        golem.getLookControl().setLookAt(target.getX() + 0.5, target.getY() + 0.5, target.getZ() + 0.5);
        golem.swing(InteractionHand.MAIN_HAND);
        if (!GolemBlockSafety.isProtectedBlock(level, target, level.getBlockState(target))) {
            level.setBlock(target, placeState, 3);
            boolean grass = placeState.is(Blocks.GRASS_BLOCK) || placeState.is(Blocks.DIRT);
            level.playSound(null, target, grass ? SoundEvents.GRASS_PLACE : SoundEvents.STONE_PLACE, SoundSource.BLOCKS, 0.85f, 1.0f + (level.getRandom().nextFloat() - 0.5f) * 0.15f);
            level.sendParticles(ParticleTypes.CLOUD, target.getX() + 0.5, target.getY() + 0.9, target.getZ() + 0.5, 4, 0.25, 0.15, 0.25, 0.01);
        }
        data.${modId}$setWorkTimer(WORK_SWING_TICKS);
    }

    private static BlockPos findNextRouteBlock(ServerLevel level, BlockPos start, BlockPos end) {
        int steps = Math.max(Math.abs(end.getX() - start.getX()), Math.abs(end.getZ() - start.getZ()));
        if (steps <= 0) return null;
        int y = Math.min(start.getY(), end.getY());
        for (int i = 0; i <= steps; i++) {
            double t = i / (double) steps;
            int bx = (int) Math.round(start.getX() + (end.getX() - start.getX()) * t);
            int bz = (int) Math.round(start.getZ() + (end.getZ() - start.getZ()) * t);
            BlockPos p = new BlockPos(bx, y, bz);
            BlockState s = level.getBlockState(p);
            if (GolemBlockSafety.isProtectedBlock(level, p, s)) continue;
            if (!s.is(Blocks.COBBLESTONE) && !s.is(Blocks.STONE_BRICKS)) return p;
        }
        return null;
    }

    private static BlockPos findNearestCraterBlock(ServerLevel level, BlockPos center, int refY, int radius) {
        BlockPos best = null;
        double bestDist = Double.MAX_VALUE;
        for (int dx = -radius; dx <= radius; dx++) {
            for (int dz = -radius; dz <= radius; dz++) {
                if (dx * dx + dz * dz > radius * radius) continue;
                int x = center.getX() + dx;
                int z = center.getZ() + dz;
                for (int y = refY - 3; y <= refY; y++) {
                    BlockPos p = new BlockPos(x, y, z);
                    if (!level.getBlockState(p).isAir()) continue;
                    BlockState below = level.getBlockState(p.below());
                    if (below.isAir() || below.is(Blocks.WATER)) continue;
                    if (hasSolidRimNeighbor(level, p, refY)) {
                        double d = center.distSqr(p);
                        if (d < bestDist) { bestDist = d; best = p; }
                        break;
                    }
                }
            }
        }
        return best;
    }

    private static boolean hasSolidRimNeighbor(ServerLevel level, BlockPos p, int refY) {
        int solidNeighbors = 0;
        for (Direction d : Direction.Plane.HORIZONTAL) {
            BlockState ns = level.getBlockState(new BlockPos(p.getX() + d.getStepX(), refY, p.getZ() + d.getStepZ()));
            if (!ns.isAir() && !ns.is(Blocks.WATER)) solidNeighbors++;
        }
        return solidNeighbors >= 2;
    }

    private static void tickLeveler(ServerLevel level, IronGolem golem, IronGolemFamilyAccess data) {
        if (!data.${modId}$isWorkerActive()) return;
        int timer = data.${modId}$getWorkTimer();
        if (timer > 0) {
            data.${modId}$setWorkTimer(timer - 1);
            return;
        }
        BlockPos anchor = data.${modId}$getWorkAnchor();
        if (anchor == null) {
            anchor = golem.blockPosition();
            data.${modId}$setWorkAnchor(anchor, anchor.getY(), data.${modId}$getWorkRadius());
        }
        int targetY = data.${modId}$getTargetY() != Integer.MIN_VALUE ? data.${modId}$getTargetY() : anchor.getY();
        int radius = Math.max(16, Math.min(32, data.${modId}$getWorkRadius()));
        LevelAction action = findNextLevelAction(level, golem.blockPosition(), anchor, targetY, radius);
        if (action == null) {
            data.${modId}$setWorkTimer(40);
            return;
        }
        if (golem.blockPosition().distSqr(action.pos()) > REACH_SQ) {
            golem.getNavigation().moveTo(action.pos().getX() + 0.5, targetY + 1, action.pos().getZ() + 0.5, 1.0);
            return;
        }
        golem.getNavigation().stop();
        golem.getLookControl().setLookAt(action.pos().getX() + 0.5, action.pos().getY() + 0.5, action.pos().getZ() + 0.5);
        golem.swing(InteractionHand.MAIN_HAND);
        if (!GolemBlockSafety.isProtectedBlock(level, action.pos(), level.getBlockState(action.pos()))) {
            level.setBlock(action.pos(), action.newState(), 3);
            boolean clearing = action.newState().isAir();
            level.playSound(null, action.pos(), clearing ? SoundEvents.GRAVEL_BREAK : SoundEvents.GRASS_PLACE, SoundSource.BLOCKS, 0.75f, 0.95f + level.getRandom().nextFloat() * 0.2f);
            level.sendParticles(ParticleTypes.CLOUD, action.pos().getX() + 0.5, action.pos().getY() + 0.6, action.pos().getZ() + 0.5, 4, 0.25, 0.2, 0.25, 0.02);
        }
        data.${modId}$setWorkTimer(WORK_SWING_TICKS);
    }

    private record LevelAction(BlockPos pos, BlockState newState) {}

    private static LevelAction findNextLevelAction(ServerLevel level, BlockPos near, BlockPos anchor, int targetY, int radius) {
        LevelAction best = null;
        double bestDist = Double.MAX_VALUE;
        for (int dx = -radius; dx <= radius; dx++) {
            for (int dz = -radius; dz <= radius; dz++) {
                if (dx * dx + dz * dz > radius * radius) continue;
                int x = anchor.getX() + dx;
                int z = anchor.getZ() + dz;
                boolean colProtected = false;
                for (int cy = targetY - 2; cy <= targetY + 6; cy++) {
                    BlockPos cp = new BlockPos(x, cy, z);
                    if (GolemBlockSafety.isProtectedBlock(level, cp, level.getBlockState(cp))) {
                        colProtected = true;
                        break;
                    }
                }
                if (colProtected) continue;
                for (int y = targetY + 5; y > targetY; y--) {
                    BlockPos p = new BlockPos(x, y, z);
                    BlockState s = level.getBlockState(p);
                    if (!s.isAir() && GolemBlockSafety.isNaturalTerrain(s)) {
                        double d = near.distSqr(p);
                        if (d < bestDist) { bestDist = d; best = new LevelAction(p, Blocks.AIR.defaultBlockState()); }
                        break;
                    }
                }
                if (best != null && bestDist <= 36.0) return best;
                for (int y = targetY - 3; y <= targetY; y++) {
                    BlockPos p = new BlockPos(x, y, z);
                    BlockState s = level.getBlockState(p);
                    if (s.isAir() || s.is(Blocks.WATER)) {
                        double d = near.distSqr(p);
                        if (d < bestDist) {
                            bestDist = d;
                            best = new LevelAction(p, y == targetY ? Blocks.GRASS_BLOCK.defaultBlockState() : Blocks.DIRT.defaultBlockState());
                        }
                        break;
                    }
                }
            }
        }
        return best;
    }

    private static void notifyOwner(ServerLevel level, UUID ownerId, String msg) {
        if (ownerId == null) return;
        ServerPlayer player = level.getServer().getPlayerList().getPlayer(ownerId);
        if (player != null) {
            player.sendOverlayMessage(Component.literal(msg));
        }
    }
}
`,
    },
    {
      path: `src/main/java/${pkgPath}/GolemFamilyGuideBook.java`,
      name: 'GolemFamilyGuideBook.java',
      language: 'java',
      category: 'common',
      description: '8-page in-game Written Book guide covering 210 eggs, 3 mixed alloys, Command Baton, Hauler/Mason/Leveler, and 14 ore powers.',
      content: `package ${pkg};

import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.network.Filterable;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.WrittenBookContent;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import net.minecraft.world.level.storage.LevelResource;

public final class GolemFamilyGuideBook {
    private static final Set<UUID> RECEIVED_PLAYERS = new HashSet<>();
    private static Path loadedWorldFile = null;

    private GolemFamilyGuideBook() {}

    public static void register() {
        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) ->
            giveOnce(handler.getPlayer())
        );
    }

    private static synchronized void ensureLoaded(ServerPlayer player) {
        Path file = player.level().getServer().getWorldPath(LevelResource.ROOT).resolve("${modId}_guides.txt");
        if (file.equals(loadedWorldFile)) return;
        loadedWorldFile = file;
        RECEIVED_PLAYERS.clear();
        if (!Files.exists(file)) return;
        try {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                String trimmed = line.trim();
                if (!trimmed.isEmpty()) RECEIVED_PLAYERS.add(UUID.fromString(trimmed));
            }
        } catch (IOException | IllegalArgumentException ignored) {}
    }

    private static synchronized void save() {
        if (loadedWorldFile == null) return;
        try {
            Files.createDirectories(loadedWorldFile.getParent());
            StringBuilder sb = new StringBuilder();
            for (UUID id : RECEIVED_PLAYERS) sb.append(id).append('\\n');
            Files.writeString(loadedWorldFile, sb.toString(), StandardCharsets.UTF_8);
        } catch (IOException ignored) {}
    }

    public static synchronized void giveOnce(ServerPlayer player) {
        ensureLoaded(player);
        if (RECEIVED_PLAYERS.add(player.getUUID())) {
            save();
            giveBook(player);
        }
    }

    public static void giveBook(ServerPlayer player) {
        ItemStack book = createGuideBookStack();
        if (!player.getInventory().add(book)) {
            player.drop(book, false);
        }
        player.sendSystemMessage(Component.literal("Received the Golem Family Handbook."));
    }

    public static ItemStack createGuideBookStack() {
        ItemStack stack = new ItemStack(Items.WRITTEN_BOOK);
        List<Filterable<Component>> pages = List.of(
            page("Golem Family\\n\\n210 Spawn Eggs, 3 Mixed Alloys & Worker Golems!\\n\\n11 Vanilla Ores + Bronze, Rose Gold & Starforge alloys.\\n\\nRe-get this book:\\n/${modId} guide"),
            page("Mixed Alloy Recipes\\nBronze x2:\\nCopper + Iron + Coal\\n\\nRose Gold x2:\\nGold + Copper + Redstone\\n\\nStarforge x1:\\nNetherite + Diamond + Gold + Lapis\\n\\n9 Ingots = Alloy Block"),
            page("Command Baton & Jobs\\nCraft: Stick + Copper + Gold Nugget\\n\\nClick a Golem to cycle:\\nGuardian > Hauler >\\nMason > Leveler\\n\\nOr run:\\n/${modId} job <role>"),
            page("Hauler Golem\\nMoves Single AND full Double Chests with ALL loot!\\n\\n1) Click chest w/ Baton\\n2) Click destination\\nIf full, spirals up to 6 blk for a safe open spot.\\nDrops all loot if slain."),
            page("Road Mason & Leveler\\nMason: Auto-patches Creeper craters. Sneak+click 2 blocks for a cobble road/bridge!\\n\\nLeveler: Flattens hills & fills dips 1 block/swing in a safe 16-32 blk radius, skipping houses & chests!"),
            page("14 Ore & Alloy Powers\\nCoal: Fire 3s · Copper: Shock\\nGold: Regen · Redstone: Blast\\nLapis: Ward · Quartz: Glow\\nAmethyst: Slow · Emerald: Heal\\nDiamond: Frost · Netherite: 5s\\nBronze: Tempo · Rose Gold: Mend\\nStarforge: Cosmic Res II"),
            page("Egg Survival Recipes\\nBaby: Pumpkin + Ore + Egg\\nSmall: Pumpkin + 2 Ore + Egg\\nRegular: + Poppy\\nBig: 3 Ore Blks + P + Egg\\nLarge: 5 Blks + 2 Ore + P + Egg\\n\\nEgg + Blue Dye = Male\\nEgg + Pink Dye = Female"),
            page("Tabs & Commands\\n70 Core Eggs + Alloys + Baton: Golem Family tab.\\n140 M/F Eggs: Golem Family · M/F Eggs tab.\\n\\n/${modId} haul <f> <t>\\n/${modId} mason repair\\n/${modId} leveler radius <16-32>")
        );
        stack.set(DataComponents.WRITTEN_BOOK_CONTENT, new WrittenBookContent(
            Filterable.passThrough("Golem Family Handbook"),
            "Iron Foundry",
            0,
            pages,
            true
        ));
        return stack;
    }

    private static Filterable<Component> page(String text) {
        return Filterable.passThrough(Component.literal(text));
    }
}
`,
    },
  ];
}
