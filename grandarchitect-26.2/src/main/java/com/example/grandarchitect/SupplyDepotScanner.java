package com.example.grandarchitect;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.Container;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.entity.BlockEntity;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class SupplyDepotScanner {
    private SupplyDepotScanner() {}

    public record ScanReport(int depotCount, int readyPct, boolean ready, String missingSummary) {}

    public static List<BlockPos> findDepots(ServerLevel level, BlockPos tablePos) {
        int r = GrandArchitectMod.SUPPLY_SCAN_RADIUS;
        List<BlockPos> out = new ArrayList<>();
        int minCx = (tablePos.getX() - r) >> 4;
        int maxCx = (tablePos.getX() + r) >> 4;
        int minCz = (tablePos.getZ() - r) >> 4;
        int maxCz = (tablePos.getZ() + r) >> 4;
        for (int cx = minCx; cx <= maxCx; cx++) {
            for (int cz = minCz; cz <= maxCz; cz++) {
                if (!level.hasChunk(cx, cz)) continue;
                for (Map.Entry<BlockPos, BlockEntity> entry : level.getChunk(cx, cz).getBlockEntities().entrySet()) {
                    BlockPos pos = entry.getKey();
                    if (Math.abs(pos.getX() - tablePos.getX()) > r) continue;
                    if (Math.abs(pos.getZ() - tablePos.getZ()) > r) continue;
                    if (Math.abs(pos.getY() - tablePos.getY()) > 6) continue;
                    if (entry.getValue() instanceof Container || level.getBlockState(pos).is(ModBlocks.SUPPLY_DEPOT)) {
                        out.add(pos.immutable());
                    }
                }
            }
        }
        return out;
    }

    public static int countNearbyProjects(ServerLevel level, BlockPos depotPos) {
        int r = GrandArchitectMod.SUPPLY_SCAN_RADIUS;
        int count = 0;
        for (BlockPos table : ProjectScheduler.activeTables(level)) {
            if (table.closerThan(depotPos, r)) count++;
        }
        return count;
    }

    public static ScanReport evaluatePhase(ServerLevel level, BlockPos tablePos, BlueprintPhase phase) {
        List<BlockPos> depots = findDepots(level, tablePos);
        Map<String, Integer> stock = new LinkedHashMap<>();
        for (BlockPos pos : depots) {
            BlockEntity be = level.getBlockEntity(pos);
            if (!(be instanceof Container container)) continue;
            for (int i = 0; i < container.getContainerSize(); i++) {
                ItemStack stack = container.getItem(i);
                if (stack.isEmpty()) continue;
                String id = BuiltInRegistries.ITEM.getKey(stack.getItem()).toString();
                stock.merge(id, stack.getCount(), Integer::sum);
            }
        }
        int needed = 0, avail = 0;
        StringBuilder missing = new StringBuilder();
        for (Map.Entry<String, Integer> e : phase.materials.entrySet()) {
            if ("minecraft:water".equals(e.getKey())) continue;
            int need = e.getValue();
            int have = stock.getOrDefault(e.getKey(), 0);
            needed += need;
            avail += Math.min(need, have);
            if (have < need) {
                if (!missing.isEmpty()) missing.append(", ");
                missing.append(e.getKey().replace("minecraft:", "")).append(":-").append(need - have);
            }
        }
        int pct = needed == 0 ? 100 : Math.round((avail * 100f) / needed);
        return new ScanReport(depots.size(), pct, missing.isEmpty(), missing.isEmpty() ? "Ready" : missing.toString());
    }

    public static boolean consumeOne(ServerLevel level, BlockPos tablePos, String blockId) {
        if ("minecraft:water".equals(blockId)) return true;
        Identifier parsed = Identifier.tryParse(blockId);
        if (parsed == null) return false;
        Item target = BuiltInRegistries.ITEM.getValue(parsed);
        for (BlockPos pos : findDepots(level, tablePos)) {
            BlockEntity be = level.getBlockEntity(pos);
            if (!(be instanceof Container container)) continue;
            for (int i = 0; i < container.getContainerSize(); i++) {
                ItemStack stack = container.getItem(i);
                if (!stack.isEmpty() && stack.is(target)) {
                    stack.shrink(1);
                    container.setChanged();
                    return true;
                }
            }
        }
        return false;
    }
}
