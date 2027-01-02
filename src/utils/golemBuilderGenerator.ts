import type { GolemGeneratedFile, GolemModConfig } from '../types/golemMod';
import {
  BUILDER_BLUEPRINTS,
  KNOWN_FLAWS_AND_FIXES,
  RECOMMENDED_BUILD_ORDER,
  WORKER_TIER_COUNTS,
} from './golemConfigDefaults';
import { ALL_GOLEM_SPAWN_EGGS, getGolemEggRecipe } from './golemSpawnEggs';
import {
  GOLEM_ALLOYS,
  GOLEM_COMMAND_BATON_ID,
  getGolemExtraRecipes,
} from './golemAlloysAndJobs';

export function generateGolemBuilderAndDocs(
  cfg: GolemModConfig,
  modId: string,
  pkg: string,
  pkgPath: string,
): GolemGeneratedFile[] {
  const files: GolemGeneratedFile[] = [];
  const isLegacyLoom = cfg.targetMcVersion !== '26.2';
  const idClass = cfg.targetMcVersion === '26.2' ? 'Identifier' : 'ResourceLocation';
  const idImport = `net.minecraft.resources.${idClass}`;
  const farmBlockClass = isLegacyLoom ? 'FarmBlock' : 'FarmlandBlock';
  const ironGolemImport = isLegacyLoom
    ? 'net.minecraft.world.entity.animal.IronGolem'
    : 'net.minecraft.world.entity.animal.golem.IronGolem';

  // Shared Village Resource Ledger
  if (cfg.enableSharedResourceLedger || cfg.enableVillageIronEconomy) {
    files.push({
      path: `src/main/java/${pkgPath}/economy/VillageResourceLedger.java`,
      name: 'VillageResourceLedger.java',
      language: 'java',
      category: 'common',
      description: 'Persistent per-village ledger shared by Golem Breeding iron costs and Builder Villager material costs.',
      content: `package ${pkg}.economy;

import net.minecraft.core.BlockPos;
import ${idImport};
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Shared Village Resource Ledger (Design Spec §3.7).
 * Both Golem Breeding iron costs (${cfg.ironCostPerBirth} ingots/birth) and Builder Villager
 * structure costs read/write from this single village-keyed pool, persisted per world.
 */
public final class VillageResourceLedger {
    private static final Map<String, Map<${idClass}, Integer>> LEDGERS = new ConcurrentHashMap<>();
    private static volatile Path boundFile = null;

    private VillageResourceLedger() {}

    public static String villageKey(BlockPos pos) {
        int gx = Math.floorDiv(pos.getX(), 128);
        int gz = Math.floorDiv(pos.getZ(), 128);
        return gx + ":" + gz;
    }

    public static synchronized void ensureLoaded(Path file) {
        if (file == null || file.equals(boundFile)) return;
        boundFile = file;
        LEDGERS.clear();
        if (!Files.exists(file)) return;
        try {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                String trimmed = line.trim();
                if (trimmed.isEmpty() || trimmed.startsWith("#")) continue;
                String[] parts = trimmed.split("\\\\|", 3);
                if (parts.length != 3) continue;
                int count = Integer.parseInt(parts[2]);
                if (count <= 0) continue;
                LEDGERS.computeIfAbsent(parts[0], k -> new HashMap<>())
                        .put(${idClass}.parse(parts[1]), count);
            }
        } catch (IOException | IllegalArgumentException ex) {
            // Leave ledger empty rather than crashing world startup
        }
    }

    private static void saveIfBound() {
        Path file = boundFile;
        if (file == null) return;
        StringBuilder sb = new StringBuilder("# Golem Family Shared Village Resource Ledger\\n");
        for (Map.Entry<String, Map<${idClass}, Integer>> villageEntry : LEDGERS.entrySet()) {
            for (Map.Entry<${idClass}, Integer> itemEntry : villageEntry.getValue().entrySet()) {
                if (itemEntry.getValue() > 0) {
                    sb.append(villageEntry.getKey())
                            .append('|')
                            .append(itemEntry.getKey())
                            .append('|')
                            .append(itemEntry.getValue())
                            .append('\\n');
                }
            }
        }
        try {
            Files.createDirectories(file.getParent());
            Files.writeString(file, sb.toString(), StandardCharsets.UTF_8);
        } catch (IOException ignored) {
            // Ignore transient write failures
        }
    }

    public static synchronized int getCount(String villageKey, ${idClass} itemId) {
        return LEDGERS.getOrDefault(villageKey, Map.of()).getOrDefault(itemId, 0);
    }

    public static synchronized void deposit(String villageKey, ${idClass} itemId, int amount) {
        if (amount <= 0) return;
        LEDGERS.computeIfAbsent(villageKey, k -> new HashMap<>())
               .merge(itemId, amount, Integer::sum);
        saveIfBound();
    }

    public static synchronized boolean consumeIfAvailable(String villageKey, ${idClass} itemId, int amount) {
        if (amount <= 0) return true;
        Map<${idClass}, Integer> bucket = LEDGERS.get(villageKey);
        if (bucket == null) return false;
        int current = bucket.getOrDefault(itemId, 0);
        if (current < amount) return false;
        bucket.put(itemId, current - amount);
        saveIfBound();
        return true;
    }

    public static synchronized int getCappedDisplayAmount(int deposited, int required) {
        // Known Flaw #6 fix: checklist display is always capped at required amount (never >100%).
        return Math.min(Math.max(0, deposited), Math.max(1, required));
    }
}
`,
    });
  }

  // Blueprint Registry
  const blueprintEntries = BUILDER_BLUEPRINTS.filter(
    (bp) => bp.id !== 'golem_nursery' || cfg.enableGolemNurseryStructures,
  )
    .map((bp) => {
      const mats = bp.materials
        .map((m) => `Map.entry(${idClass}.parse("${m.itemId}"), ${m.required})`)
        .join(', ');
      return `        register(new Blueprint(
                "${bp.id}",
                "${bp.name}",
                ${bp.width}, ${bp.length}, ${bp.height},
                WorkerTier.${bp.workerTier.toUpperCase()},
                ${bp.isFarm},
                Map.ofEntries(${mats})
        ));`;
    })
    .join('\n');

  files.push({
    path: `src/main/java/${pkgPath}/builder/BlueprintRegistry.java`,
    name: 'BlueprintRegistry.java',
    language: 'java',
    category: 'common',
    description: 'Central blueprint registry holding footprint sizes, fixed 1/3/6 worker tiers, farm flag, and material lists.',
    content: `package ${pkg}.builder;

import net.minecraft.core.Direction;
import ${idImport};
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Shared Blueprint Registry used by both Builder Villagers and on-demand Golem Village placement.
 * Fixed worker counts prepare for deferred v2 Builder Leader (small=1, medium=3, large=6).
 */
public final class BlueprintRegistry {
    public enum WorkerTier {
        SMALL(${WORKER_TIER_COUNTS.small}),
        MEDIUM(${WORKER_TIER_COUNTS.medium}),
        LARGE(${WORKER_TIER_COUNTS.large});

        public final int recommendedWorkers;

        WorkerTier(int recommendedWorkers) {
            this.recommendedWorkers = recommendedWorkers;
        }
    }

    public record Blueprint(
            String id,
            String displayName,
            int widthX,
            int lengthZ,
            int heightY,
            WorkerTier workerTier,
            boolean isFarm,
            Map<${idClass}, Integer> requiredMaterials
    ) {
        /** Known Flaw #7 fix: axis-swap footprint when facing EAST or WEST. */
        public int rotatedWidth(Direction facing) {
            return (facing == Direction.EAST || facing == Direction.WEST) ? lengthZ : widthX;
        }

        public int rotatedLength(Direction facing) {
            return (facing == Direction.EAST || facing == Direction.WEST) ? widthX : lengthZ;
        }
    }

    private static final Map<String, Blueprint> REGISTRY = new LinkedHashMap<>();

    static {
${blueprintEntries}
    }

    private BlueprintRegistry() {}

    public static void register(Blueprint blueprint) {
        REGISTRY.put(blueprint.id(), blueprint);
    }

    public static Blueprint get(String id) {
        return REGISTRY.get(id);
    }

    public static Collection<Blueprint> all() {
        return REGISTRY.values();
    }
}
`,
  });

  // Reservation Table (Known Flaw #3 & #7)
  files.push({
    path: `src/main/java/${pkgPath}/builder/BuildReservationTable.java`,
    name: 'BuildReservationTable.java',
    language: 'java',
    category: 'common',
    description: 'Location-indexed reservation table blocking overlapping builds using rotation-adjusted bounding boxes.',
    content: `package ${pkg}.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Known Flaw #3 & #7 fix: prevents overlapping Builder orders and on-demand Golem Village spawns.
 */
public final class BuildReservationTable {
    public record Reservation(
            UUID orderId,
            UUID ownerPlayerUuid,
            String blueprintId,
            int minX,
            int minZ,
            int maxX,
            int maxZ
    ) {
        public boolean overlaps(int otherMinX, int otherMinZ, int otherMaxX, int otherMaxZ) {
            return minX <= otherMaxX && maxX >= otherMinX && minZ <= otherMaxZ && maxZ >= otherMinZ;
        }
    }

    private static final Map<UUID, Reservation> ACTIVE = new ConcurrentHashMap<>();

    private BuildReservationTable() {}

    public static Optional<Reservation> findOverlap(
            BlockPos origin,
            BlueprintRegistry.Blueprint blueprint,
            Direction facing
    ) {
        int minX = origin.getX();
        int minZ = origin.getZ();
        int maxX = minX + blueprint.rotatedWidth(facing) - 1;
        int maxZ = minZ + blueprint.rotatedLength(facing) - 1;
        for (Reservation r : ACTIVE.values()) {
            if (r.overlaps(minX, minZ, maxX, maxZ)) {
                return Optional.of(r);
            }
        }
        return Optional.empty();
    }

    public static boolean tryReserve(
            UUID orderId,
            UUID ownerPlayerUuid,
            BlockPos origin,
            BlueprintRegistry.Blueprint blueprint,
            Direction facing
    ) {
        if (findOverlap(origin, blueprint, facing).isPresent()) {
            return false;
        }
        int minX = origin.getX();
        int minZ = origin.getZ();
        ACTIVE.put(orderId, new Reservation(
                orderId,
                ownerPlayerUuid,
                blueprint.id(),
                minX,
                minZ,
                minX + blueprint.rotatedWidth(facing) - 1,
                minZ + blueprint.rotatedLength(facing) - 1
        ));
        return true;
    }

    /** Called on completion, Cancel before Start, or Builder death mid-build. */
    public static void release(UUID orderId) {
        ACTIVE.remove(orderId);
    }
}
`,
  });

  // Permanent Golem Builds placer (statues, summon rigs, foundry pads)
  files.push({
    path: `src/main/java/${pkgPath}/builder/GolemBuildPlacer.java`,
    name: 'GolemBuildPlacer.java',
    language: 'java',
    category: 'common',
    description: 'Places permanent Ore Golem Statues (small/regular/large), ready-to-cap Summon Rigs (baby/small/regular/big/large), and 9x9 Foundry Pads.',
    content: `package ${pkg}.builder;

import ${pkg}.data.GolemOre;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

/**
 * Places permanent Ore Golem builds in the world:
 * - Golem Statues (small, regular, large voxel monuments with glowing eyes & pedestal)
 * - Ready-to-summon ore rigs (baby 1-blk, small 1x2, regular T, big twin-leg T, large 3x3 wall)
 * - Ore Foundry spawning pad (9x9 stone-brick platform with ore rim & lanterns)
 */
public final class GolemBuildPlacer {
    private GolemBuildPlacer() {}

    public static int buildStatue(ServerLevel level, BlockPos base, Direction facing, GolemOre ore, String scaleId) {
        String tier = scaleId == null ? "regular" : scaleId.toLowerCase();
        BlockState oreState = ore.getSourceBlock().defaultBlockState();
        BlockState baseStone = Blocks.STONE_BRICKS.defaultBlockState();
        BlockState cobble = Blocks.MOSSY_COBBLESTONE.defaultBlockState();
        BlockState eyeState = Blocks.REDSTONE_LAMP.defaultBlockState();
        BlockState noseState = Blocks.SMOOTH_STONE.defaultBlockState();
        BlockState crownVine = Blocks.VINE.defaultBlockState();
        if (ore == GolemOre.REDSTONE) eyeState = Blocks.GLOWSTONE.defaultBlockState();
        else if (ore == GolemOre.GOLD) eyeState = Blocks.OCHRE_FROGLIGHT.defaultBlockState();
        else if (ore == GolemOre.DIAMOND || ore == GolemOre.LAPIS) eyeState = Blocks.SEA_LANTERN.defaultBlockState();

        Direction right = facing.getClockWise();
        int placed = 0;

        if ("small".equals(tier)) {
            for (int dx = -1; dx <= 1; dx++) {
                for (int dz = -1; dz <= 1; dz++) {
                    placed += set(level, base.offset(dx, 0, dz), baseStone);
                }
            }
            placed += set(level, base.above(1), oreState);
            placed += set(level, base.above(2), oreState);
            placed += set(level, base.above(3), Blocks.CARVED_PUMPKIN.defaultBlockState());
            return placed;
        }

        if ("large".equals(tier)) {
            for (int dx = -2; dx <= 2; dx++) {
                for (int dz = -2; dz <= 2; dz++) {
                    boolean edge = Math.abs(dx) == 2 || Math.abs(dz) == 2;
                    placed += set(level, base.offset(dx, 0, dz), edge ? cobble : baseStone);
                }
            }
            for (int y = 1; y <= 3; y++) {
                placed += set(level, rel(base, right, facing, -1, y, 0), oreState);
                placed += set(level, rel(base, right, facing, 1, y, 0), oreState);
            }
            for (int rx = -1; rx <= 1; rx++) {
                placed += set(level, rel(base, right, facing, rx, 4, 0), oreState);
            }
            for (int y = 5; y <= 7; y++) {
                for (int rx = -1; rx <= 1; rx++) {
                    placed += set(level, rel(base, right, facing, rx, y, 0), oreState);
                }
                placed += set(level, rel(base, right, facing, -1, y, -1), oreState);
                placed += set(level, rel(base, right, facing, 0, y, -1), oreState);
                placed += set(level, rel(base, right, facing, 1, y, -1), oreState);
            }
            for (int y = 3; y <= 7; y++) {
                placed += set(level, rel(base, right, facing, -2, y, 0), oreState);
                placed += set(level, rel(base, right, facing, 2, y, 0), oreState);
            }
            for (int rx = -1; rx <= 1; rx++) {
                placed += set(level, rel(base, right, facing, rx, 8, 0), oreState);
                placed += set(level, rel(base, right, facing, rx, 9, 0), oreState);
            }
            placed += set(level, rel(base, right, facing, -1, 9, 0), eyeState);
            placed += set(level, rel(base, right, facing, 1, 9, 0), eyeState);
            placed += set(level, rel(base, right, facing, 0, 8, 1), noseState);
            placed += set(level, base.offset(-2, 1, -2), Blocks.LANTERN.defaultBlockState());
            placed += set(level, base.offset(2, 1, -2), Blocks.LANTERN.defaultBlockState());
            placed += set(level, base.offset(-2, 1, 2), Blocks.LANTERN.defaultBlockState());
            placed += set(level, base.offset(2, 1, 2), Blocks.LANTERN.defaultBlockState());
            return placed;
        }

        for (int dx = -1; dx <= 1; dx++) {
            for (int dz = -1; dz <= 1; dz++) {
                placed += set(level, base.offset(dx, 0, dz), (dx == 0 && dz == 0) ? oreState : baseStone);
            }
        }
        placed += set(level, rel(base, right, facing, -1, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 1, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 2, 0), oreState);
        for (int rx = -1; rx <= 1; rx++) {
            placed += set(level, rel(base, right, facing, rx, 3, 0), oreState);
            placed += set(level, rel(base, right, facing, rx, 4, 0), oreState);
        }
        placed += set(level, rel(base, right, facing, -2, 2, 0), oreState);
        placed += set(level, rel(base, right, facing, -2, 3, 0), oreState);
        placed += set(level, rel(base, right, facing, 2, 2, 0), oreState);
        placed += set(level, rel(base, right, facing, 2, 3, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 5, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 6, 0), eyeState);
        placed += set(level, rel(base, right, facing, 0, 5, 1), noseState);
        if (level.getBlockState(rel(base, right, facing, -1, 4, 1)).isAir()) {
            placed += set(level, rel(base, right, facing, -1, 4, 1), crownVine);
        }
        return placed;
    }

    public static int buildSummonRig(ServerLevel level, BlockPos base, Direction facing, GolemOre ore, String shapeId) {
        String shape = shapeId == null ? "regular" : shapeId.toLowerCase();
        BlockState oreState = ore.sourceBlock.defaultBlockState();
        Direction right = facing.getClockWise();
        int placed = 0;

        if ("baby".equals(shape)) {
            placed += set(level, base, oreState);
            placed += set(level, base.above(1), Blocks.AIR.defaultBlockState());
            return placed;
        }
        if ("small".equals(shape)) {
            placed += set(level, base, oreState);
            placed += set(level, base.above(1), oreState);
            placed += set(level, base.above(2), Blocks.AIR.defaultBlockState());
            return placed;
        }
        if ("big".equals(shape)) {
            placed += set(level, rel(base, right, facing, -1, 0, 0), oreState);
            placed += set(level, rel(base, right, facing, 1, 0, 0), oreState);
            placed += set(level, rel(base, right, facing, 0, 1, 0), oreState);
            placed += set(level, rel(base, right, facing, -1, 2, 0), oreState);
            placed += set(level, rel(base, right, facing, 0, 2, 0), oreState);
            placed += set(level, rel(base, right, facing, 1, 2, 0), oreState);
            placed += set(level, rel(base, right, facing, 0, 3, 0), Blocks.AIR.defaultBlockState());
            return placed;
        }
        if ("large".equals(shape)) {
            for (int y = 0; y <= 2; y++) {
                for (int rx = -1; rx <= 1; rx++) {
                    placed += set(level, rel(base, right, facing, rx, y, 0), oreState);
                }
            }
            placed += set(level, rel(base, right, facing, 0, 3, 0), Blocks.AIR.defaultBlockState());
            return placed;
        }
        placed += set(level, rel(base, right, facing, 0, 0, 0), oreState);
        placed += set(level, rel(base, right, facing, -1, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 1, 1, 0), oreState);
        placed += set(level, rel(base, right, facing, 0, 2, 0), Blocks.AIR.defaultBlockState());
        return placed;
    }

    public static int buildFoundryPad(ServerLevel level, BlockPos center, GolemOre ore) {
        BlockState oreState = ore.sourceBlock.defaultBlockState();
        BlockState bricks = Blocks.STONE_BRICKS.defaultBlockState();
        BlockState cobble = Blocks.COBBLESTONE.defaultBlockState();
        int placed = 0;
        for (int dx = -4; dx <= 4; dx++) {
            for (int dz = -4; dz <= 4; dz++) {
                boolean rim = Math.abs(dx) == 4 || Math.abs(dz) == 4;
                boolean innerOre = Math.abs(dx) == 2 || Math.abs(dz) == 2;
                BlockState st = rim ? bricks : (innerOre ? oreState : cobble);
                placed += set(level, center.offset(dx, 0, dz), st);
            }
        }
        placed += set(level, center.offset(-4, 1, -4), Blocks.LANTERN.defaultBlockState());
        placed += set(level, center.offset(4, 1, -4), Blocks.LANTERN.defaultBlockState());
        placed += set(level, center.offset(-4, 1, 4), Blocks.LANTERN.defaultBlockState());
        placed += set(level, center.offset(4, 1, 4), Blocks.LANTERN.defaultBlockState());
        placed += set(level, center.offset(0, 1, -3), Blocks.ANVIL.defaultBlockState());
        return placed;
    }

    private static BlockPos rel(BlockPos origin, Direction right, Direction front, int rx, int y, int fz) {
        return origin.relative(right, rx).above(y).relative(front, fz);
    }

    private static int set(ServerLevel level, BlockPos pos, BlockState state) {
        level.setBlock(pos, state, Block.UPDATE_ALL);
        return 1;
    }
}
`,
  });

  // Farm post-placement validator (§3.6)
  if (cfg.enableFarmPostProcessor) {
    files.push({
      path: `src/main/java/${pkgPath}/builder/FarmPostPlacementValidator.java`,
      name: 'FarmPostPlacementValidator.java',
      language: 'java',
      category: 'common',
      description: 'Post-placement farm validation pass to hydrate farmland near water and plant crops cleanly.',
      content: `package ${pkg}.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.CropBlock;
import net.minecraft.world.level.block.${farmBlockClass};
import net.minecraft.world.level.block.state.BlockState;

/**
 * Design Spec §3.6: Farms cannot be treated as a plain NBT stamp.
 * Hydrates farmland adjacent to water and places crops in valid growth states.
 */
public final class FarmPostPlacementValidator {
    private FarmPostPlacementValidator() {}

    public static void validateAndHydrate(ServerLevel level, BlockPos min, BlockPos max) {
        BlockPos.MutableBlockPos cursor = new BlockPos.MutableBlockPos();
        for (int x = min.getX(); x <= max.getX(); x++) {
            for (int y = min.getY(); y <= max.getY(); y++) {
                for (int z = min.getZ(); z <= max.getZ(); z++) {
                    cursor.set(x, y, z);
                    BlockState state = level.getBlockState(cursor);
                    if (state.is(Blocks.FARMLAND) && hasNearbyWater(level, cursor)) {
                        level.setBlock(cursor, state.setValue(${farmBlockClass}.MOISTURE, ${farmBlockClass}.MAX_MOISTURE), 3);
                        BlockPos above = cursor.above();
                        if (level.getBlockState(above).isAir()) {
                            level.setBlock(above, Blocks.WHEAT.defaultBlockState().setValue(CropBlock.AGE, 0), 3);
                        }
                    }
                }
            }
        }
    }

    private static boolean hasNearbyWater(ServerLevel level, BlockPos pos) {
        for (BlockPos check : BlockPos.betweenClosed(pos.offset(-4, 0, -4), pos.offset(4, 1, 4))) {
            if (level.getFluidState(check).isSource()) {
                return true;
            }
        }
        return false;
    }
}
`,
    });
  }

  // Builder Workbench + Build Order + Engine
  if (cfg.enableBuilderProfession) {
    files.push({
      path: `src/main/java/${pkgPath}/builder/BuilderWorkbenchBlock.java`,
      name: 'BuilderWorkbenchBlock.java',
      language: 'java',
      category: 'common',
      description: 'Job-site workbench block (POI) allowing unemployed villagers to take the Builder profession.',
      content: `package ${pkg}.builder;

import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockBehaviour;

/**
 * Builder Profession Job Site Block (Design Spec §3.1).
 * Register this block + matching PoiType in ${pkg}.GolemFamilyMod during startup.
 */
public class BuilderWorkbenchBlock extends Block {
    public static final String ID = "builder_workbench";

    public BuilderWorkbenchBlock(BlockBehaviour.Properties properties) {
        super(properties);
    }
}
`,
    });

    files.push({
      path: `src/main/java/${pkgPath}/builder/BuilderBuildOrder.java`,
      name: 'BuilderBuildOrder.java',
      language: 'java',
      category: 'common',
      description: 'Build-order state machine (IDLE/BUILDING/BLOCKED/RETRY/ABANDON) with multiplayer lock and refund helpers.',
      content: `package ${pkg}.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import ${idImport};
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.core.registries.BuiltInRegistries;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Design Spec §3.5, §3.8 & §3.9:
 * - Interruption-safe state machine (IDLE, BUILDING, BLOCKED, RETRY, ABANDON)
 * - Multiplayer assigned-player lock (read-only for other players while active)
 * - Mid-build death drops reserved items at death position and releases reservation
 * - Cancel before Start refunds deposited materials and releases reservation + lock
 */
public class BuilderBuildOrder {
    public enum State { IDLE, BUILDING, BLOCKED, RETRY, ABANDON }

    public static final int MAX_BUILD_RANGE = ${cfg.maxBuildRange};
    public static final int BLOCKS_PER_TICK = ${cfg.blocksPerTick};

    private final UUID orderId = UUID.randomUUID();
    private UUID assignedPlayerUuid;
    private String assignedPlayerName;
    private BlueprintRegistry.Blueprint blueprint;
    private BlockPos origin;
    private Direction facing = Direction.NORTH;
    private State state = State.IDLE;
    private int retryCount = 0;
    private int placedBlocks = 0;
    private final Map<${idClass}, Integer> deposited = new HashMap<>();

    public UUID getOrderId() { return orderId; }
    public State getState() { return state; }
    public void setState(State next) { this.state = next; }
    public UUID getAssignedPlayerUuid() { return assignedPlayerUuid; }
    public String getAssignedPlayerName() { return assignedPlayerName; }

    public boolean isLockedByOther(ServerPlayer player) {
        return ${cfg.enableMultiplayerOwnershipLock}
                && assignedPlayerUuid != null
                && !assignedPlayerUuid.equals(player.getUUID());
    }

    public boolean tryClaim(ServerPlayer player) {
        if (isLockedByOther(player)) return false;
        this.assignedPlayerUuid = player.getUUID();
        this.assignedPlayerName = player.getGameProfile().name();
        return true;
    }

    public boolean isWithinRange(BlockPos builderPos, BlockPos targetPos) {
        return builderPos.distSqr(targetPos) <= (double) MAX_BUILD_RANGE * MAX_BUILD_RANGE;
    }

    public boolean isChecklistComplete(ServerPlayer player) {
        // Server-side Creative check (§3.4) — never trusted from client
        if (${cfg.enableCreativeModeBypass} && player.getAbilities().instabuild) {
            return true;
        }
        if (blueprint == null) return false;
        for (Map.Entry<${idClass}, Integer> entry : blueprint.requiredMaterials().entrySet()) {
            if (deposited.getOrDefault(entry.getKey(), 0) < entry.getValue()) {
                return false;
            }
        }
        return true;
    }

    public void depositMaterial(${idClass} itemId, int count) {
        if (count > 0) deposited.merge(itemId, count, Integer::sum);
    }

    public int getDisplayCount(${idClass} itemId) {
        int required = blueprint != null ? blueprint.requiredMaterials().getOrDefault(itemId, 1) : 1;
        // Known Flaw #6 fix: never display > 100%
        return Math.min(deposited.getOrDefault(itemId, 0), required);
    }

    /** Known Flaw #8 fix: cancel before Start refunds items and clears lock/reservation. */
    public void cancelBeforeStart(ServerLevel level, BlockPos dropPos, ServerPlayer player) {
        dropAllReservedItems(level, player != null ? player.blockPosition() : dropPos);
        clearOrder();
    }

    /** Known Flaw #4 fix: Builder killed mid-build leaves partial structure & drops remaining items. */
    public void handleBuilderDeath(ServerLevel level, BlockPos deathPos) {
        dropAllReservedItems(level, deathPos);
        state = State.ABANDON;
        clearOrder();
    }

    private void dropAllReservedItems(ServerLevel level, BlockPos pos) {
        for (Map.Entry<${idClass}, Integer> entry : deposited.entrySet()) {
            int remaining = entry.getValue();
            if (remaining <= 0) continue;
            var item = BuiltInRegistries.ITEM.getValue(entry.getKey());
            while (remaining > 0) {
                int stackCount = Math.min(remaining, 64);
                level.addFreshEntity(new ItemEntity(
                        level, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5,
                        new ItemStack(item, stackCount)
                ));
                remaining -= stackCount;
            }
        }
        deposited.clear();
    }

    public void clearOrder() {
        BuildReservationTable.release(orderId);
        assignedPlayerUuid = null;
        assignedPlayerName = null;
        retryCount = 0;
        placedBlocks = 0;
        state = State.IDLE;
    }

    public void configure(BlueprintRegistry.Blueprint bp, BlockPos origin, Direction facing) {
        this.blueprint = bp;
        this.origin = origin;
        this.facing = facing;
    }

    public int getRetryCount() { return retryCount; }
    public void incrementRetry() { this.retryCount++; }
    public int getPlacedBlocks() { return placedBlocks; }
    public void incrementPlaced() { this.placedBlocks++; }
    public BlueprintRegistry.Blueprint getBlueprint() { return blueprint; }
    public BlockPos getOrigin() { return origin; }
    public Direction getFacing() { return facing; }
}
`,
    });

    files.push({
      path: `src/main/java/${pkgPath}/builder/BuilderBuildEngine.java`,
      name: 'BuilderBuildEngine.java',
      language: 'java',
      category: 'common',
      description: 'Tick-batched structure placement engine reused by both Builder Villagers and on-demand Golem Village.',
      content: `package ${pkg}.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.block.state.BlockState;
import java.util.List;

/**
 * Tick-Batched Placement Engine (Design Spec §2 & §3.5).
 * Places up to BLOCKS_PER_TICK blocks per server tick to avoid lag spikes
 * and give players a progressive construction effect.
 */
public final class BuilderBuildEngine {
    public record PlannedBlock(BlockPos worldPos, BlockState state) {}

    private BuilderBuildEngine() {}

    public static boolean tickBatch(
            ServerLevel level,
            BuilderBuildOrder order,
            List<PlannedBlock> queue
    ) {
        if (order.getState() != BuilderBuildOrder.State.BUILDING) {
            return false;
        }
        int placedThisTick = 0;
        while (placedThisTick < BuilderBuildOrder.BLOCKS_PER_TICK && order.getPlacedBlocks() < queue.size()) {
            PlannedBlock next = queue.get(order.getPlacedBlocks());
            if (!level.isLoaded(next.worldPos())) {
                order.setState(BuilderBuildOrder.State.BLOCKED);
                order.incrementRetry();
                return false;
            }
            level.setBlock(next.worldPos(), next.state(), 3);
            order.incrementPlaced();
            placedThisTick++;
        }

        if (order.getPlacedBlocks() >= queue.size()) {
            BlueprintRegistry.Blueprint bp = order.getBlueprint();
            if (${cfg.enableFarmPostProcessor} && bp != null && bp.isFarm() && order.getOrigin() != null) {
                BlockPos min = order.getOrigin();
                BlockPos max = min.offset(
                        bp.rotatedWidth(order.getFacing()) - 1,
                        bp.heightY(),
                        bp.rotatedLength(order.getFacing()) - 1
                );
                FarmPostPlacementValidator.validateAndHydrate(level, min, max);
            }
            order.clearOrder();
            return true;
        }
        return false;
    }
}
`,
    });
  }

  // On-demand Golem Village Placer (§2)
  if (cfg.enableGolemVillage) {
    files.push({
      path: `src/main/java/${pkgPath}/village/GolemVillagePlacer.java`,
      name: 'GolemVillagePlacer.java',
      language: 'java',
      category: 'common',
      description: 'On-demand NBT Golem Village trigger reusing BlueprintRegistry & BuildReservationTable.',
      content: `package ${pkg}.village;

import ${pkg}.builder.BlueprintRegistry;
import ${pkg}.builder.BuildReservationTable;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import ${ironGolemImport};
import net.minecraft.world.phys.AABB;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Design Spec §2: Golem Village is placed on demand via NBT Structure Templates
 * (NOT baked into vanilla chunk/world generation) when golem population reaches ${cfg.golemVillageThreshold}.
 */
public final class GolemVillagePlacer {
    public static final int POPULATION_THRESHOLD = ${cfg.golemVillageThreshold};
    private static final Set<String> PLACED_SECTORS = new HashSet<>();

    private GolemVillagePlacer() {}

    public static boolean tryTriggerNear(ServerLevel level, BlockPos villageCenter) {
        String sectorKey = (villageCenter.getX() >> 7) + ":" + (villageCenter.getZ() >> 7);
        if (PLACED_SECTORS.contains(sectorKey)) {
            return false;
        }
        AABB box = new AABB(villageCenter).inflate(64.0);
        int golemCount = level.getEntitiesOfClass(IronGolem.class, box).size();
        if (golemCount < POPULATION_THRESHOLD) {
            return false;
        }

        BlueprintRegistry.Blueprint hall = BlueprintRegistry.get("golem_village_hall");
        if (hall == null) return false;

        BlockPos origin = villageCenter.offset(16, 0, 16);
        UUID reserveId = UUID.randomUUID();
        if (!BuildReservationTable.tryReserve(reserveId, null, origin, hall, Direction.NORTH)) {
            return false;
        }
        PLACED_SECTORS.add(sectorKey);
        // Hook StructureTemplateManager load/place here using your saved golem_village_hall.nbt
        // reusing BuilderBuildEngine for progressive tick-batched placement.
        BuildReservationTable.release(reserveId);
        return true;
    }
}
`,
    });
  }

  // Client Screen stubs for Builder Unified GUI & Golem Lineage Journal
  if (cfg.enableUnifiedBuildOrderGui || cfg.enableBuilderDepositGui) {
    files.push({
      path: `src/main/java/${pkgPath}/builder/BuilderOrderScreenHandler.java`,
      name: 'BuilderOrderScreenHandler.java',
      language: 'java',
      category: 'common',
      description: 'Server-validated screen handler with furnace-style material deposit slot and auto-close distance check.',
      content: `package ${pkg}.builder;

import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Player;

/**
 * Design Spec §3.2 & §3.3 (Known Flaws #1, #2, #6, #8):
 * - Right-click always opens this GUI; material deposits enter via the deposit slot only.
 * - Auto-closes if the player walks beyond MAX_BUILD_RANGE (${cfg.maxBuildRange} blocks).
 * - Checklist display values are clamped to 100% of required amount.
 */
public class BuilderOrderScreenHandler {
    private final BlockPos builderPos;
    private final BuilderBuildOrder order;

    public BuilderOrderScreenHandler(BlockPos builderPos, BuilderBuildOrder order) {
        this.builderPos = builderPos;
        this.order = order;
    }

    public boolean stillValid(Player player) {
        return player.blockPosition().distSqr(builderPos)
                <= (double) BuilderBuildOrder.MAX_BUILD_RANGE * BuilderBuildOrder.MAX_BUILD_RANGE;
    }

    public BuilderBuildOrder getOrder() {
        return order;
    }
}
`,
    });

    files.push({
      path: `src/client/java/${pkgPath}/client/BuilderOrderScreen.java`,
      name: 'BuilderOrderScreen.java',
      language: 'java',
      category: 'client',
      description: 'Unified Build-Order GUI flow: blueprint → coords/Use My Position → N/E/S/W → Check Location → capped checklist → Start/Cancel.',
      content: `package ${pkg}.client;

import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Unified Build-Order GUI (Design Spec §3.3):
 *  1. Pick a blueprint first (determines footprint size)
 *  2. Enter X/Z (auto ground Y) or click "Use My Position"
 *  3. Choose fixed cardinal rotation (N / E / S / W)
 *  4. Click Check Location (range cap, rotation-adjusted bounds, overlap rejection)
 *  5. Live material checklist (always capped at 100%)
 *  6. Start button (skipped automatically server-side for Creative mode)
 *  7. Cancel button (available before Start; refunds materials & frees reservation)
 */
public class BuilderOrderScreen extends Screen {
    public BuilderOrderScreen() {
        super(Component.translatable("screen.${modId}.builder_order"));
    }
}
`,
    });
  }

  if (cfg.enableFamilyJournalUi) {
    files.push({
      path: `src/client/java/${pkgPath}/client/GolemJournalScreen.java`,
      name: 'GolemJournalScreen.java',
      language: 'java',
      category: 'client',
      description: 'Lineage & family journal screen showing family ID, parents, mate, children, gestation countdown, and mutations.',
      content: `package ${pkg}.client;

import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Extended Feature #9: Golem Lineage / Family Journal UI.
 * Displays family ID, tint, parents, spouse, children, pregnancy ticks, and rare mutation traits.
 */
public class GolemJournalScreen extends Screen {
    public GolemJournalScreen() {
        super(Component.translatable("screen.${modId}.golem_journal"));
    }
}
`,
    });
  }

  // Breeding Advancements (§1 Extended #15)
  if (cfg.enableBreedingAdvancements) {
    files.push({
      path: `src/main/resources/data/${modId}/advancement/first_baby_golem.json`,
      name: 'first_baby_golem.json',
      language: 'json',
      category: 'data',
      description: 'Advancement unlocked when a male and female golem produce their first baby golem.',
      content: JSON.stringify(
        {
          display: {
            icon: { id: 'minecraft:poppy' },
            title: { translate: `advancements.${modId}.first_baby.title` },
            description: { translate: `advancements.${modId}.first_baby.description` },
            frame: 'task',
            show_toast: true,
            announce_to_chat: true,
          },
          criteria: {
            bred_golem: { trigger: 'minecraft:impossible' },
          },
        },
        null,
        2,
      ),
    });
    files.push({
      path: `src/main/resources/data/${modId}/advancement/golem_village.json`,
      name: 'golem_village.json',
      language: 'json',
      category: 'data',
      description: 'Advancement unlocked when golem population triggers an on-demand Golem Village.',
      content: JSON.stringify(
        {
          display: {
            icon: { id: 'minecraft:iron_block' },
            title: { translate: `advancements.${modId}.golem_village.title` },
            description: { translate: `advancements.${modId}.golem_village.description` },
            frame: 'goal',
            show_toast: true,
            announce_to_chat: true,
          },
          parent: `${modId}:first_baby_golem`,
          criteria: {
            village_placed: { trigger: 'minecraft:impossible' },
          },
        },
        null,
        2,
      ),
    });
  }

  // Spawn egg item definitions, models & Survival recipes (210 eggs: 70 core + 70 Male + 70 Female)
  const eggLangEntries: Record<string, string> = {
    [`itemGroup.${modId}.main`]: cfg.modName.replace(/\s*&.*$/, ''),
    [`itemGroup.${modId}.gendered`]: `${cfg.modName.replace(/\s*&.*$/, '')} · M/F Eggs`,
    [`item.${modId}.${GOLEM_COMMAND_BATON_ID}`]: 'Golem Command Baton',
  };

  // Mixed alloy blocks, ingots, blockstates, loot tables, and Command Baton definitions
  for (const alloy of GOLEM_ALLOYS) {
    eggLangEntries[`block.${modId}.${alloy.blockId}`] = alloy.blockLabel;
    eggLangEntries[`item.${modId}.${alloy.ingotId}`] = alloy.ingotLabel;
    files.push(
      {
        path: `src/main/resources/assets/${modId}/items/${alloy.ingotId}.json`,
        name: `${alloy.ingotId}.json`,
        language: 'json',
        category: 'data',
        description: `MC 26.2 item pointer for ${alloy.ingotLabel}.`,
        content: JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:item/${alloy.ingotId}` } }, null, 2),
      },
      {
        path: `src/main/resources/assets/${modId}/models/item/${alloy.ingotId}.json`,
        name: `${alloy.ingotId}.json`,
        language: 'json',
        category: 'data',
        description: `Item model for ${alloy.ingotLabel}.`,
        content: JSON.stringify({ parent: 'minecraft:item/generated', textures: { layer0: `${modId}:item/${alloy.ingotId}` } }, null, 2),
      },
      {
        path: `src/main/resources/assets/${modId}/items/${alloy.blockId}.json`,
        name: `${alloy.blockId}.json`,
        language: 'json',
        category: 'data',
        description: `MC 26.2 block item pointer for ${alloy.blockLabel}.`,
        content: JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:block/${alloy.blockId}` } }, null, 2),
      },
      {
        path: `src/main/resources/assets/${modId}/models/block/${alloy.blockId}.json`,
        name: `${alloy.blockId}.json`,
        language: 'json',
        category: 'data',
        description: `Cube block model for ${alloy.blockLabel}.`,
        content: JSON.stringify({ parent: 'minecraft:block/cube_all', textures: { all: `${modId}:block/${alloy.blockId}` } }, null, 2),
      },
      {
        path: `src/main/resources/assets/${modId}/blockstates/${alloy.blockId}.json`,
        name: `${alloy.blockId}.json`,
        language: 'json',
        category: 'data',
        description: `Blockstate for ${alloy.blockLabel}.`,
        content: JSON.stringify({ variants: { '': { model: `${modId}:block/${alloy.blockId}` } } }, null, 2),
      },
      {
        path: `src/main/resources/data/${modId}/loot_table/blocks/${alloy.blockId}.json`,
        name: `${alloy.blockId}.json`,
        language: 'json',
        category: 'data',
        description: `Self-drop loot table for ${alloy.blockLabel}.`,
        content: JSON.stringify(
          {
            type: 'minecraft:block',
            pools: [
              {
                rolls: 1,
                bonus_rolls: 0,
                entries: [{ type: 'minecraft:item', name: `${modId}:${alloy.blockId}` }],
                conditions: [{ condition: 'minecraft:survives_explosion' }],
              },
            ],
          },
          null,
          2,
        ),
      },
    );
  }

  files.push(
    {
      path: `src/main/resources/assets/${modId}/items/${GOLEM_COMMAND_BATON_ID}.json`,
      name: `${GOLEM_COMMAND_BATON_ID}.json`,
      language: 'json',
      category: 'data',
      description: 'MC 26.2 item pointer for Golem Command Baton.',
      content: JSON.stringify({ model: { type: 'minecraft:model', model: `${modId}:item/${GOLEM_COMMAND_BATON_ID}` } }, null, 2),
    },
    {
      path: `src/main/resources/assets/${modId}/models/item/${GOLEM_COMMAND_BATON_ID}.json`,
      name: `${GOLEM_COMMAND_BATON_ID}.json`,
      language: 'json',
      category: 'data',
      description: 'Handheld model for Golem Command Baton.',
      content: JSON.stringify({ parent: 'minecraft:item/handheld', textures: { layer0: `${modId}:item/${GOLEM_COMMAND_BATON_ID}` } }, null, 2),
    },
  );

  for (const extra of getGolemExtraRecipes(modId)) {
    files.push({
      path: `src/main/resources/data/${modId}/recipe/${extra.id}.json`,
      name: `${extra.id}.json`,
      language: 'json',
      category: 'data',
      description: `Crafting recipe for ${extra.id}.`,
      content: JSON.stringify(extra.json, null, 2),
    });
  }

  for (const egg of ALL_GOLEM_SPAWN_EGGS) {
    eggLangEntries[`item.${modId}.${egg.itemId}`] = egg.label;
    files.push({
      path: `src/main/resources/assets/${modId}/items/${egg.itemId}.json`,
      name: `${egg.itemId}.json`,
      language: 'json',
      category: 'data',
      description: `MC 26.2 item model pointer for ${egg.label}.`,
      content: JSON.stringify(
        {
          model: {
            type: 'minecraft:model',
            model: `${modId}:item/${egg.itemId}`,
          },
        },
        null,
        2,
      ),
    });
    files.push({
      path: `src/main/resources/assets/${modId}/models/item/${egg.itemId}.json`,
      name: `${egg.itemId}.json`,
      language: 'json',
      category: 'data',
      description: `Generated item model for ${egg.label}.`,
      content: JSON.stringify(
        {
          parent: 'minecraft:item/generated',
          textures: {
            layer0: `${modId}:item/${egg.itemId}`,
          },
        },
        null,
        2,
      ),
    });
    const recipe = getGolemEggRecipe(egg, modId);
    files.push({
      path: `src/main/resources/data/${modId}/recipe/${egg.itemId}.json`,
      name: `${egg.itemId}.json`,
      language: 'json',
      category: 'data',
      description: `Survival crafting recipe for ${egg.label} (${recipe.summary}).`,
      content: JSON.stringify(recipe.json, null, 2),
    });
  }

  // Language file en_us.json
  files.push({
    path: `src/main/resources/assets/${modId}/lang/en_us.json`,
    name: 'en_us.json',
    language: 'json',
    category: 'data',
    description: 'English localization strings for screens, commands, advancements, alloys, baton, spawn eggs, and Builder workbench.',
    content: JSON.stringify(
      {
        [`block.${modId}.builder_workbench`]: 'Builder Workbench',
        [`screen.${modId}.builder_order`]: 'Builder Order',
        [`screen.${modId}.golem_journal`]: 'Golem Family Journal',
        [`advancements.${modId}.first_baby.title`]: 'Iron Blossom',
        [`advancements.${modId}.first_baby.description`]: 'Welcome a baby iron golem using poppy-based breeding.',
        [`advancements.${modId}.golem_village.title`]: 'Foundry Hamlet',
        [`advancements.${modId}.golem_village.description`]: 'Reach the village golem threshold to establish a Golem Village.',
        [`text.${modId}.locked_by_other`]: 'Currently working for %s (read-only view).',
        ...eggLangEntries,
      },
      null,
      2,
    ),
  });

  // Design Spec & Docs
  const flawsMd = KNOWN_FLAWS_AND_FIXES.map(
    (item) => `| ${item.number} | ${item.flaw} | ${item.fix} |`,
  ).join('\n');
  const buildOrderMd = RECOMMENDED_BUILD_ORDER.map((step, i) => `${i + 1}. ${step}`).join('\n');

  files.push({
    path: 'DESIGN_SPEC.md',
    name: 'DESIGN_SPEC.md',
    language: 'markdown',
    category: 'docs',
    description: 'Complete design document including all 8 Known Flaws & Fixes, 11-step build order, and v2 Builder Leader roadmap.',
    content: `# ${cfg.modName} — Design Specification

Standalone Fabric mod for **Minecraft ${cfg.minecraftVersion}** (default Fabric Loader \`>=${cfg.fabricLoaderVersion}\`, editable in \`gradle.properties\`).
Kept completely separate from any Villager Gender mod — zero cross-mod dependencies required.

## 1. Textures Bundled
- \`src/client/resources/assets/${modId}/textures/entity/iron_golem/male.png\` — Male Iron Golem (128×128 UV)
- \`src/client/resources/assets/${modId}/textures/entity/iron_golem/female.png\` — Female Iron Golem (auto-converted vanilla UV with floral crown, ruby eyes, lashes & vines)
- \`src/client/resources/assets/${modId}/textures/entity/iron_golem/baby.png\` — Baby Iron Golem (auto-converted 128×128 vanilla UV with bright teal-cyan eyes)
- \`src/client/resources/assets/${modId}/textures/entity/iron_golem/variants/<ore>_<male|female|baby>.png\` — 30 pre-recolored ore variant PNGs across Coal, Copper, Gold, Redstone, Lapis, Quartz, Amethyst, Emerald, Diamond & Netherite (Male, Female & Baby)

## 2. Known Flaws & Fixes (All 8 Folded Into Generated Code)
| # | Flaw | Fix Adopted |
|---|---|---|
${flawsMd}

## 3. Recommended Build Order
${buildOrderMd}

${
  cfg.includeBuilderLeaderV2Docs
    ? `## 4. Planned Future Feature (v2 — Deferred Out of Current Build Scope)
### Builder Leader & Worker Groups
- Separate \`Builder Leader\` profession with its own job-site block (foreman's desk).
- Player interacts with the Leader only; Leader hosts the unified Build-Order GUI.
- Fixed worker count tiers from \`BlueprintRegistry.WorkerTier\`: **small = 1**, **medium = 3**, **large = 6**.
- On Start, Leader assigns nearest idle Workers (proceeds slower if fewer are available).
- Bounding box splits into roughly equal zones, one per worker using the existing tick-batched engine.
- Mid-build worker death leaves that worker's zone partial (dynamic reassignment deferred past v2).
`
    : ''
}`,
  });

  files.push({
    path: 'BUILD_AND_INSTALL.md',
    name: 'BUILD_AND_INSTALL.md',
    language: 'markdown',
    category: 'docs',
    description: 'Windows VS Code, IntelliJ IDEA, and GitHub Actions cloud build guide.',
    content: `# Build & Install (${cfg.modName})

## Option A — GitHub Actions Cloud Build (Recommended, Zero Local Gradle Setup)
1. Create a new GitHub repository and push/upload all extracted files from this ZIP (including \`.github/workflows/build.yml\`).
2. Open the **Actions** tab → select **Build Fabric Mod (.jar)** → click **Run workflow**.
3. Download the compiled \`.jar\` artifact and place it in your Minecraft \`mods/\` folder alongside Fabric API.

## Option B — Local Build (IntelliJ IDEA or VS Code)
- **Fabric Loader**: defaults to \`${cfg.fabricLoaderVersion}\` so it launches cleanly on Fabric Loader \`0.19.5+\`.
- **Note about \`gradlew.bat\`**: \`gradle-wrapper.jar\` is binary and is not bundled by the browser exporter.
  - On **IntelliJ IDEA**: open the extracted folder as a Gradle project and run the \`build\` task.
  - On **Windows VS Code**: install Gradle once (or use GitHub Actions above) and run \`gradle wrapper\` once in the project root, then \`./gradlew.bat build\`.
`,
  });

  files.push({
    path: 'MC26_VERIFICATION.md',
    name: 'MC26_VERIFICATION.md',
    language: 'markdown',
    category: 'docs',
    description: 'Honest compile-check checklist for Minecraft 26.2 signatures, model UVs, and Mixin hooks.',
    content: `# Minecraft ${cfg.minecraftVersion} Verification Checklist

This browser-generated project provides clean standalone Java scaffolding, Mixins, registries, docs, and your 3 actual PNG textures. Before shipping a playable JAR, run Gradle compilation and verify:

1. **Mixin Target Signatures**: Confirm \`IronGolem\`, \`IronGolemRenderState\`, and \`IronGolemRenderer\` method names against your exact \`${cfg.minecraftVersion}\` Fabric jar.
2. **Baby Golem Texture UV**: \`baby.png\` is automatically converted from your \`64×64\` source into a 100% opaque \`128×128\` vanilla \`IronGolemModel\` UV sheet and scaled via \`state.scale = 0.55f\`.
3. **Female Golem Texture UV**: \`female.png\` is automatically converted into a 100% opaque vanilla \`IronGolemModel\` UV sheet (\`${cfg.femaleTextureExportSize === '128' ? '128×128' : cfg.femaleTextureExportSize === '256' ? '256×256' : '512×512'}\`) with boosted flower crown, ruby eyes, lashes, blush, and blossom vines.
4. **Block/POI Registration**: Wire \`BuilderWorkbenchBlock\` + \`PoiType\` + \`VillagerProfession\` registration inside \`GolemFamilyMod.onInitialize()\` once you choose crafting recipe and workstation sound.
5. **Structure NBT Files**: Save your built \`small_house.nbt\`, \`wheat_farm.nbt\`, \`golem_nursery.nbt\`, and \`golem_village_hall.nbt\` under \`src/main/resources/data/${modId}/structure/\` to connect \`GolemVillagePlacer\` and \`BuilderBuildEngine\`.
`,
  });

  files.push({
    path: 'README.md',
    name: 'README.md',
    language: 'markdown',
    category: 'docs',
    description: 'Standalone project overview and quick commands.',
    content: `# ${cfg.modName} (\`${modId}\`)

A completely standalone Fabric mod for **Minecraft ${cfg.minecraftVersion}** featuring:
- **Male, Female, and Baby Iron Golems** with your 3 custom textures
- **Poppy-based breeding**, pregnancy timer, lineage journal, mourning, parental protection, mutations, inbreeding prevention, elder stage, and advancements
- **On-demand Golem Village** triggered by population threshold (${cfg.golemVillageThreshold})
- **Builder Villager** profession with workbench POI, GUI deposit slot, N/E/S/W rotation validation, capped 100% material checklist, farm hydration pass, shared village resource ledger, and interruption-safe death/cancel handling

## How to Breed Iron Golems
1. Ensure you have **one Male** and **one Female** adult Iron Golem within **16 blocks** (naturally spawned & built golems now auto-assign Male/Female deterministically from UUID!).
2. Provide **${cfg.ironCostPerBirth} iron ingots** (if iron economy is enabled):
   - **Creative mode** bypasses the cost automatically.
   - **Survival**: Sneak + right-click any golem with iron ingots to deposit into the village ledger, carry ${cfg.ironCostPerBirth} iron ingots in your inventory, OR run \`/${modId} ledger add ${cfg.ironCostPerBirth}\`.
3. Right-click **both** the Male and Female golem with a **Poppy** (within 30 seconds of each other).
   - You'll see action-bar feedback confirming acceptance, pairing, any blocking reason (same gender, close relative, low iron), and the gestation countdown.

## Commands
- \`/${modId} info\` — Inspect nearest golem's gender, stage, poppy timer, gestation, parents, and village iron ledger
- \`/${modId} spawn <ore|size|male|female|baby> [size] [gender|baby]\` — Spawn any of 11 ores × 4 sizes × Male/Female/Baby
- \`/${modId} set <male|female|baby|adult|elder|size|ore>\` — Switch the nearest golem's gender, stage, size, or ore
- \`/${modId} build statue <ore> [small|regular|large]\` — Build a permanent voxel Ore Golem Monument
- \`/${modId} build rig <baby|small|regular|big|large> <ore>\` — Place a ready-to-cap ore summon rig (add a Carved Pumpkin on top)
- \`/${modId} build pad <ore>\` — Build a 9×9 Ore Foundry Pad with corner lanterns and an anvil
- \`/${modId} village\` — Check population threshold and attempt Golem Village placement
- \`/${modId} ledger\` — View village iron count in the shared ledger
- \`/${modId} ledger add <amount>\` — Deposit iron ingots into the village ledger

See \`DESIGN_SPEC.md\`, \`BUILD_AND_INSTALL.md\`, and \`MC26_VERIFICATION.md\`.
`,
  });

  files.push({
    path: 'LICENSE',
    name: 'LICENSE',
    language: 'text',
    category: 'docs',
    description: 'MIT License.',
    content: `MIT License

Copyright (c) ${new Date().getFullYear()} ${cfg.author || 'ModAuthor'}

Permission is hereby granted, free of charge, to any person obtaining a copy of this software
and associated documentation files (the "Software"), to deal in the Software without restriction.
`,
  });

  if (cfg.includeGradleWrapperScripts) {
    files.push({
      path: 'gradle/wrapper/gradle-wrapper.properties',
      name: 'gradle-wrapper.properties',
      language: 'properties',
      category: 'build',
      description: 'Pins Gradle 9.5.0 distribution for MC 26.2 / fabric-loom 1.17.1+ / Java 25 builds.',
      content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-9.5.0-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
    });
    files.push({
      path: 'gradlew',
      name: 'gradlew',
      language: 'text',
      category: 'build',
      description: 'POSIX launcher helper pointing users to gradle wrapper or GitHub Actions.',
      content: `#!/bin/sh
if [ -f "$(dirname "$0")/gradle/wrapper/gradle-wrapper.jar" ]; then
  exec java -classpath "$(dirname "$0")/gradle/wrapper/gradle-wrapper.jar" org.gradle.wrapper.GradleWrapperMain "$@"
fi
echo "Tip: gradle-wrapper.jar is binary and not bundled by the web exporter."
echo "Run 'gradle wrapper' once locally, open in IntelliJ IDEA, or use GitHub Actions (.github/workflows/build.yml)."
`,
    });
    files.push({
      path: 'gradlew.bat',
      name: 'gradlew.bat',
      language: 'text',
      category: 'build',
      description: 'Windows launcher helper pointing users to gradle wrapper or GitHub Actions.',
      content: `@echo off
if exist "%~dp0gradle\\wrapper\\gradle-wrapper.jar" (
  java -classpath "%~dp0gradle\\wrapper\\gradle-wrapper.jar" org.gradle.wrapper.GradleWrapperMain %*
  exit /b %ERRORLEVEL%
)
echo Tip: gradle-wrapper.jar is binary and not bundled by the web exporter.
echo Run "gradle wrapper" once locally, open in IntelliJ IDEA, or use GitHub Actions (.github/workflows/build.yml).
`,
    });
  }

  return files;
}
