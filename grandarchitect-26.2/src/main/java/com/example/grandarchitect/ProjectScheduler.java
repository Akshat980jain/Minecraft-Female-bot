package com.example.grandarchitect;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.npc.villager.Villager;
import net.minecraft.world.entity.npc.villager.VillagerProfession;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.phys.AABB;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public final class ProjectScheduler {
    private static final Map<BlockPos, ProjectState> PROJECTS = new HashMap<>();
    private static final Set<UUID> PAUSED_MASONS = java.util.concurrent.ConcurrentHashMap.newKeySet();

    private ProjectScheduler() {}

    public static void loadAll(MinecraftServer server) { PROJECTS.clear(); PAUSED_MASONS.clear(); }
    public static void saveAndClear(MinecraftServer server) { PROJECTS.clear(); PAUSED_MASONS.clear(); }

    public static Collection<BlockPos> activeTables(ServerLevel level) {
        return PROJECTS.keySet();
    }

    public static ProjectState getOrCreate(ServerLevel level, BlockPos tablePos) {
        return PROJECTS.computeIfAbsent(tablePos.immutable(), ProjectState::new);
    }

    public static BlockPos nearestTable(ServerLevel level, BlockPos from, int radius) {
        BlockPos best = null;
        double bestDist = radius * radius;
        for (BlockPos pos : PROJECTS.keySet()) {
            double d = pos.distSqr(from);
            if (d <= bestDist) {
                bestDist = d;
                best = pos;
            }
        }
        return best;
    }

    public static ModScreenHandlers.ArchitectOpenPayload snapshot(ServerLevel level, ProjectState state) {
        MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
        int pIdx = bp == null ? 0 : Math.min(state.phaseIndex, bp.phases.size() - 1);
        BlueprintPhase phase = bp == null ? null : bp.phases.get(pIdx);
        SupplyDepotScanner.ScanReport report = phase == null
            ? new SupplyDepotScanner.ScanReport(0, 100, true, "None")
            : SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
        return new ModScreenHandlers.ArchitectOpenPayload(
            state.tablePos,
            state.blueprintId,
            state.origin.getX(),
            state.origin.getY(),
            state.origin.getZ(),
            state.facing,
            pIdx,
            state.opCursor,
            phase == null ? 0 : phase.ops.size(),
            state.crew.size(),
            report.depotCount(),
            report.readyPct(),
            state.status,
            report.missingSummary()
        );
    }

    public static ModScreenHandlers.MasonOpenPayload masonSnapshot(Villager mason) {
        String assigned = "Unassigned";
        int phaseNum = 1;
        int sector = 0;
        for (ProjectState state : PROJECTS.values()) {
            int idx = state.crew.indexOf(mason.getUUID());
            if (idx >= 0) {
                MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
                assigned = bp != null ? bp.name : state.blueprintId;
                phaseNum = state.phaseIndex + 1;
                sector = idx % 4;
                break;
            }
        }
        boolean paused = PAUSED_MASONS.contains(mason.getUUID());
        return new ModScreenHandlers.MasonOpenPayload(
            mason.getId(),
            mason.getName().getString(),
            "MASON",
            assigned,
            phaseNum,
            sector,
            paused,
            "Stone / Timber"
        );
    }

    public static void handleAction(ServerLevel level, ServerPlayer player, ModPayloads.ArchitectActionC2S pkt) {
        ProjectState state = getOrCreate(level, pkt.tablePos());
        state.blueprintId = pkt.blueprintId();
        state.origin = new BlockPos(pkt.originX(), pkt.originY(), pkt.originZ());
        state.facing = pkt.facing();
        MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);

        switch (pkt.action()) {
            case "check_site" -> {
                if (bp != null) drawBoundsParticles(level, bp, state);
                player.sendOverlayMessage(Component.literal("§bSite Preview: §e" + (bp != null ? bp.name : state.blueprintId) + " §fprojected in world."));
            }
            case "scan_chests" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    SupplyDepotScanner.ScanReport report = SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
                    player.sendOverlayMessage(Component.literal("§bSupply Scan: §e" + report.readyPct() + "% §fready across §b" + report.depotCount() + " §fchest(s)."));
                }
            }
            case "recruit" -> {
                if (state.crew.size() >= GrandArchitectMod.MAX_CREW_SIZE) {
                    player.sendOverlayMessage(Component.literal("§eCrew cap reached (" + GrandArchitectMod.MAX_CREW_SIZE + ")."));
                } else {
                    AABB box = new AABB(state.tablePos).inflate(20);
                    List<Villager> candidates = level.getEntitiesOfClass(Villager.class, box, v -> v.getVillagerData().profession().is(VillagerProfession.NONE));
                    if (candidates.isEmpty()) {
                        player.sendOverlayMessage(Component.literal("§eNo unemployed villager within 20 blocks."));
                    } else {
                        Villager recruit = candidates.getFirst();
                        recruit.setVillagerData(recruit.getVillagerData().withProfession(
                            BuiltInRegistries.VILLAGER_PROFESSION.wrapAsHolder(ModProfessions.ARCHITECT_MASON)
                        ));
                        state.crew.add(recruit.getUUID());
                        player.sendOverlayMessage(Component.literal("§aRecruited Mason §f(" + state.crew.size() + "/" + GrandArchitectMod.MAX_CREW_SIZE + ")"));
                    }
                }
            }
            case "dismiss" -> {
                state.crew.clear();
                player.sendOverlayMessage(Component.literal("§eDismissed Mason crew from project."));
            }
            case "prep_site" -> {
                if (bp != null) {
                    int n = SitePrepEngine.prepareSite(level, bp, state);
                    SitePropsManager.placeAnchorFlags(level, bp, state);
                    player.sendOverlayMessage(Component.literal("§aSite prepped: §e" + n + " §fblock(s) adjusted + anchor flags placed."));
                }
            }
            case "shopping" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    player.sendSystemMessage(Component.literal(ShoppingListFormatter.summarizePhase(phase)));
                }
            }
            case "start_phase" -> {
                if (bp == null) break;
                BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                SupplyDepotScanner.ScanReport report = SupplyDepotScanner.evaluatePhase(level, state.tablePos, phase);
                if (!player.isCreative() && !report.ready()) {
                    state.status = "WAITING_MATERIALS";
                    player.sendOverlayMessage(Component.literal("§cMissing supplies for Phase " + (state.phaseIndex + 1) + ": §f" + report.missingSummary()));
                } else {
                    if (!state.sitePrepped) SitePrepEngine.prepareSite(level, bp, state);
                    SitePropsManager.placeAnchorFlags(level, bp, state);
                    if (state.phaseIndex < 3) SitePropsManager.placeConstructionProps(level, bp, state);
                    state.status = "BUILDING";
                    player.sendOverlayMessage(Component.literal("§aStarted Phase " + (state.phaseIndex + 1) + ": §f" + phase.label));
                }
            }
            case "pause" -> {
                state.status = "PAUSED";
                player.sendOverlayMessage(Component.literal("§eProject paused cleanly."));
            }
            case "resume" -> {
                if ("PAUSED".equals(state.status) || "WAITING_MATERIALS".equals(state.status)) {
                    state.status = "BUILDING";
                    player.sendOverlayMessage(Component.literal("§aProject resumed at Phase " + (state.phaseIndex + 1) + "."));
                }
            }
            case "repair" -> {
                if (bp != null && GrandArchitectMod.ENABLE_PHASE_REPAIR) {
                    int queued = queueDamagedBlocks(level, bp, state);
                    if (queued > 0) {
                        state.status = "BUILDING";
                        player.sendOverlayMessage(Component.literal("§aRepair queued: §e" + queued + " §fdamaged/missing block(s)."));
                    } else {
                        player.sendOverlayMessage(Component.literal("§aStructure intact — zero blocks need repair."));
                    }
                }
            }
            case "cancel" -> {
                SitePropsManager.cleanupProps(level, state);
                state.repairQueue.clear();
                state.sitePrepped = false;
                state.status = "PLANNING";
                state.phaseIndex = 0;
                state.opCursor = 0;
                player.sendOverlayMessage(Component.literal("§cProject reset to Planning."));
            }
            case "reload_custom" -> {
                int count = CustomBlueprintLoader.reloadAll();
                player.sendOverlayMessage(Component.literal("§bReloaded §e" + count + " §fcustom blueprint(s)."));
            }
        }
        GrandArchitectMod.openArchitectPanel(player, level, state.tablePos);
    }

    public static int queueDamagedBlocks(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        int added = 0;
        int limit = Math.min(state.phaseIndex + 1, bp.phases.size());
        for (int p = 0; p < limit; p++) {
            for (BlueprintPhase.BlockOp op : bp.phases.get(p).ops) {
                BlockPos target = bp.toWorldPos(state.origin, op.x(), op.y(), op.z(), state.facing);
                String actual = BuiltInRegistries.BLOCK.getKey(level.getBlockState(target).getBlock()).toString();
                if (!actual.equals(op.blockId())) {
                    state.repairQueue.add(new ProjectState.RepairOp(target, op.blockId()));
                    added++;
                }
            }
        }
        return added;
    }

    public static void handleCommandControl(ServerLevel level, ServerPlayer player, String action) {
        BlockPos table = nearestTable(level, player.blockPosition(), 64);
        if (table == null) {
            player.sendSystemMessage(Component.literal("§eNo active Drafting Table within 64 blocks."));
            return;
        }
        ProjectState state = getOrCreate(level, table);
        MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
        switch (action) {
            case "prep" -> {
                int n = bp == null ? 0 : SitePrepEngine.prepareSite(level, bp, state);
                SitePropsManager.placeAnchorFlags(level, bp, state);
                player.sendSystemMessage(Component.literal("§aPrepared site: §e" + n + " §fblock(s) adjusted."));
            }
            case "shopping" -> {
                if (bp != null) {
                    BlueprintPhase phase = bp.phases.get(Math.min(state.phaseIndex, bp.phases.size() - 1));
                    player.sendSystemMessage(Component.literal(ShoppingListFormatter.summarizePhase(phase)));
                }
            }
            case "pause" -> {
                state.status = "PAUSED";
                player.sendSystemMessage(Component.literal("§eProject paused."));
            }
            case "resume" -> {
                state.status = "BUILDING";
                player.sendSystemMessage(Component.literal("§aProject resumed."));
            }
            case "repair" -> {
                int q = bp == null ? 0 : queueDamagedBlocks(level, bp, state);
                if (q > 0) state.status = "BUILDING";
                player.sendSystemMessage(Component.literal("§bRepair queued: §e" + q + " §fblock(s)."));
            }
        }
    }

    public static void handleMasonAction(ServerLevel level, ServerPlayer player, ModPayloads.MasonActionC2S pkt) {
        Entity entity = level.getEntity(pkt.entityId());
        if (!(entity instanceof Villager mason)) return;
        switch (pkt.action()) {
            case "toggle_pause" -> {
                UUID id = mason.getUUID();
                if (PAUSED_MASONS.contains(id)) {
                    PAUSED_MASONS.remove(id);
                    player.sendOverlayMessage(Component.literal("§a" + mason.getName().getString() + " §fresumed work."));
                } else {
                    PAUSED_MASONS.add(id);
                    player.sendOverlayMessage(Component.literal("§e" + mason.getName().getString() + " §fpaused work."));
                }
            }
            case "return_table" -> {
                BlockPos table = nearestTable(level, mason.blockPosition(), 48);
                if (table != null) {
                    mason.getNavigation().moveTo(table.getX() + 0.5, table.getY(), table.getZ() + 0.5, 0.65);
                    player.sendOverlayMessage(Component.literal("§bMason returning to Drafting Table."));
                } else {
                    player.sendOverlayMessage(Component.literal("§eNo Drafting Table found within 48 blocks."));
                }
            }
        }
        GrandArchitectMod.openMasonPanel(player, mason);
    }

    public static void tickLevel(ServerLevel level, long tick) {
        if (tick % 10 != 0) return;
        for (ProjectState state : PROJECTS.values()) {
            if (!"BUILDING".equals(state.status)) continue;
            MonumentBlueprint bp = MonumentCatalog.get(state.blueprintId);
            if (bp == null) continue;
            if (state.phaseIndex >= bp.phases.size()) {
                state.status = "COMPLETE";
                continue;
            }
            BlueprintPhase phase = bp.phases.get(state.phaseIndex);
            int placed = 0;
            // Drain repair queue first if any damaged blocks are queued
            while (placed < GrandArchitectMod.BLOCKS_PER_TICK && !state.repairQueue.isEmpty()) {
                ProjectState.RepairOp rop = state.repairQueue.removeFirst();
                Identifier bid = Identifier.tryParse(rop.blockId());
                if (bid != null && BuiltInRegistries.BLOCK.containsKey(bid)) {
                    Block block = BuiltInRegistries.BLOCK.getValue(bid);
                    SupplyDepotScanner.consumeOne(level, state.tablePos, rop.blockId());
                    level.setBlock(rop.worldPos(), block.defaultBlockState(), 3);
                    if (GrandArchitectMod.ENABLE_PHASE_PARTICLES) {
                        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, rop.worldPos().getX() + 0.5, rop.worldPos().getY() + 0.8, rop.worldPos().getZ() + 0.5, 1, 0.2, 0.2, 0.2, 0.01);
                    }
                }
                placed++;
            }
            while (placed < GrandArchitectMod.BLOCKS_PER_TICK && state.opCursor < phase.ops.size()) {
                BlueprintPhase.BlockOp op = phase.ops.get(state.opCursor);
                BlockPos target = bp.toWorldPos(state.origin, op.x(), op.y(), op.z(), state.facing);
                Identifier bid = Identifier.tryParse(op.blockId());
                if (bid != null && BuiltInRegistries.BLOCK.containsKey(bid)) {
                    Block block = BuiltInRegistries.BLOCK.getValue(bid);
                    SupplyDepotScanner.consumeOne(level, state.tablePos, op.blockId());
                    level.setBlock(target, block.defaultBlockState(), 3);
                    if (GrandArchitectMod.ENABLE_PHASE_PARTICLES) {
                        level.sendParticles(ParticleTypes.HAPPY_VILLAGER, target.getX() + 0.5, target.getY() + 0.8, target.getZ() + 0.5, 1, 0.2, 0.2, 0.2, 0.01);
                    }
                }
                state.opCursor++;
                placed++;
            }
            if (state.opCursor >= phase.ops.size() && state.repairQueue.isEmpty()) {
                state.phaseIndex++;
                state.opCursor = 0;
                if (state.phaseIndex >= bp.phases.size()) {
                    SitePropsManager.cleanupProps(level, state);
                    state.status = "COMPLETE";
                } else {
                    state.status = "WAITING_MATERIALS";
                }
            }
        }
    }

    private static void drawBoundsParticles(ServerLevel level, MonumentBlueprint bp, ProjectState state) {
        for (int x = 0; x <= bp.width; x += 2) {
            BlockPos a = bp.toWorldPos(state.origin, x, 0, 0, state.facing);
            BlockPos b = bp.toWorldPos(state.origin, x, 0, bp.length - 1, state.facing);
            level.sendParticles(ParticleTypes.END_ROD, a.getX() + 0.5, a.getY() + 0.5, a.getZ() + 0.5, 1, 0, 0, 0, 0);
            level.sendParticles(ParticleTypes.END_ROD, b.getX() + 0.5, b.getY() + 0.5, b.getZ() + 0.5, 1, 0, 0, 0, 0);
        }
        for (int z = 0; z <= bp.length; z += 2) {
            BlockPos a = bp.toWorldPos(state.origin, 0, 0, z, state.facing);
            BlockPos b = bp.toWorldPos(state.origin, bp.width - 1, 0, z, state.facing);
            level.sendParticles(ParticleTypes.END_ROD, a.getX() + 0.5, a.getY() + 0.5, a.getZ() + 0.5, 1, 0, 0, 0, 0);
            level.sendParticles(ParticleTypes.END_ROD, b.getX() + 0.5, b.getY() + 0.5, b.getZ() + 0.5, 1, 0, 0, 0, 0);
        }
    }
}
