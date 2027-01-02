package com.example.villageworkforce;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleOptions;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.Container;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.ai.memory.MemoryModuleType;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.phys.AABB;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class WorkforceTaskEngine {
    private static final Map<UUID, Long> RETURN_ORDERS = new ConcurrentHashMap<>();

    private WorkforceTaskEngine() {}

    private static Block vanillaBlock(String path) {
        return BuiltInRegistries.BLOCK.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    private static Item vanillaItem(String path) {
        return BuiltInRegistries.ITEM.getValue(Identifier.fromNamespaceAndPath("minecraft", path));
    }

    private static SoundEvent workSoundForGuild(String guild) {
        String soundPath = switch (guild) {
            case "nature" -> "entity.villager.work_farmer";
            case "defense" -> "entity.villager.work_cleric";
            case "logistics" -> "entity.villager.work_cartographer";
            default -> "entity.villager.work_mason";
        };
        return BuiltInRegistries.SOUND_EVENT.getValue(Identifier.fromNamespaceAndPath("minecraft", soundPath));
    }

    private static ItemStack workToolFor(String specialistId) {
        String itemPath = switch (specialistId) {
            case "master_miner" -> "iron_pickaxe";
            case "road_engineer" -> "iron_shovel";
            case "landscape_architect" -> "iron_shovel";
            case "redstone_machinist" -> "redstone_torch";
            case "lumberjack" -> "iron_axe";
            case "quartermaster" -> "chest";
            case "shipwright" -> "oak_boat";
            case "master_baker" -> "bread";
            case "town_banker" -> "emerald";
            case "postal_carrier" -> "compass";
            case "beekeeper" -> "honeycomb";
            case "fisherman_captain" -> "fishing_rod";
            case "herbalist" -> "glass_bottle";
            case "master_gardener" -> "poppy";
            case "siege_tinker" -> "crossbow";
            case "scout_guide" -> "spyglass";
            case "archivist" -> "book";
            case "alchemist" -> "amethyst_shard";
            default -> "iron_pickaxe";
        };
        return new ItemStack(vanillaItem(itemPath), 1);
    }

    private static ParticleOptions workParticleForGuild(String guild) {
        return switch (guild) {
            case "engineering" -> ParticleTypes.CRIT;
            case "logistics" -> ParticleTypes.WAX_ON;
            case "nature" -> ParticleTypes.HAPPY_VILLAGER;
            default -> ParticleTypes.END_ROD;
        };
    }

    private static int parseInt(String raw, int fallback) {
        try { return Integer.parseInt(raw.trim()); } catch (Exception e) { return fallback; }
    }

    private static Container nearestContainer(ServerLevel level, BlockPos center, int r) {
        for (int dx = -r; dx <= r; dx++) {
            for (int dy = -3; dy <= 3; dy++) {
                for (int dz = -r; dz <= r; dz++) {
                    BlockEntity be = level.getBlockEntity(center.offset(dx, dy, dz));
                    if (be instanceof Container c) return c;
                }
            }
        }
        return null;
    }

    private static BlockPos nearestContainerPos(ServerLevel level, BlockPos center, int r) {
        for (int dx = -r; dx <= r; dx++) {
            for (int dy = -3; dy <= 3; dy++) {
                for (int dz = -r; dz <= r; dz++) {
                    BlockPos candidate = center.offset(dx, dy, dz);
                    if (level.getBlockEntity(candidate) instanceof Container) return candidate;
                }
            }
        }
        return null;
    }

    private static int countContainers(ServerLevel level, BlockPos center, int r) {
        int count = 0;
        for (int dx = -r; dx <= r; dx++) {
            for (int dy = -3; dy <= 3; dy++) {
                for (int dz = -r; dz <= r; dz++) {
                    if (level.getBlockEntity(center.offset(dx, dy, dz)) instanceof Container) count++;
                }
            }
        }
        return count;
    }

    private static List<Villager> findMatchingSpecialistsNear(ServerLevel level, BlockPos center, String specialistId, int r) {
        AABB box = new AABB(center).inflate(r, 10, r);
        return level.getEntitiesOfClass(Villager.class, box).stream()
            .filter(v -> {
                Identifier profId = v.getVillagerData().profession().unwrapKey().map(k -> k.identifier()).orElse(null);
                return profId != null && VillageWorkforceMod.MOD_ID.equals(profId.getNamespace()) && specialistId.equals(profId.getPath());
            })
            .toList();
    }

    private static int countActiveSpecialistsNear(ServerLevel level, BlockPos center, String specialistId, int r) {
        int active = 0;
        for (Villager v : findMatchingSpecialistsNear(level, center, specialistId, r)) {
            if (!WorkforceState.isWorkerPaused(v.getUUID())) {
                active++;
            }
        }
        return active;
    }

    private static boolean consumeAnyBulk(Container c, int needed, String... itemPaths) {
        if (c == null) return false;
        for (String itemPath : itemPaths) {
            Item item = vanillaItem(itemPath);
            int total = 0;
            for (int i = 0; i < c.getContainerSize(); i++) {
                ItemStack s = c.getItem(i);
                if (!s.isEmpty() && s.is(item)) total += s.getCount();
            }
            if (total >= needed) {
                int left = needed;
                for (int i = 0; i < c.getContainerSize() && left > 0; i++) {
                    ItemStack s = c.getItem(i);
                    if (!s.isEmpty() && s.is(item)) {
                        int take = Math.min(left, s.getCount());
                        s.shrink(take);
                        left -= take;
                    }
                }
                c.setChanged();
                return true;
            }
        }
        return false;
    }

    private static boolean depositItem(Container c, String itemPath, int count) {
        if (c == null) return false;
        ItemStack stack = new ItemStack(vanillaItem(itemPath), count);
        for (int i = 0; i < c.getContainerSize(); i++) {
            ItemStack slot = c.getItem(i);
            if (slot.isEmpty()) {
                c.setItem(i, stack);
                c.setChanged();
                return true;
            }
            if (slot.is(stack.getItem()) && slot.getCount() + count <= slot.getMaxStackSize()) {
                slot.grow(count);
                c.setChanged();
                return true;
            }
        }
        return false;
    }

    private static boolean canPlaceSafely(ServerLevel level, BlockPos pos) {
        return level.isLoaded(pos) && (level.getBlockState(pos).isAir() || level.getBlockState(pos).canBeReplaced());
    }

    private static BlockPos resolveWorkTarget(ServerLevel level, WorkforceState.StationData data, int workerIndex) {
        if (data.currentWorkTarget != null) {
            return data.currentWorkTarget;
        }
        BlockPos p = data.pos;
        int phase = (data.cyclesCompleted + workerIndex) & 3;
        return switch (data.specialistId) {
            case "master_miner" -> p.offset(Math.max(1, (data.cyclesCompleted % 4) + 1), 0, (workerIndex % 2) == 0 ? 1 : -1);
            case "road_engineer" -> p.offset((data.cyclesCompleted % 8) + 1, 0, 2);
            case "landscape_architect" -> p.offset(((data.cyclesCompleted + workerIndex) % 5) - 2, 0, ((data.cyclesCompleted / 5) % 5) - 2);
            case "lumberjack" -> p.offset(2 + phase, 0, 2);
            case "shipwright" -> p.offset((data.cyclesCompleted % 5) + 1, 0, 3);
            case "master_gardener" -> p.offset(1, 0, (data.cyclesCompleted % 4) - 1);
            case "quartermaster" -> {
                BlockPos chest = nearestContainerPos(level, p, 8);
                yield (chest != null && phase % 2 == 1) ? chest : p;
            }
            case "scout_guide" -> switch (phase) {
                case 0 -> p.offset(6, 0, 0);
                case 1 -> p.offset(0, 0, 6);
                case 2 -> p.offset(-6, 0, 0);
                default -> p.offset(0, 0, -6);
            };
            default -> {
                BlockPos chest = nearestContainerPos(level, p, 6);
                yield (chest != null && phase == 3) ? chest : p;
            }
        };
    }

    private static void stopWorker(Villager villager) {
        if (villager instanceof WorkforceWorkerAccess access && access.vw$isWorking()) {
            access.vw$setWorking(false);
        }
        if (!villager.getMainHandItem().isEmpty()) {
            villager.setItemInHand(InteractionHand.MAIN_HAND, ItemStack.EMPTY);
        }
    }

    public static void handleWorkstationAction(
        ServerLevel level,
        ServerPlayer player,
        ModPayloads.WorkstationActionC2S pkt
    ) {
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(pkt.specialistId());
        WorkforceState.StationData data = WorkforceState.getOrCreate(pkt.pos(), def.id());
        data.dimension = level.dimension().identifier().toString();

        switch (pkt.action()) {
            case "set_param" -> {
                data.params.put(pkt.key(), pkt.value());
                data.lastStatus = "Updated " + pkt.key() + " -> " + pkt.value();
            }
            case "toggle_active" -> {
                data.active = !data.active;
                if (data.active) {
                    data.manualWorkUntilTick = level.getGameTime() + 100L;
                    data.currentWorkTarget = resolveWorkTarget(level, data, 0);
                    data.lastStatus = "Running automated shifts.";
                    tickWorkerActivity(level);
                } else {
                    data.manualWorkUntilTick = 0L;
                    data.lastStatus = "Paused by player.";
                    for (Villager v : findMatchingSpecialistsNear(level, data.pos, def.id(), Math.max(VillageWorkforceMod.SCAN_RADIUS, 32))) {
                        v.getNavigation().stop();
                        stopWorker(v);
                    }
                }
            }
            case "primary" -> {
                data.manualWorkUntilTick = level.getGameTime() + 100L;
                runSpecialistCycle(level, data, def);
                tickWorkerActivity(level);
                player.sendOverlayMessage(Component.literal("§a[" + def.name() + "] §f" + data.lastStatus));
            }
            case "secondary" -> {
                int staff = countActiveSpecialistsNear(level, pkt.pos(), def.id(), 24);
                int chests = countContainers(level, pkt.pos(), 8);
                data.lastStatus = def.secondaryAction() + ": " + staff + " active worker(s), " + chests + " container(s), " + data.cyclesCompleted + " cycles.";
                player.sendOverlayMessage(Component.literal("§b[" + def.name() + "] §f" + data.lastStatus));
            }
        }
        VillageWorkforceMod.syncWorkstationGui(player, pkt.pos(), def);
    }

    public static void handleWorkerAction(
        ServerLevel level,
        ServerPlayer player,
        ModPayloads.WorkerActionC2S pkt
    ) {
        Entity entity = level.getEntity(pkt.entityId());
        if (!(entity instanceof Villager villager)) return;
        Identifier profId = villager.getVillagerData().profession().unwrapKey().map(k -> k.identifier()).orElse(null);
        SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(profId == null ? "master_miner" : profId.getPath());

        switch (pkt.action()) {
            case "toggle_pause" -> {
                boolean nowPaused = WorkforceState.toggleWorkerPause(villager.getUUID());
                if (nowPaused) {
                    RETURN_ORDERS.remove(villager.getUUID());
                    villager.getNavigation().stop();
                    stopWorker(villager);
                } else {
                    BlockPos station = WorkforceState.findNearestStation(def.id(), villager.blockPosition(), 48);
                    if (station != null) {
                        WorkforceState.StationData data = WorkforceState.getOrCreate(station, def.id());
                        data.manualWorkUntilTick = level.getGameTime() + 80L;
                        tickWorkerActivity(level);
                    }
                }
                player.sendOverlayMessage(Component.literal(
                    (nowPaused ? "§ePaused " : "§aResumed ") + villager.getName().getString()
                ));
            }
            case "return_station" -> {
                BlockPos station = WorkforceState.findNearestStation(def.id(), villager.blockPosition(), 48);
                if (station != null) {
                    RETURN_ORDERS.put(villager.getUUID(), level.getGameTime() + 120L);
                    villager.getBrain().eraseMemory(MemoryModuleType.WALK_TARGET);
                    villager.getBrain().eraseMemory(MemoryModuleType.LOOK_TARGET);
                    villager.getNavigation().moveTo(station.getX() + 0.5, station.getY(), station.getZ() + 0.5, 0.72);
                    villager.getLookControl().setLookAt(station.getX() + 0.5, station.getY() + 0.6, station.getZ() + 0.5);
                    player.sendOverlayMessage(Component.literal("§b" + def.name() + " returning to " + def.workstationName()));
                } else {
                    player.sendOverlayMessage(Component.literal("§eNo " + def.workstationName() + " within 48 blocks."));
                }
            }
        }
        VillageWorkforceMod.syncWorkerGui(player, villager, def);
    }

    public static void tickWorkerActivity(ServerLevel level) {
        String dim = level.dimension().identifier().toString();
        long now = level.getGameTime();
        Set<UUID> workingUuids = new HashSet<>();
        int scanR = Math.max(VillageWorkforceMod.SCAN_RADIUS, 32);

        for (WorkforceState.StationData data : WorkforceState.allStations()) {
            if (!dim.equals(data.dimension) || !level.isLoaded(data.pos)) continue;
            boolean shouldWork = data.active || now <= data.manualWorkUntilTick;
            SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(data.specialistId);
            if ("engineering".equals(def.guild()) && !VillageWorkforceMod.ENABLE_ENGINEERING) continue;
            if ("logistics".equals(def.guild()) && !VillageWorkforceMod.ENABLE_LOGISTICS) continue;
            if ("nature".equals(def.guild()) && !VillageWorkforceMod.ENABLE_NATURE) continue;
            if ("defense".equals(def.guild()) && !VillageWorkforceMod.ENABLE_DEFENSE) continue;

            List<Villager> specialists = findMatchingSpecialistsNear(level, data.pos, def.id(), scanR);
            for (int idx = 0; idx < specialists.size(); idx++) {
                Villager v = specialists.get(idx);
                if (!shouldWork || WorkforceState.isWorkerPaused(v.getUUID())) {
                    if (!workingUuids.contains(v.getUUID())) {
                        stopWorker(v);
                    }
                    continue;
                }

                workingUuids.add(v.getUUID());
                v.getBrain().eraseMemory(MemoryModuleType.WALK_TARGET);
                v.getBrain().eraseMemory(MemoryModuleType.LOOK_TARGET);
                v.setItemInHand(InteractionHand.MAIN_HAND, workToolFor(def.id()));

                BlockPos target = resolveWorkTarget(level, data, idx);
                double tx = target.getX() + 0.5;
                double ty = target.getY();
                double tz = target.getZ() + 0.5;
                double distSq = v.distanceToSqr(tx, ty, tz);

                boolean arrived = distSq <= 6.25 || (distSq <= 12.25 && v.getNavigation().isDone());
                if (!arrived) {
                    if (v instanceof WorkforceWorkerAccess access) {
                        access.vw$setWorking(false);
                    }
                    if (v.getNavigation().isDone() || (now + idx * 3L) % 12L == 0L) {
                        v.getNavigation().moveTo(tx, ty, tz, 0.7);
                    }
                    v.getLookControl().setLookAt(tx, ty + 0.6, tz);
                } else {
                    v.getNavigation().stop();
                    v.getLookControl().setLookAt(tx, ty + 0.5, tz);
                    if (v instanceof WorkforceWorkerAccess access) {
                        access.vw$setWorking(true);
                    }
                    long phaseTick = (now / 4L) + v.getId();
                    if (phaseTick % 2L == 0L) {
                        v.swing(InteractionHand.MAIN_HAND);
                        if (VillageWorkforceMod.ENABLE_PARTICLES) {
                            double px = (v.getX() + tx) * 0.5;
                            double py = v.getY() + 1.05;
                            double pz = (v.getZ() + tz) * 0.5;
                            level.sendParticles(workParticleForGuild(def.guild()), px, py, pz, 2, 0.18, 0.18, 0.18, 0.02);
                        }
                    }
                    if (phaseTick % 5L == 0L) {
                        level.playSound(
                            null,
                            v.blockPosition(),
                            workSoundForGuild(def.guild()),
                            SoundSource.NEUTRAL,
                            0.25F,
                            0.95F + level.getRandom().nextFloat() * 0.15F
                        );
                    }
                }
            }
        }

        // Handle explicit "Return" navigation commands even when station automation is paused
        Iterator<Map.Entry<UUID, Long>> retIt = RETURN_ORDERS.entrySet().iterator();
        while (retIt.hasNext()) {
            Map.Entry<UUID, Long> entry = retIt.next();
            if (now > entry.getValue()) {
                retIt.remove();
                continue;
            }
            Entity e = level.getEntity(entry.getKey());
            if (!(e instanceof Villager v) || !v.isAlive()) {
                retIt.remove();
                continue;
            }
            if (workingUuids.contains(v.getUUID())) {
                continue;
            }
            Identifier profId = v.getVillagerData().profession().unwrapKey().map(k -> k.identifier()).orElse(null);
            if (profId == null || !VillageWorkforceMod.MOD_ID.equals(profId.getNamespace())) {
                retIt.remove();
                continue;
            }
            BlockPos station = WorkforceState.findNearestStation(profId.getPath(), v.blockPosition(), 48);
            if (station == null) {
                retIt.remove();
                continue;
            }
            double distSq = v.distanceToSqr(station.getX() + 0.5, station.getY(), station.getZ() + 0.5);
            if (distSq <= 4.0) {
                v.getNavigation().stop();
                v.getLookControl().setLookAt(station.getX() + 0.5, station.getY() + 0.6, station.getZ() + 0.5);
                retIt.remove();
            } else {
                v.getBrain().eraseMemory(MemoryModuleType.WALK_TARGET);
                if (v.getNavigation().isDone() || now % 12L == 0L) {
                    v.getNavigation().moveTo(station.getX() + 0.5, station.getY(), station.getZ() + 0.5, 0.72);
                }
                v.getLookControl().setLookAt(station.getX() + 0.5, station.getY() + 0.6, station.getZ() + 0.5);
            }
        }
    }

    public static void tickLevel(ServerLevel level) {
        String dim = level.dimension().identifier().toString();
        for (WorkforceState.StationData data : WorkforceState.allStations()) {
            if (!data.active || !dim.equals(data.dimension) || !level.isLoaded(data.pos)) continue;
            SpecialistCatalog.SpecialistDef def = SpecialistCatalog.byId(data.specialistId);
            if ("engineering".equals(def.guild()) && !VillageWorkforceMod.ENABLE_ENGINEERING) continue;
            if ("logistics".equals(def.guild()) && !VillageWorkforceMod.ENABLE_LOGISTICS) continue;
            if ("nature".equals(def.guild()) && !VillageWorkforceMod.ENABLE_NATURE) continue;
            if ("defense".equals(def.guild()) && !VillageWorkforceMod.ENABLE_DEFENSE) continue;
            if (countActiveSpecialistsNear(level, data.pos, def.id(), VillageWorkforceMod.SCAN_RADIUS) == 0) {
                data.lastStatus = "Waiting for an active (unpaused) " + def.name() + " within " + VillageWorkforceMod.SCAN_RADIUS + " blocks.";
                VillageWorkforceMod.syncOpenScreensForStation(level, data.pos, def);
                continue;
            }
            runSpecialistCycle(level, data, def);
            VillageWorkforceMod.syncOpenScreensForStation(level, data.pos, def);
        }
    }

    public static void runSpecialistCycle(
        ServerLevel level,
        WorkforceState.StationData data,
        SpecialistCatalog.SpecialistDef def
    ) {
        data.cyclesCompleted++;
        Container chest = nearestContainer(level, data.pos, 8);
        BlockPos p = data.pos;
        BlockPos actionTarget = p;

        switch (def.id()) {
            case "master_miner" -> {
                int spacing = Math.max(4, parseInt(data.params.getOrDefault("torch_spacing", "7"), 7));
                actionTarget = p.offset(Math.max(1, (data.cyclesCompleted % 6) + 1), 0, 0);
                if (data.cyclesCompleted % spacing == 0) {
                    BlockPos tp = p.offset(data.cyclesCompleted / spacing, 0, 0);
                    actionTarget = tp;
                    if (canPlaceSafely(level, tp)) level.setBlock(tp, vanillaBlock("torch").defaultBlockState(), 3);
                }
                depositItem(chest, "cobblestone", 2);
                data.lastStatus = "Hauled stone + checked shaft (cycle #" + data.cyclesCompleted + ").";
            }
            case "road_engineer" -> {
                String style = data.params.getOrDefault("style", "Cobble Road");
                String blockPath = style.contains("Rail") ? "rail" : style.contains("Brick") ? "stone_bricks" : "cobblestone";
                BlockPos step = p.offset(data.cyclesCompleted % 12, -1, 2);
                actionTarget = step.above();
                if (canPlaceSafely(level, step)) {
                    level.setBlock(step, vanillaBlock(blockPath).defaultBlockState(), 3);
                    data.lastStatus = "Laid " + style + " segment #" + data.cyclesCompleted + ".";
                } else {
                    data.lastStatus = "Skipped occupied block along " + style + " path.";
                }
            }
            case "landscape_architect" -> {
                String palette = data.params.getOrDefault("biome_palette", "Plains Grass");
                String blockPath = palette.contains("Desert") ? "sand" : palette.contains("Taiga") ? "moss_block" : "grass_block";
                BlockPos gp = p.offset((data.cyclesCompleted % 5) - 2, -1, ((data.cyclesCompleted / 5) % 5) - 2);
                actionTarget = gp.above();
                if (canPlaceSafely(level, gp)) {
                    level.setBlock(gp, vanillaBlock(blockPath).defaultBlockState(), 3);
                    data.lastStatus = "Filled low spot with " + palette + ".";
                } else {
                    data.lastStatus = "Patch already solid — skipped overwrite.";
                }
            }
            case "redstone_machinist" -> {
                BlockPos lp = p.offset(0, 2, 0);
                actionTarget = p;
                if (canPlaceSafely(level, lp)) level.setBlock(lp, vanillaBlock("redstone_lamp").defaultBlockState(), 3);
                data.lastStatus = "Checked " + data.params.getOrDefault("contraption", "module") + " wiring.";
            }
            case "lumberjack" -> {
                depositItem(chest, "oak_log", 2);
                BlockPos sp = p.offset(2, 0, 2);
                actionTarget = sp;
                if ("true".equals(data.params.getOrDefault("auto_replant", "true"))) {
                    if (canPlaceSafely(level, sp)) level.setBlock(sp, vanillaBlock("oak_sapling").defaultBlockState(), 3);
                }
                data.lastStatus = "Harvested grove logs & checked sapling replant.";
            }
            case "quartermaster" -> {
                int moved = 0;
                BlockPos foundSrc = null;
                if (chest != null) {
                    for (int dx = -10; dx <= 10 && moved == 0; dx++) {
                        for (int dz = -10; dz <= 10 && moved == 0; dz++) {
                            BlockPos cp = p.offset(dx, 0, dz);
                            if (cp.equals(p) || !level.isLoaded(cp)) continue;
                            if (level.getBlockEntity(cp) instanceof Container src && src != chest) {
                                foundSrc = cp;
                                for (int i = 0; i < src.getContainerSize(); i++) {
                                    ItemStack st = src.getItem(i);
                                    if (st.isEmpty()) continue;
                                    ItemStack one = st.copyWithCount(1);
                                    boolean placed = false;
                                    for (int j = 0; j < chest.getContainerSize(); j++) {
                                        ItemStack dst = chest.getItem(j);
                                        if (dst.isEmpty()) {
                                            chest.setItem(j, one);
                                            placed = true;
                                            break;
                                        }
                                        if (ItemStack.isSameItemSameComponents(dst, one) && dst.getCount() < dst.getMaxStackSize()) {
                                            dst.grow(1);
                                            placed = true;
                                            break;
                                        }
                                    }
                                    if (placed) {
                                        st.shrink(1);
                                        src.setChanged();
                                        chest.setChanged();
                                        moved++;
                                        break;
                                    }
                                }
                            }
                        }
                    }
                }
                actionTarget = foundSrc != null ? foundSrc : p;
                data.lastStatus = moved > 0
                    ? "Transferred " + moved + " item(s) into supply chest."
                    : "Supply chests balanced (" + data.params.getOrDefault("priority", "Depots First") + ").";
            }
            case "shipwright" -> {
                BlockPos dp = p.offset(data.cyclesCompleted % 6, -1, 3);
                actionTarget = dp.above();
                if (canPlaceSafely(level, dp)) level.setBlock(dp, vanillaBlock("spruce_planks").defaultBlockState(), 3);
                data.lastStatus = "Framed " + data.params.getOrDefault("blueprint", "Timber Pier") + " section.";
            }
            case "master_baker" -> {
                String recipe = data.params.getOrDefault("recipe_queue", "Bread");
                String item = recipe.contains("Pie") ? "pumpkin_pie" : recipe.contains("Stew") ? "mushroom_stew" : "bread";
                depositItem(chest, item, 1);
                data.lastStatus = "Baked 1x " + recipe + " into nearby storage.";
            }
            case "town_banker" -> {
                if (consumeAnyBulk(chest, 20, "cobblestone", "wheat", "oak_log", "carrot", "potato")) {
                    WorkforceState.villageTreasuryEmeralds += 1;
                    depositItem(chest, "emerald", 1);
                    data.lastStatus = "Exchanged 20 surplus for 1 emerald (Treasury: " + WorkforceState.villageTreasuryEmeralds + ").";
                } else {
                    data.lastStatus = "Need 20 cobble/wheat/logs/crops in chest to mint 1 emerald (Treasury: " + WorkforceState.villageTreasuryEmeralds + ").";
                }
            }
            case "postal_carrier" -> {
                int buffed = 0;
                for (Player pl : level.getEntitiesOfClass(Player.class, new AABB(p).inflate(14))) {
                    pl.addEffect(new net.minecraft.world.effect.MobEffectInstance(net.minecraft.world.effect.MobEffects.SPEED, 140, 0, true, false));
                    buffed++;
                }
                data.lastStatus = "Dispatched route to " + data.params.getOrDefault("destination", "Town Square") + " (" + buffed + " courier boost).";
            }
            case "beekeeper" -> {
                depositItem(chest, "honeycomb", 1);
                data.lastStatus = "Harvested honeycomb & tended hives calmly.";
            }
            case "fisherman_captain" -> {
                depositItem(chest, (data.cyclesCompleted % 3 == 0) ? "salmon" : "cod", 1);
                data.lastStatus = "Deposited harbor catch (#" + data.cyclesCompleted + ").";
            }
            case "herbalist" -> {
                int r = parseInt(data.params.getOrDefault("heal_radius", "14"), 14);
                AABB box = new AABB(p).inflate(r);
                List<Player> players = level.getEntitiesOfClass(Player.class, box);
                for (Player pl : players) {
                    if (pl.getHealth() < pl.getMaxHealth()) pl.heal(2.0F);
                }
                data.lastStatus = "Brewed " + data.params.getOrDefault("potion_queue", "Healing Tonic") + " & tended clinic.";
            }
            case "master_gardener" -> {
                BlockPos fp = p.offset(1, 0, (data.cyclesCompleted % 4) - 1);
                actionTarget = fp;
                if (canPlaceSafely(level, fp)) level.setBlock(fp, vanillaBlock("poppy").defaultBlockState(), 3);
                data.lastStatus = "Tended " + data.params.getOrDefault("layout", "Mixed Conservatory") + " beds.";
            }
            case "siege_tinker" -> {
                depositItem(chest, "arrow", 2);
                data.lastStatus = "Maintained defenses (" + data.params.getOrDefault("target_filter", "Hostile Mobs") + ").";
            }
            case "scout_guide" -> {
                int range = Math.min(48, Math.max(16, parseInt(data.params.getOrDefault("expedition_range", "32"), 32)));
                int hostiles = 0;
                for (net.minecraft.world.entity.monster.Monster m : level.getEntitiesOfClass(net.minecraft.world.entity.monster.Monster.class, new AABB(p).inflate(range))) {
                    m.addEffect(new net.minecraft.world.effect.MobEffectInstance(net.minecraft.world.effect.MobEffects.GLOWING, 120, 0, true, false));
                    hostiles++;
                }
                data.lastStatus = "Scouted " + range + "m — flagged " + hostiles + " hostile(s).";
            }
            case "archivist" -> {
                depositItem(chest, "paper", 1);
                data.lastStatus = "Catalogued archive (" + data.params.getOrDefault("label_rule", "By Guild") + ").";
            }
            case "alchemist" -> {
                if (consumeAnyBulk(chest, 1, "lapis_lazuli")) {
                    for (Player pl : level.getEntitiesOfClass(Player.class, new AABB(p).inflate(14))) {
                        pl.addEffect(new net.minecraft.world.effect.MobEffectInstance(net.minecraft.world.effect.MobEffects.RESISTANCE, 180, 0, true, false));
                    }
                    data.lastStatus = "Infused " + data.params.getOrDefault("enchant_choice", "Unbreaking I") + " ward using 1 lapis.";
                } else {
                    data.lastStatus = "Place lapis_lazuli in nearby chest to activate alchemical ward.";
                }
            }
        }

        data.currentWorkTarget = actionTarget;

        if (VillageWorkforceMod.ENABLE_PARTICLES) {
            level.sendParticles(
                ParticleTypes.HAPPY_VILLAGER,
                p.getX() + 0.5, p.getY() + 1.1, p.getZ() + 0.5,
                2, 0.25, 0.2, 0.25, 0.01
            );
        }
    }
}
