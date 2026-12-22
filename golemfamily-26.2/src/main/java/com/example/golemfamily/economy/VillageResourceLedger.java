package com.example.golemfamily.economy;

import net.minecraft.core.BlockPos;
import net.minecraft.resources.Identifier;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Shared Village Resource Ledger (Design Spec §3.7).
 * Both Golem Breeding iron costs (18 ingots/birth) and Builder Villager
 * structure costs read/write from this single village-keyed pool, persisted per world.
 */
public final class VillageResourceLedger {
    private static final Map<String, Map<Identifier, Integer>> LEDGERS = new ConcurrentHashMap<>();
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
                String[] parts = trimmed.split("\\|", 3);
                if (parts.length != 3) continue;
                int count = Integer.parseInt(parts[2]);
                if (count <= 0) continue;
                LEDGERS.computeIfAbsent(parts[0], k -> new HashMap<>())
                        .put(Identifier.parse(parts[1]), count);
            }
        } catch (IOException | IllegalArgumentException ex) {
            // Leave ledger empty rather than crashing world startup
        }
    }

    private static void saveIfBound() {
        Path file = boundFile;
        if (file == null) return;
        StringBuilder sb = new StringBuilder("# Golem Family Shared Village Resource Ledger\n");
        for (Map.Entry<String, Map<Identifier, Integer>> villageEntry : LEDGERS.entrySet()) {
            for (Map.Entry<Identifier, Integer> itemEntry : villageEntry.getValue().entrySet()) {
                if (itemEntry.getValue() > 0) {
                    sb.append(villageEntry.getKey())
                            .append('|')
                            .append(itemEntry.getKey())
                            .append('|')
                            .append(itemEntry.getValue())
                            .append('\n');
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

    public static synchronized int getCount(String villageKey, Identifier itemId) {
        return LEDGERS.getOrDefault(villageKey, Map.of()).getOrDefault(itemId, 0);
    }

    public static synchronized void deposit(String villageKey, Identifier itemId, int amount) {
        if (amount <= 0) return;
        LEDGERS.computeIfAbsent(villageKey, k -> new HashMap<>())
               .merge(itemId, amount, Integer::sum);
        saveIfBound();
    }

    public static synchronized boolean consumeIfAvailable(String villageKey, Identifier itemId, int amount) {
        if (amount <= 0) return true;
        Map<Identifier, Integer> bucket = LEDGERS.get(villageKey);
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
